import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { BookStore } from '../../../state/book-store';
import { NavigationStore } from '../../../state/navigation-store';
import { BlockSelection } from '../content/block-selection';
import { TranslationNote } from '../translation-note';
import { WorkCredits } from '../work-credits';
import { lockHeightWhileTurning } from './book-height-lock';
import { BookMeasure } from './book-measure';
import { BookNav } from './book-nav';
import { BookPageView } from './book-page';
import { PageDragTracker } from './page-drag';
import { FoldCorner } from './page-fold';
import { PageTurnView, TurnDrag, TurnSettled } from './page-turn';

/** Com mouse, o arraste só começa perto das bordas externas (não atrapalha selecionar texto). */
const MOUSE_EDGE_FRACTION = 0.22;
/** Arrastar pela largura inteira do livro equivale à virada completa (decide concluir/voltar). */
const DRAG_SPAN_FRACTION = 1;
/** Elementos que mantêm o próprio comportamento de ponteiro. */
const INTERACTIVE = 'button, a, input, textarea, pre, .table-scroll';

interface Gesture {
  readonly tracker: PageDragTracker;
  readonly x0: number;
  readonly y0: number;
  /** Canto que o gesto puxa: o de cima se começou na metade de cima da página. */
  readonly corner: FoldCorner;
  turnId: number | null;
  readonly dispose: () => void;
}

/**
 * Modo Livro Aberto (orquestrador): monta o livro com as páginas fixas, a folha que
 * vira, a navegação e o molde que mede a página, e traduz o gesto de arrastar em
 * progresso da virada.
 */
@Component({
  selector: 'lectio-book-reader',
  imports: [BookPageView, PageTurnView, BookNav, BookMeasure, TranslationNote, WorkCredits],
  providers: [BlockSelection],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './book-reader.html',
  styleUrls: ['./book-frame.css', './book-reader.css'],
})
export class BookReader {
  protected readonly book = inject(BookStore);
  protected readonly nav = inject(NavigationStore);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly grid = viewChild.required<ElementRef<HTMLElement>>('grid');

  protected readonly drag = signal<TurnDrag | null>(null);
  protected readonly dragging = signal(false);
  private gesture: Gesture | null = null;
  private frame: number | null = null;
  private pending: TurnDrag | null = null;

  constructor() {
    lockHeightWhileTurning(
      this.book.turn,
      () => this.stage().nativeElement,
      () => this.grid().nativeElement,
    );
    inject(DestroyRef).onDestroy(() => {
      this.endGesture();
      // Saiu do livro no meio de uma virada: conclui para a abertura não ficar pendente.
      const turn = this.book.turn();
      if (turn) this.book.settle(turn.id, true);
    });
  }

  protected onSettled({ id, completed }: TurnSettled): void {
    this.book.settle(id, completed);
    if (this.gesture?.turnId !== id) this.drag.set(null);
  }

  protected onPointerDown(e: PointerEvent): void {
    if (!e.isPrimary || this.gesture || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.target instanceof Element && e.target.closest(INTERACTIVE)) return;
    const rect = this.stage().nativeElement.getBoundingClientRect();
    if (e.pointerType === 'mouse' && !nearOuterEdge(e.clientX, rect)) return;

    const pointerId = e.pointerId;
    const onMove = (ev: PointerEvent) => ev.pointerId === pointerId && this.onMove(ev);
    const onUp = (ev: PointerEvent) => ev.pointerId === pointerId && this.onRelease(ev);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    this.gesture = {
      tracker: new PageDragTracker(e.clientX, e.clientY, rect.width * DRAG_SPAN_FRACTION),
      x0: e.clientX,
      y0: e.clientY,
      corner: e.clientY - rect.top < rect.height / 2 ? 'top' : 'bottom',
      turnId: null,
      dispose: () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      },
    };
  }

  private onMove(ev: PointerEvent): void {
    const gesture = this.gesture;
    const update = gesture?.tracker.move(ev.clientX, ev.clientY, ev.timeStamp);
    if (!gesture || !update) return;
    if (update.startedDirection) {
      const turn = this.book.beginDrag(update.startedDirection);
      if (!turn) {
        this.endGesture();
        return;
      }
      gesture.turnId = turn.id;
      this.drag.set(null);
      this.dragging.set(true);
    }
    if (gesture.turnId !== null) this.schedule(dragOf(gesture, ev, false, false));
  }

  private onRelease(ev: PointerEvent): void {
    const gesture = this.gesture;
    this.endGesture();
    if (!gesture || gesture.turnId === null) return;
    const { complete } = gesture.tracker.release(ev.timeStamp);
    this.drag.set(dragOf(gesture, ev, true, complete));
    this.swallowNextClick();
  }

  /** Atualiza o arraste no máximo uma vez por quadro. */
  private schedule(next: TurnDrag): void {
    this.pending = next;
    this.frame ??= requestAnimationFrame(() => {
      this.frame = null;
      if (this.pending) this.drag.set(this.pending);
      this.pending = null;
    });
  }

  private endGesture(): void {
    this.gesture?.dispose();
    this.gesture = null;
    this.dragging.set(false);
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
    this.pending = null;
  }

  /** O toque que terminou um arraste não deve também "clicar" no bloco embaixo. */
  private swallowNextClick(): void {
    const stage = this.stage().nativeElement;
    const swallow = (ev: Event) => ev.stopPropagation();
    stage.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => stage.removeEventListener('click', swallow, { capture: true }), 0);
  }
}

function dragOf(g: Gesture, ev: PointerEvent, released: boolean, complete: boolean): TurnDrag {
  return { dx: ev.clientX - g.x0, dy: ev.clientY - g.y0, corner: g.corner, released, complete };
}

function nearOuterEdge(x: number, rect: DOMRect): boolean {
  const edge = rect.width * MOUSE_EDGE_FRACTION;
  return x - rect.left <= edge || rect.right - x <= edge;
}
