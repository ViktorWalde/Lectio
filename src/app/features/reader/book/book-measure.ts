import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  viewChild,
} from '@angular/core';

import { BookStore } from '../../../state/book-store';
import { BookPagination, Galley } from '../../../state/book-pagination';
import { PreferencesStore } from '../../../state/preferences-store';
import { BookPageView, PageSide } from './book-page';

/**
 * Molde invisível do Livro: desenha uma página vazia e a obra inteira numa coluna corrida,
 * com as mesmas peças e a mesma geometria das páginas reais, e entrega as medidas à
 * paginação. Mede de novo quando a obra ou a tipografia mudam e, pelo ResizeObserver,
 * quando o tamanho muda sem aviso (largura da tela, fonte da web que termina de carregar,
 * quebra de linha do código).
 */
@Component({
  selector: 'lectio-book-measure',
  imports: [BookPageView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', inert: '' },
  templateUrl: './book-measure.html',
  styleUrls: ['./book-frame.css', './book-measure.css'],
})
export class BookMeasure {
  protected readonly book = inject(BookStore);
  protected readonly pagination = inject(BookPagination);
  private readonly prefs = inject(PreferencesStore);
  private readonly blank = viewChild.required<ElementRef<HTMLElement>>('blank');
  private readonly column = viewChild.required<ElementRef<HTMLElement>>('galley');

  protected readonly side = computed<PageSide>(() => (this.book.twoPage() ? 'left' : 'single'));
  /** Sem blocos, mas com cabeçalho e fólio: a altura que sobra para o texto. */
  protected readonly blankPage = computed(() => {
    const galley = this.pagination.galley();
    return galley && { ...galley.page, items: [] };
  });
  /** A coluna que está no DOM: o ResizeObserver pode disparar antes de a obra nova ser desenhada. */
  private rendered: Galley | null = null;

  constructor() {
    afterRenderEffect({
      read: () => {
        this.rendered = this.pagination.galley();
        this.pagination.fontSizePx();
        this.prefs.prefs();
        this.book.twoPage();
        this.measure();
      },
    });
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return; // sem layout (jsdom): fica a estimativa
      const observer = new ResizeObserver(() => this.measure());
      observer.observe(this.blank().nativeElement);
      observer.observe(this.column().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  private measure(): void {
    const galley = this.rendered;
    const blankFlow = flowOf(this.blank().nativeElement);
    const columnFlow = flowOf(this.column().nativeElement);
    if (!galley || !blankFlow || !columnFlow) return;
    const capacity = blankFlow.getBoundingClientRect().height;
    const heights = itemHeights(columnFlow);
    // Sem layout (capacidade 0) ou DOM fora de compasso com a coluna: não publica.
    if (capacity <= 0 || heights.length !== galley.page.items.length) return;
    this.pagination.measured({
      workId: galley.workId,
      capacity,
      heights: new Map(galley.page.items.map((item, i) => [item.block.id, heights[i]])),
    });
  }
}

function flowOf(grid: HTMLElement): HTMLElement | null {
  return grid.querySelector<HTMLElement>('.book-page-flow');
}

/**
 * Altura de cada item da coluna, do topo dele ao topo do seguinte: inclui a margem de
 * baixo e, se o item abre uma seção, o título. Estrutura de book-page.html: um
 * `h3.book-chapter-title` opcional e o `lectio-content-block` (display: contents), cuja
 * caixa é o primeiro filho. O último vai até o fim da margem dele.
 */
function itemHeights(flow: HTMLElement): number[] {
  const tops: number[] = [];
  let titleTop: number | null = null;
  let end = 0;
  for (const el of Array.from(flow.children)) {
    if (el.classList.contains('book-chapter-title')) {
      titleTop = el.getBoundingClientRect().top;
      continue;
    }
    const box = el.firstElementChild;
    if (!box) continue;
    const rect = box.getBoundingClientRect();
    tops.push(titleTop ?? rect.top);
    titleTop = null;
    end = rect.bottom + parseFloat(getComputedStyle(box).marginBottom);
  }
  return tops.map((top, i) => (tops[i + 1] ?? end) - top);
}
