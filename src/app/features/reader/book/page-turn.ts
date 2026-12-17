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

import { PageTurn } from '../../../state/book-store';
import { BookPageView, PageSide } from './book-page';
import {
  SETTLE_EASING,
  TURN_EASING,
  TURN_PARTS,
  TurnFrame,
  TurnGeometry,
  TurnPart,
  sampleKeyframes,
  settleDurationMs,
  turnDurationMs,
  turnFrame,
} from './page-turn-motion';

/** Estado do arraste repassado pelo leitor (null = virada automática). */
export interface TurnDrag {
  readonly progress: number;
  readonly released: boolean;
  readonly complete: boolean;
}

export interface TurnSettled {
  readonly id: number;
  readonly completed: boolean;
}

/**
 * A folha que vira: duas faces (frente/verso) girando em torno da lombada, com sombra
 * própria, reflexo e sombra projetada nas páginas de baixo. Virada automática toca
 * keyframes pela Web Animations API; no arraste, cada quadro vem do dedo e, ao soltar,
 * a animação continua do ponto exato em que parou. Emite `settled` ao terminar.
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

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly geometry = computed<TurnGeometry>(() => ({
    direction: this.turn().plan.direction,
    twoPage: this.twoPage(),
  }));
  protected readonly frontSide = computed<PageSide>(() => {
    if (!this.twoPage()) return 'single';
    return this.turn().plan.direction === 'next' ? 'right' : 'left';
  });
  protected readonly backSide = computed<PageSide>(() => {
    if (!this.twoPage()) return 'single';
    return this.turn().plan.direction === 'next' ? 'left' : 'right';
  });

  private currentId: number | null = null;
  private progress = 0;
  private releasing = false;
  private animations: Animation[] = [];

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
    if (!turn.interactive || this.releasing || !drag) return;
    if (drag.released) {
      this.releasing = true;
      const target = drag.complete ? 1 : 0;
      const duration = settleDurationMs(this.twoPage(), this.progress, target);
      this.play(this.progress, target, duration, SETTLE_EASING, drag.complete);
      return;
    }
    this.progress = drag.progress;
    this.applyFrame(turnFrame(drag.progress, this.geometry()));
  }

  private begin(turn: PageTurn): void {
    this.stop();
    this.currentId = turn.id;
    this.progress = 0;
    this.releasing = false;
    this.applyFrame(turnFrame(0, this.geometry()));
    if (!turn.interactive) {
      this.play(0, 1, turnDurationMs(this.twoPage()), TURN_EASING, true);
    }
  }

  private play(
    from: number,
    to: number,
    duration: number,
    easing: string,
    completed: boolean,
  ): void {
    const id = this.currentId ?? 0;
    const parts = this.parts();
    if (typeof parts.leaf.animate !== 'function') {
      this.settled.emit({ id, completed }); // ambiente sem Web Animations API (ex.: testes)
      return;
    }
    const keyframes = sampleKeyframes(from, to, this.geometry());
    this.animations = TURN_PARTS.map((part) =>
      parts[part].animate(keyframes[part], { duration, easing, fill: 'forwards' }),
    );
    this.animations[0].finished.then(
      () => this.settled.emit({ id, completed }),
      () => undefined, // cancelada por uma nova virada ou pela destruição do componente
    );
  }

  private applyFrame(frame: TurnFrame): void {
    const parts = this.parts();
    for (const part of TURN_PARTS) {
      const { opacity, transform } = frame[part];
      if (opacity !== undefined) parts[part].style.opacity = String(opacity);
      if (transform !== undefined) parts[part].style.transform = transform;
    }
  }

  private stop(): void {
    for (const a of this.animations) a.cancel();
    this.animations = [];
  }

  private parts(): Record<TurnPart, HTMLElement> {
    const root = this.host.nativeElement;
    return Object.fromEntries(
      TURN_PARTS.map((part) => [part, root.querySelector<HTMLElement>(`[data-part="${part}"]`)]),
    ) as Record<TurnPart, HTMLElement>;
  }
}
