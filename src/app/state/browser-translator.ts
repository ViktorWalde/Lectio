import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';

import { TranslationPair, samePair, translationPair } from '../core/translation/translate-work';
import {
  NATIVE_TRANSLATOR,
  TextTranslator,
  TranslatorAvailability,
} from '../platform/native-translator';
import { NavigationStore } from './navigation-store';

/** Libera o modelo do tradutor quando ele não serve mais. */
const release = (ready: Promise<TextTranslator>): void =>
  void ready.then(
    (t) => t.destroy(),
    () => undefined,
  );

/**
 * O tradutor nativo do navegador para o idioma da obra aberta: se ele existe, quanto do
 * modelo já baixou e um tradutor pronto por par de idiomas (o modelo baixa uma vez e serve
 * as obras seguintes). Quem traduz a obra é ReaderTranslation.
 */
@Injectable({ providedIn: 'root' })
export class BrowserTranslator {
  private readonly engine = inject(NATIVE_TRANSLATOR);
  private readonly nav = inject(NavigationStore);

  /**
   * Par de idiomas da obra aberta; null sem obra, num idioma sem tradução ou numa obra com
   * edições, que já traz a tradução publicada (o ícone troca de edição).
   */
  readonly pair = computed(
    () => {
      const work = this.nav.currentWork();
      return work && (work.editions?.length ?? 0) < 2 ? translationPair(work.language) : null;
    },
    { equal: samePair },
  );
  private readonly availabilityState = signal<TranslatorAvailability>('unavailable');
  /** O navegador traduz o par da obra aberta: só então o ícone aparece. */
  readonly available = computed(() => this.availabilityState() !== 'unavailable');
  /** O modelo ainda vai baixar (primeiro uso do par). */
  readonly needsDownload = computed(() => this.availabilityState() !== 'available');
  private readonly progressState = signal(0);
  /** Quanto do modelo já baixou, em %. */
  readonly downloadPercent = computed(() => Math.round(this.progressState() * 100));

  private translator: { readonly key: string; readonly ready: Promise<TextTranslator> } | null =
    null;
  private asked = 0;

  constructor() {
    effect(() => {
      const pair = this.pair();
      untracked(() => this.checkAvailability(pair));
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.translator) release(this.translator.ready);
    });
  }

  /**
   * Tradutor pronto para o par; null se o navegador não traduz. Chame direto do clique:
   * baixar o modelo exige um gesto de quem usa, antes de qualquer `await`.
   */
  prepare(pair: TranslationPair): Promise<TextTranslator> | null {
    if (!this.engine || !this.available()) return null;
    const key = `${pair.source}>${pair.target}`;
    if (this.translator?.key === key) return this.translator.ready;
    if (this.translator) release(this.translator.ready);
    this.progressState.set(0);
    const ready = this.engine.create(pair.source, pair.target, (loaded) =>
      this.progressState.set(loaded),
    );
    this.translator = { key, ready };
    ready.then(
      () => {
        if (this.translator?.ready === ready) this.availabilityState.set('available');
      },
      () => {
        if (this.translator?.ready === ready) this.translator = null;
      },
    );
    return ready;
  }

  private checkAvailability(pair: TranslationPair | null): void {
    const asked = ++this.asked;
    this.availabilityState.set('unavailable');
    if (!pair || !this.engine) return;
    void this.engine.availability(pair.source, pair.target).then((availability) => {
      if (asked === this.asked) this.availabilityState.set(availability);
    });
  }
}
