import { Injectable, computed, inject, signal } from '@angular/core';

import { BookPageItem } from '../core/models';
import { clamp } from '../core/preferences/preferences';
import { PageTurn, SpreadPages, planTurn, spreadPages } from '../core/reader/book-turn';
import { buildBookPages, spreadForBlock, totalSpreads } from '../core/reader/pagination';
import { bookProgressRecord } from '../core/reader/progress';
import { NavigationStore } from './navigation-store';
import { PreferencesStore } from './preferences-store';
import { ReadingProgressStore } from './reading-progress-store';
import { ViewportStore } from './viewport-store';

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
    const work = this.nav.currentWork();
    if (!work) return [];
    const p = this.prefs.prefs();
    return buildBookPages(work, {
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
    if (!anchor || anchor.workId !== this.nav.currentWork()?.id) return 0;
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

  /** Vira até a abertura que contém o bloco, que vira o ponto de leitura (sumário, busca, caderno). */
  goToBlock(blockId: string): void {
    const to = spreadForBlock(this.pages(), blockId, this.twoPage());
    if (to !== this.target()) this.turnTo(to, false, blockId);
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
    const workId = this.nav.currentWork()?.id;
    this.turn.set(null);
    this.anchor.set(blockId && workId ? { workId, blockId } : null);
  }

  /** O item do ponto de leitura (bloco e seção); sem ponto marcado, o início da abertura. */
  private anchorItem(): BookPageItem | undefined {
    const blockId = this.anchor()?.blockId;
    const items = this.pages().flatMap((page) => page.items);
    return items.find((item) => item.block.id === blockId) ?? this.firstItemOf(this.spread());
  }

  private firstItemOf(spreadIndex: number): BookPageItem | undefined {
    return spreadPages(this.pages(), spreadIndex, this.twoPage()).left?.items[0];
  }

  private turnTo(
    to: number,
    interactive: boolean,
    toBlockId = this.firstItemOf(to)?.block.id ?? null,
  ): PageTurn | null {
    const inFlight = this.turn();
    if (inFlight) this.settle(inFlight.id, true);
    if (this.prefs.motionReduced()) {
      this.commit(toBlockId);
      return null;
    }
    const from = this.spread();
    const turn: PageTurn = {
      id: ++this.turnSeq,
      from,
      to,
      toBlockId,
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
    const work = this.nav.currentWork();
    if (!work) return;
    const at = this.anchorItem();
    if (at) this.nav.sectionId.set(at.sectionId);
    const spread = { index: this.spread(), total: this.totalSpreads() };
    this.progress.save(bookProgressRecord(work, at, spread, Date.now()));
  }
}
