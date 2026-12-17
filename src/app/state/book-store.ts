import { Injectable, computed, inject, signal } from '@angular/core';

import { BookPageItem } from '../core/models';
import { clamp } from '../core/preferences/preferences';
import { SpreadPages, TurnPlan, planTurn, spreadPages } from '../core/reader/book-turn';
import { buildBookPages, spreadForBlock, totalSpreads } from '../core/reader/pagination';
import { bookProgressRecord } from '../core/reader/progress';
import { NavigationStore } from './navigation-store';
import { PreferencesStore } from './preferences-store';
import { ReadingProgressStore } from './reading-progress-store';
import { ViewportStore } from './viewport-store';

/** Uma virada de página em curso. `interactive`: o dedo/ponteiro controla o progresso. */
export interface PageTurn {
  readonly id: number;
  readonly from: number;
  readonly to: number;
  /** Primeiro bloco da abertura de destino: vira o ponto de leitura quando a virada termina. */
  readonly toBlockId: string | null;
  readonly plan: TurnPlan;
  readonly interactive: boolean;
}

/** Ponto de leitura no livro: um bloco da obra, não um número de abertura. */
interface BookAnchor {
  readonly workId: string;
  readonly blockId: string;
}

/**
 * Modo Livro Aberto: paginação da obra aberta, abertura atual e viradas.
 * A posição é o bloco (`anchor`); a abertura é derivada dele na paginação atual, então
 * mudar fonte, entrelinha ou largura repagina sem tirar o leitor do trecho.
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

  /** Bloco onde o leitor está; null = início da obra. Só vale para a obra em que foi marcado. */
  private readonly anchor = signal<BookAnchor | null>(null);
  /** Abertura confirmada: a que contém o ponto de leitura na paginação atual. */
  readonly spread = computed(() => {
    const anchor = this.anchor();
    if (!anchor || anchor.workId !== this.nav.currentWork().id) return 0;
    return spreadForBlock(this.pages(), anchor.blockId, this.twoPage());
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

  /** Vira até a abertura que contém o bloco (salto pelo sumário, busca ou caderno). */
  goToBlock(blockId: string): void {
    this.goTo(spreadForBlock(this.pages(), blockId, this.twoPage()));
  }

  /** Abre direto no bloco, sem virar a página, e registra o progresso (etapa de trilha). */
  openAt(blockId: string): void {
    this.commit(blockId);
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
    if (completed) this.commit(current.toBlockId);
  }

  /** Vai direto ao bloco, sem animação nem registro (restauração de posição); null = início. */
  show(blockId: string | null): void {
    this.turn.set(null);
    this.anchor.set(blockId ? { workId: this.nav.currentWork().id, blockId } : null);
  }

  private firstItemOf(spreadIndex: number): BookPageItem | undefined {
    return spreadPages(this.pages(), spreadIndex, this.twoPage()).left?.items[0];
  }

  private firstBlockOf(spreadIndex: number): string | null {
    return this.firstItemOf(spreadIndex)?.block.id ?? null;
  }

  private turnTo(to: number, interactive: boolean): PageTurn | null {
    const inFlight = this.turn();
    if (inFlight) this.settle(inFlight.id, true);
    if (this.prefs.motionReduced()) {
      this.commit(this.firstBlockOf(to));
      return null;
    }
    const from = this.spread();
    const turn: PageTurn = {
      id: ++this.turnSeq,
      from,
      to,
      toBlockId: this.firstBlockOf(to),
      plan: planTurn(this.pages(), from, to, this.twoPage()),
      interactive,
    };
    this.turn.set(turn);
    return turn;
  }

  private commit(blockId: string | null): void {
    this.show(blockId);
    this.recordProgress();
  }

  private recordProgress(): void {
    const index = this.spread();
    const first = this.firstItemOf(index);
    if (first) this.nav.sectionId.set(first.sectionId);
    const spread = { index, total: this.totalSpreads() };
    this.progress.save(bookProgressRecord(this.nav.currentWork(), first, spread, Date.now()));
  }
}
