import { Injectable, computed, inject, signal } from '@angular/core';

import { Section, Work } from '../core/models';
import {
  TranslationPair,
  translateSection,
  translationOrder,
  withTranslatedSections,
} from '../core/translation/translate-work';
import {
  TranslationPhase,
  editionLabel,
  languageName,
  translatorLabel,
  untranslatedNotice,
} from '../core/translation/translator-label';
import { TextTranslator } from '../platform/native-translator';
import { BrowserTranslator } from './browser-translator';
import { NavigationStore } from './navigation-store';
import { ReaderEditions } from './reader-editions';
import { ToastStore } from './toast-store';

interface Session {
  readonly workId: string;
  readonly phase: Exclude<TranslationPhase, 'off'>;
  readonly sections: ReadonlyMap<string, Section>;
}

/**
 * O ícone de idioma do leitor. Numa obra com edições (a tradução publicada e o original,
 * docs/11 §4), ele troca de edição. Nas outras, traduz a obra aberta pelo tradutor nativo do
 * navegador (camada 2 da política de conteúdo, docs/11 §5): roda no aparelho, a seção aberta
 * primeiro, e guarda as seções traduzidas enquanto o app está aberto. O leitor desenha
 * `displayedWork`.
 */
@Injectable({ providedIn: 'root' })
export class ReaderTranslation {
  private readonly browser = inject(BrowserTranslator);
  private readonly nav = inject(NavigationStore);
  private readonly published = inject(ReaderEditions);
  private readonly toast = inject(ToastStore);

  /** A edição na tela, numa obra com edições, e o nome do idioma do original. */
  readonly edition = this.published.edition;
  readonly originalName = this.published.originalName;
  /** O ícone aparece numa obra com edições ou quando o navegador traduz a obra aberta. */
  readonly available = computed(() => !!this.published.other() || this.browser.available());
  readonly downloadPercent = this.browser.downloadPercent;

  private readonly session = signal<Session | null>(null);
  readonly phase = computed<TranslationPhase>(() => {
    const session = this.session();
    return session && session.workId === this.nav.currentWork()?.id ? session.phase : 'off';
  });
  /** O tradutor do navegador está ligado. */
  readonly active = computed(() => this.phase() !== 'off');
  /** Ícone aceso: o tradutor ligado ou, numa obra com edições, o original na tela. */
  readonly highlighted = computed(() => this.active() || this.edition()?.kind === 'original');
  /** aria-pressed do ícone; numa obra com edições, o rótulo já diz o que ele faz. */
  readonly pressed = computed(() => (this.published.editions().length > 0 ? null : this.active()));
  /** Baixando o modelo, traduzindo ou trazendo a outra edição. */
  readonly working = computed(
    () =>
      this.phase() === 'downloading' || this.phase() === 'translating' || this.nav.editionLoading(),
  );
  /** A obra como o leitor a desenha: com as seções já traduzidas, se a tradução está ligada. */
  readonly displayedWork = computed<Work | undefined>(() => {
    const work = this.nav.currentWork();
    return work && this.active()
      ? withTranslatedSections(work, this.session()?.sections ?? new Map())
      : work;
  });
  readonly targetName = computed(() => languageName(this.browser.pair()?.target));
  /** Idioma do texto na tela (o atributo lang do leitor): o da obra, ou o da tradução ligada. */
  readonly displayedLanguage = computed(() => {
    const language = this.nav.currentWork()?.language ?? null;
    return this.active() ? (this.browser.pair()?.target ?? language) : language;
  });
  /** Título e rótulo acessível do ícone. */
  readonly label = computed(() => {
    const other = this.published.other();
    if (other) return editionLabel(other);
    return translatorLabel(this.phase(), this.browser.pair(), this.downloadPercent());
  });

  /** Seções traduzidas por obra e idioma, enquanto o app está aberto. */
  private readonly cache = new Map<string, Map<string, Section>>();
  private run = 0;

  /**
   * Troca de edição ou liga e desliga a tradução da obra aberta. Chame direto do clique: o
   * download do modelo exige o gesto.
   */
  toggle(): void {
    if (this.published.other()) {
      this.published.switch();
      return;
    }
    if (this.active()) {
      this.run++;
      this.session.set(null);
      return;
    }
    const work = this.nav.currentWork();
    const pair = this.browser.pair();
    const downloading = this.browser.needsDownload();
    const ready = pair && this.browser.prepare(pair); // ainda dentro do gesto
    if (!work || !pair || !ready) return;
    const run = ++this.run;
    const sections = new Map(this.cacheFor(work.id, pair));
    this.session.set({
      workId: work.id,
      phase: downloading ? 'downloading' : 'translating',
      sections,
    });
    void this.translateWork(run, work, pair, ready);
  }

  private async translateWork(
    run: number,
    work: Work,
    pair: TranslationPair,
    ready: Promise<TextTranslator>,
  ): Promise<void> {
    const stale = () => run !== this.run || this.nav.currentWork()?.id !== work.id;
    let translator: TextTranslator;
    try {
      translator = await ready;
    } catch {
      if (run === this.run) this.toast.show('O navegador não conseguiu preparar o tradutor.');
      return this.abandon(run);
    }
    if (stale()) return this.abandon(run);
    this.update(run, { phase: 'translating' });
    const cache = this.cacheFor(work.id, pair);
    let failed = 0;
    for (const section of translationOrder(work.sections, this.nav.sectionId())) {
      if (cache.has(section.id)) continue;
      const done = await translateSection(section, (text) => translator.translate(text), stale);
      if (!done || stale()) return this.abandon(run);
      cache.set(section.id, done.section);
      failed += done.failed;
      this.update(run, { sections: new Map(cache) });
    }
    this.update(run, { phase: 'on' });
    const notice = untranslatedNotice(failed);
    if (notice) this.toast.show(notice);
  }

  /** Parou no meio (desligada ou outra obra aberta): sem sessão pela metade; o cache fica. */
  private abandon(run: number): void {
    if (run !== this.run) return;
    this.run++;
    this.session.set(null);
  }

  private update(run: number, patch: Partial<Session>): void {
    if (run === this.run) this.session.update((s) => s && { ...s, ...patch });
  }

  private cacheFor(workId: string, pair: TranslationPair): Map<string, Section> {
    const key = `${workId}:${pair.target}`;
    let sections = this.cache.get(key);
    if (!sections) this.cache.set(key, (sections = new Map()));
    return sections;
  }
}
