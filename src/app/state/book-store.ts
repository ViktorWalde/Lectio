import { Injectable, computed, inject, linkedSignal, signal } from '@angular/core';

import { clamp } from '../core/preferences/preferences';
import { SpreadPages, TurnPlan, planTurn, spreadPages } from '../core/reader/book-turn';
import { buildBookPages, spreadForBlock, totalSpreads } from '../core/reader/pagination';
import { bookPercent } from '../core/reader/progress';
import { NavigationStore } from './navigation-store';
import { PreferencesStore } from './preferences-store';
import { ReadingProgressStore } from './reading-progress-store';
import { ViewportStore } from './viewport-store';

/** Uma virada de página em curso. `interactive`: o dedo/ponteiro controla o progresso. */
export interface PageTurn {
  readonly id: number;
  readonly from: number;
  readonly to: number;
  readonly plan: TurnPlan;
  readonly interactive: boolean;
}

/**
 * Modo Livro Aberto: paginação da obra aberta, abertura atual e viradas.
 * A abertura só é confirmada quando a virada termina (settle) — uma virada arrastada
 * pode ser desfeita. Pedir outra virada no meio conclui a atual na hora: cliques
 * rápidos avançam várias páginas sem esperar a animação.
 */
@Injectable({ providedIn: 'root' })
export class BookStore {
  private readonly prefs = inject(PreferencesStore);
  private readonly viewport = inject(ViewportStore);
  private readonly nav = inject(NavigationStore);
  private readonly progress = inject(ReadingProgressStore);

  readonly twoPage = this.viewport.isTwoPageSpread;
  readonly pages = computed(() => {
    const p = this.prefs.prefs();
    return buildBookPages(this.nav.currentWork(), {
      fontSizePx: p.fontSizePx,
      lineHeight: p.lineHeight,
      viewportWidth: this.viewport.width(),
      viewportHeight: this.viewport.height(),
    });
  });
  readonly totalSpreads = computed(() => totalSpreads(this.pages().length, this.twoPage()));
  readonly spreadIndices = computed(() => Array.from({ length: this.totalSpreads() }, (_, i) => i));

  /** Abertura confirmada; reajustada se a paginação encolher (resize, fonte maior). */
  readonly spread = linkedSignal<number, number>({
    source: this.totalSpreads,
    computation: (total, prev) => clamp(prev?.value ?? 0, 0, total - 1),
  });
  readonly turn = signal<PageTurn | null>(null);

  /** Para onde o leitor está indo: destino da virada em curso ou a abertura atual. */
  readonly target = computed(() => this.turn()?.to ?? this.spread());
  readonly canPrev = computed(() => this.target() > 0);
  readonly canNext = computed(() => this.target() < this.totalSpreads() - 1);
  /** Páginas fixas no livro (durante a virada, as que ficam sob a folha). */
  readonly displayed = computed<SpreadPages>(
    () => this.turn()?.plan.under ?? spreadPages(this.pages(), this.spread(), this.twoPage()),
  );
  /** Página de livro é mais estreita que a coluna de documentação: limita a fonte. */
  readonly fontSizePx = computed(() =>
    Math.min(this.prefs.prefs().fontSizePx, this.viewport.isPhone() ? 17 : 19),
  );

  private turnSeq = 0;

  next(): void {
    if (this.canNext()) this.turnTo(this.target() + 1, false);
  }

  prev(): void {
    if (this.canPrev()) this.turnTo(this.target() - 1, false);
  }

  goTo(index: number): void {
    const to = clamp(index, 0, this.totalSpreads() - 1);
    if (to !== this.target()) this.turnTo(to, false);
  }

  /** Inicia uma virada controlada pelo gesto; null se não há página naquele sentido. */
  beginDrag(direction: 'next' | 'prev'): PageTurn | null {
    const ok = direction === 'next' ? this.canNext() : this.canPrev();
    if (!ok || this.prefs.motionReduced()) return null;
    return this.turnTo(this.target() + (direction === 'next' ? 1 : -1), true);
  }

  /** Fim da animação: confirma a abertura de destino ou, se cancelada, fica onde estava. */
  settle(id: number, completed: boolean): void {
    const current = this.turn();
    if (!current || current.id !== id) return;
    this.turn.set(null);
    if (completed) this.commit(current.to);
  }

  /** Vai direto para a abertura, sem animação nem registro (restauração de posição). */
  show(index: number): void {
    this.turn.set(null);
    this.spread.set(clamp(index, 0, this.totalSpreads() - 1));
  }

  spreadOfBlock(blockId: string): number {
    return spreadForBlock(this.pages(), blockId, this.twoPage());
  }

  private turnTo(to: number, interactive: boolean): PageTurn | null {
    const inFlight = this.turn();
    if (inFlight) this.settle(inFlight.id, true);
    if (this.prefs.motionReduced()) {
      this.commit(to);
      return null;
    }
    const from = this.spread();
    const turn: PageTurn = {
      id: ++this.turnSeq,
      from,
      to,
      plan: planTurn(this.pages(), from, to, this.twoPage()),
      interactive,
    };
    this.turn.set(turn);
    return turn;
  }

  private commit(index: number): void {
    this.spread.set(index);
    this.recordProgress(index);
  }

  private recordProgress(index: number): void {
    const work = this.nav.currentWork();
    const first = spreadPages(this.pages(), index, this.twoPage()).left?.items[0];
    const total = this.totalSpreads();
    const percent = bookPercent(index, total);
    if (first) this.nav.sectionId.set(first.sectionId);
    this.progress.save({
      workId: work.id,
      percent,
      lastSectionId: first?.sectionId ?? work.sections[0].id,
      lastBlockId: first?.block.id ?? work.sections[0].blocks[0].id,
      scrollY: 0,
      scrollRatio: percent / 100,
      spreadIndex: index,
      updatedAt: Date.now(),
    });
  }
}
