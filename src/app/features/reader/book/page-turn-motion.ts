import { Point } from '../../../core/geometry/affine';
import { TurnDirection } from '../../../core/models';
import { FoldCorner, FoldDims, cornerAtRest, cornerLanded, foldProgress } from './page-fold';

/**
 * Trajetória do canto da página ao longo do tempo e duração de cada trecho.
 * A geometria de cada instante fica em page-fold.ts; aqui só "por onde o canto passa".
 */

/** Virada automática: sobe devagar, acelera no meio e pousa suave. */
export const TURN_EASING = 'cubic-bezier(0.45, 0.05, 0.25, 1)';
/** Depois de soltar o arraste: continua de onde o dedo deixou, desacelerando. */
export const SETTLE_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

const DURATION_TWO_PAGE_MS = 950;
const DURATION_SINGLE_MS = 700;
const MIN_SETTLE_MS = 180;
/** Quanto o canto sobe na virada automática (fração da altura da página). */
const LIFT_FRACTION = 0.07;
/** Máximo de sin(πτ)·(1 − τ), para normalizar o arco (pico em τ ≈ 0,33). */
const LIFT_PEAK = 0.58;

/** Posição do canto para τ ∈ [0, 1] (τ já com easing). */
export type CornerPath = (tau: number) => Point;

/** Um trecho animado da virada. */
export interface TurnSegment {
  readonly path: CornerPath;
  readonly duration: number;
  readonly easing: string;
  /** Desfecho ao terminar: a abertura muda (true) ou a folha volta ao lugar (false). */
  readonly completes: boolean;
}

export interface TurnContext {
  readonly dims: FoldDims;
  readonly corner: FoldCorner;
  readonly direction: TurnDirection;
  readonly twoPage: boolean;
}

export function turnDurationMs(twoPage: boolean): number {
  return twoPage ? DURATION_TWO_PAGE_MS : DURATION_SINGLE_MS;
}

/** Duração do trecho restante, proporcional à distância que falta. */
export function settleDurationMs(twoPage: boolean, fromT: number, toT: number): number {
  return Math.max(MIN_SETTLE_MS, Math.abs(toT - fromT) * turnDurationMs(twoPage) * 0.85);
}

/** Onde o canto começa e termina. Voltar é avançar com o tempo invertido. */
export function turnEnds(ctx: TurnContext): { start: Point; end: Point } {
  const rest = cornerAtRest(ctx.dims, ctx.corner);
  const landed = cornerLanded(ctx.dims, ctx.corner);
  return ctx.direction === 'next' ? { start: rest, end: landed } : { start: landed, end: rest };
}

/**
 * Arco do canto na virada automática, de 0 a 1: sobe logo no começo (o canto "descola" e
 * a dobra fica diagonal) e baixa até pousar, com a dobra já quase vertical. Arco alto no
 * meio faria a ponta da folha passar muito acima do livro.
 */
export function liftProfile(tau: number): number {
  const s = (t: number) => Math.sin(Math.PI * t) * (1 - t);
  return s(tau) / LIFT_PEAK;
}

/** Virada automática: o canto atravessa em arco, como puxado por uma mão. */
export function autoTurn(ctx: TurnContext): TurnSegment {
  const { start, end } = turnEnds(ctx);
  const lift = ctx.dims.height * LIFT_FRACTION * (ctx.corner === 'bottom' ? -1 : 1);
  // Voltar percorre o mesmo arco com o tempo invertido.
  const arc = ctx.direction === 'next' ? liftProfile : (tau: number) => liftProfile(1 - tau);
  return {
    path: (tau) => ({
      x: start.x + (end.x - start.x) * tau,
      y: start.y + lift * arc(tau),
    }),
    duration: turnDurationMs(ctx.twoPage),
    easing: TURN_EASING,
    completes: true,
  };
}

/** Depois de soltar: do ponto atual até pousar (conclui) ou voltar ao lugar (cancela). */
export function settleTurn(ctx: TurnContext, from: Point, complete: boolean): TurnSegment {
  const { start, end } = turnEnds(ctx);
  const to = complete ? end : start;
  const duration = settleDurationMs(
    ctx.twoPage,
    foldProgress(from, ctx.dims),
    foldProgress(to, ctx.dims),
  );
  return {
    path: (tau) => ({ x: from.x + (to.x - from.x) * tau, y: from.y + (to.y - from.y) * tau }),
    duration,
    easing: SETTLE_EASING,
    completes: complete,
  };
}

/** Canto durante o arraste: acompanha o deslocamento do ponteiro desde o início do gesto. */
export function dragCorner(ctx: TurnContext, dx: number, dy: number): Point {
  const { start } = turnEnds(ctx);
  return { x: start.x + dx, y: start.y + dy };
}
