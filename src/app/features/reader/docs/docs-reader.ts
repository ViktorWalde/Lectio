import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  inject,
  signal,
  untracked,
} from '@angular/core';

import { scrollRatio } from '../../../core/reader/progress';
import { HudStore } from '../../../state/hud-store';
import { NavigationStore, ScrollRequest } from '../../../state/navigation-store';
import { PreferencesStore } from '../../../state/preferences-store';
import { ReaderTranslation } from '../../../state/reader-translation';
import { ReadingProgressStore } from '../../../state/reading-progress-store';
import { BlockSelection } from '../content/block-selection';
import { ContentBlockView } from '../content/content-block';
import { TranslationNote } from '../translation-note';
import { WorkCredits } from '../work-credits';
import { DocsPosition } from './docs-position';
import { keepReadingPlace } from './section-anchoring';
import { SectionFolds } from './section-folds';

/** Margem extra abaixo do HUD ao posicionar um trecho no topo. */
const RESTORE_GAP_PX = 12;
const JUMP_GAP_PX = 16;
/**
 * Após restaurar, ignora a rolagem por este tempo (o layout ainda está assentando); no fim,
 * se a página saiu de onde o leitor a deixou, quem lê rolou nesse intervalo, e isso é gravado.
 */
const RESTORE_SETTLE_MS = 160;
const PULSE_MS = 1300;

/**
 * Modo Documentação: coluna refluível com a medida/tipografia do usuário.
 * Mede a posição de leitura (no máximo 1×/frame) e atende pedidos de rolagem
 * (restaurar, ir à seção, ir ao bloco) depois do render — sem timeouts adivinhados.
 */
@Component({
  selector: 'lectio-docs-reader',
  imports: [ContentBlockView, TranslationNote, WorkCredits],
  providers: [BlockSelection, SectionFolds],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './docs-reader.html',
  styleUrl: './docs-reader.css',
})
export class DocsReader {
  protected readonly nav = inject(NavigationStore);
  protected readonly prefs = inject(PreferencesStore);
  /** Texto exibido: o da obra ou o traduzido pelo navegador. */
  protected readonly translation = inject(ReaderTranslation);
  protected readonly folds = inject(SectionFolds);
  private readonly progress = inject(ReadingProgressStore);
  private readonly hud = inject(HudStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly position = new DocsPosition(this.host.nativeElement);

  protected readonly pulsing = signal<string | null>(null);
  private restoring = false;
  private destroyed = false;
  private frame: number | null = null;
  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    keepReadingPlace(this.host.nativeElement, this.translation.displayedWork);
    const unregister = this.progress.registerProbe(() => this.record());
    const onScroll = () => this.onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    afterRenderEffect(() => {
      const request = this.nav.scrollRequest();
      this.folds.hidden(); // abrir a parte do destino redesenha e traz o pedido de volta
      if (!request || untracked(() => this.revealTarget(request))) return;
      untracked(() => this.nav.clearScrollRequest());
      this.apply(request);
      // Medir o destino calcula o layout, e é aí que as fontes do texto começam a carregar.
      if (this.position.fontsLoading()) this.realignWhenFontsArrive(request);
    });

    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      unregister();
      window.removeEventListener('scroll', onScroll);
      if (this.frame !== null) cancelAnimationFrame(this.frame);
      for (const t of this.timers) clearTimeout(t);
    });
  }

  private onScroll(): void {
    if (this.restoring || this.frame !== null) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      if (!this.restoring) this.record();
    });
  }

  /**
   * Com as fontes da web ainda chegando, o texto acima do destino muda de altura depois do
   * posicionamento, e o trecho sai do lugar. Quando elas chegam, posiciona de novo, a menos
   * que alguém já tenha rolado: aí vale onde a pessoa está.
   */
  private realignWhenFontsArrive(request: ScrollRequest): void {
    const placedY = window.scrollY;
    void this.position.fontsReady().then(() => {
      if (!this.destroyed && Math.abs(window.scrollY - placedY) < 1) this.apply(request);
    });
  }

  /** Grava o bloco no topo da janela e a fração rolada da obra. */
  private record(): void {
    const work = this.nav.currentWork();
    if (!work) return;
    const y = window.scrollY;
    const ratio = scrollRatio(y, document.documentElement.scrollHeight, window.innerHeight);
    const top = this.position.blockAtTop(this.hud.offsetPx() + 24);
    const sectionId = top?.sectionId ?? work.sections[0].id;
    const blockId = top?.blockId ?? work.sections[0].blocks[0].id;
    this.nav.setSection(sectionId);
    this.progress.save({
      workId: work.id,
      percent: Math.round(ratio * 100),
      lastSectionId: sectionId,
      lastBlockId: blockId,
      scrollY: Math.round(y),
      scrollRatio: ratio,
      updatedAt: Date.now(),
    });
  }

  /** O destino está numa parte fechada: abre, e o pedido é atendido no próximo desenho. */
  private revealTarget(request: ScrollRequest): boolean {
    const workId = this.nav.workId();
    const saved = request.kind === 'restore' && workId ? this.progress.get(workId) : undefined;
    const blockId = request.kind === 'block' ? request.blockId : saved?.lastBlockId;
    return !!blockId && this.folds.reveal(blockId);
  }

  private apply(request: ScrollRequest): void {
    const offset = this.hud.offsetPx();
    switch (request.kind) {
      case 'restore':
        this.restore(offset);
        break;
      case 'section':
        this.position.scrollTo(
          `sec-${request.sectionId}`,
          offset + RESTORE_GAP_PX,
          motion(request),
        );
        break;
      case 'block':
        if (
          this.position.scrollTo(`blk-${request.blockId}`, offset + JUMP_GAP_PX, motion(request))
        ) {
          this.pulse(request.blockId);
        }
        break;
    }
  }

  private restore(offset: number): void {
    this.restoring = true;
    const workId = this.nav.workId();
    const saved = workId ? this.progress.get(workId) : undefined;
    if (!saved?.lastBlockId) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (
      this.position.scrollTo(`blk-${saved.lastBlockId}`, offset + RESTORE_GAP_PX, 'instant')
    ) {
      this.pulse(saved.lastBlockId);
    } else if (saved.scrollRatio > 0) {
      this.position.scrollToRatio(saved.scrollRatio);
    }
    const placedY = window.scrollY;
    this.later(() => {
      this.restoring = false;
      if (Math.abs(window.scrollY - placedY) >= 1) this.record();
    }, RESTORE_SETTLE_MS);
  }

  private pulse(blockId: string): void {
    this.pulsing.set(blockId);
    this.later(() => this.pulsing.set(null), PULSE_MS);
  }

  private later(fn: () => void, ms: number): void {
    const id = setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);
    this.timers.add(id);
  }
}

/** Salto dentro da obra rola com suavidade; chegar de outra tela posiciona na hora. */
const motion = (request: { readonly smooth: boolean }): ScrollBehavior =>
  request.smooth ? 'smooth' : 'instant';
