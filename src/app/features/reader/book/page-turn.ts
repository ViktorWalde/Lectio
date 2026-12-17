import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  untracked,
} from '@angular/core';

import { Point } from '../../../core/geometry/affine';
import { PageTurn } from '../../../core/reader/book-turn';
import { BookPageView } from './book-page';
import { FoldCorner, constrainCorner, foldAt, foldFaces } from './page-fold';
import { FoldLayers, measureFoldDims } from './page-fold-layers';
import {
  TurnContext,
  TurnSegment,
  autoTurn,
  dragCorner,
  settleTurn,
  turnEnds,
} from './page-turn-motion';

/** Arraste repassado pelo leitor: deslocamento do ponteiro desde o início do gesto. */
export interface TurnDrag {
  readonly dx: number;
  readonly dy: number;
  readonly corner: FoldCorner;
  readonly released: boolean;
  readonly complete: boolean;
}

export interface TurnSettled {
  readonly id: number;
  readonly completed: boolean;
}

/**
 * Página sendo virada como papel: o canto é puxado, a folha dobra e o verso aparece por
 * cima, com a curva marcada por luz e sombra (geometria em page-fold.ts). Virada
 * automática segue uma trajetória no tempo; no arraste, o canto segue o ponteiro e, ao
 * soltar, continua de onde parou. Emite `settled` quando a folha pousa ou volta.
 */
@Component({
  selector: 'lectio-page-turn',
  imports: [BookPageView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './page-turn.html',
  styleUrl: './page-turn.css',
})
export class PageTurnView {
  readonly turn = input.required<PageTurn>();
  readonly twoPage = input.required<boolean>();
  readonly drag = input<TurnDrag | null>(null);
  readonly settled = output<TurnSettled>();

  protected readonly faces = computed(() => foldFaces(this.turn().plan, this.twoPage()));
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private currentId: number | null = null;
  private ctx: TurnContext | null = null;
  private layers: FoldLayers | null = null;
  private corner: Point = { x: 0, y: 0 };
  private releasing = false;
  private clock: Animation | null = null;
  private frame: number | null = null;

  constructor() {
    afterRenderEffect(() => {
      const turn = this.turn();
      const drag = this.drag();
      untracked(() => this.sync(turn, drag));
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  private sync(turn: PageTurn, drag: TurnDrag | null): void {
    if (turn.id !== this.currentId) this.begin(turn);
    const ctx = this.ctx;
    if (!ctx || !turn.interactive || this.releasing || !drag) return;
    if (drag.released) {
      this.releasing = true;
      this.play(settleTurn(ctx, this.corner, drag.complete));
      return;
    }
    if (drag.corner !== ctx.corner) this.ctx = { ...ctx, corner: drag.corner };
    this.moveTo(dragCorner(this.ctx ?? ctx, drag.dx, drag.dy));
  }

  private begin(turn: PageTurn): void {
    this.stop();
    this.currentId = turn.id;
    this.releasing = false;
    this.layers = FoldLayers.find(this.host.nativeElement);
    const dims = measureFoldDims(this.layers.el.stage, this.twoPage());
    this.layers.layout(dims);
    this.ctx = {
      dims,
      corner: 'bottom',
      direction: turn.plan.direction,
      twoPage: this.twoPage(),
    };
    this.moveTo(turnEnds(this.ctx).start);
    if (!turn.interactive) this.play(autoTurn(this.ctx));
  }

  /** O relógio é uma animação WAAPI num elemento invisível: dá easing, pausa e `finished`. */
  private play(segment: TurnSegment): void {
    const id = this.currentId ?? 0;
    const completed = segment.completes;
    const clockEl = this.layers?.el.clock;
    this.stop();
    if (!clockEl || typeof clockEl.animate !== 'function') {
      this.settled.emit({ id, completed }); // ambiente sem Web Animations API (ex.: testes)
      return;
    }
    const clock = clockEl.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: segment.duration,
      easing: segment.easing,
      fill: 'forwards',
    });
    this.clock = clock;
    const tick = () => {
      this.moveTo(segment.path(Number(clock.effect?.getComputedTiming().progress ?? 0)));
      this.frame = requestAnimationFrame(tick);
    };
    tick();
    clock.finished.then(
      () => {
        this.stop();
        this.moveTo(segment.path(1));
        this.settled.emit({ id, completed });
      },
      () => undefined, // cancelada por uma nova virada ou pela destruição do componente
    );
  }

  private moveTo(p: Point): void {
    const { ctx, layers } = this;
    if (!ctx || !layers) return;
    this.corner = constrainCorner(p, ctx.dims, ctx.corner);
    layers.render(foldAt(this.corner, ctx.dims, ctx.corner), ctx.dims);
  }

  private stop(): void {
    this.clock?.cancel();
    this.clock = null;
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
  }
}
