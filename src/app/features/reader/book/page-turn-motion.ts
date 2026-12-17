import { TurnDirection } from '../../../core/models';

/**
 * Modelo de movimento da virada de página, como função pura do progresso p ∈ [0, 1].
 *
 * Tudo que se move é derivado de um único número: o mesmo p serve para a animação
 * automática (amostrada em keyframes e tocada pela Web Animations API) e para o arraste,
 * em que o dedo define p diretamente. Só `transform` e `opacity` mudam: o compositor da GPU
 * anima sem refazer layout nem pintura.
 */

export interface TurnGeometry {
  readonly direction: TurnDirection;
  readonly twoPage: boolean;
}

/** Partes animadas da virada (cada uma é um elemento no template da PageTurn). */
export type TurnPart =
  | 'fade'
  | 'leaf'
  | 'frontShade'
  | 'backShade'
  | 'frontGloss'
  | 'backGloss'
  | 'revealShade'
  | 'landShade';

export const TURN_PARTS: readonly TurnPart[] = [
  'fade',
  'leaf',
  'frontShade',
  'backShade',
  'frontGloss',
  'backGloss',
  'revealShade',
  'landShade',
];

/** Estilo de uma parte num instante (type alias: atribuível a Keyframe da WAAPI). */
export type PartStyle = { readonly opacity?: number; readonly transform?: string };

export type TurnFrame = Readonly<Record<TurnPart, PartStyle>>;
export type PartKeyframe = PartStyle & { readonly offset: number };

/** Virada automática: sobe devagar, acelera no meio e pousa suave. */
export const TURN_EASING = 'cubic-bezier(0.45, 0.05, 0.25, 1)';
/** Depois de soltar o arraste: continua do ponto em que o dedo deixou, desacelerando. */
export const SETTLE_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

const DURATION_TWO_PAGE_MS = 900;
const DURATION_SINGLE_MS = 650;
const MIN_SETTLE_MS = 180;
/** Quanto a folha "sobe" em direção ao leitor no meio da virada. */
const LIFT_PX = 14;
const MAX_FACE_SHADE = 0.42;
const MAX_GLOSS = 0.5;
const MAX_CAST_SHADOW = 0.38;
/** Quadros amostrados por animação: suficiente para curvas suaves de opacidade. */
const SAMPLES = 16;

export function turnDurationMs(twoPage: boolean): number {
  return twoPage ? DURATION_TWO_PAGE_MS : DURATION_SINGLE_MS;
}

/** Duração do trecho restante após soltar, proporcional à distância que falta. */
export function settleDurationMs(twoPage: boolean, from: number, to: number): number {
  return Math.max(MIN_SETTLE_MS, Math.abs(to - from) * turnDurationMs(twoPage) * 0.85);
}

/** Um trecho animado da virada, do progresso `from` ao `to`. */
export interface TurnSegment {
  readonly from: number;
  readonly to: number;
  readonly duration: number;
  readonly easing: string;
  /** Desfecho ao terminar: a abertura muda (true) ou a folha volta ao lugar (false). */
  readonly completes: boolean;
}

/** Virada automática (botão, teclado, canto): do início ao fim. */
export function autoTurn(twoPage: boolean): TurnSegment {
  const duration = turnDurationMs(twoPage);
  return { from: 0, to: 1, duration, easing: TURN_EASING, completes: true };
}

/** Depois de soltar o arraste: do ponto atual até pousar (conclui) ou voltar (cancela). */
export function settleTurn(twoPage: boolean, from: number, complete: boolean): TurnSegment {
  const to = complete ? 1 : 0;
  const duration = settleDurationMs(twoPage, from, to);
  return { from, to, duration, easing: SETTLE_EASING, completes: complete };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Interpolação de Hermite entre as bordas a e b (0 antes de a, 1 depois de b). */
export function smoothstep(a: number, b: number, x: number): number {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/**
 * Ângulo da folha em graus. Duas páginas: gira em torno da lombada (−180° ao avançar,
 * +180° ao voltar). Página única: gira pela borda esquerda; ao voltar, a página que
 * entra faz o caminho inverso (−180° → 0°).
 */
export function leafAngle(p: number, g: TurnGeometry): number {
  if (g.twoPage) return g.direction === 'next' ? -180 * p : 180 * p;
  return g.direction === 'next' ? -180 * p : -180 * (1 - p);
}

/** Fração do giro já percorrida a partir do lado de origem (0 = deitada na origem). */
function turned(p: number, g: TurnGeometry): number {
  return Math.abs(leafAngle(p, g)) / 180;
}

/** Na página única a folha sai (ou entra) pela esquerda do livro: some/aparece no trajeto. */
function leafOpacity(p: number, g: TurnGeometry): number {
  if (g.twoPage) return 1;
  return g.direction === 'next' ? 1 - smoothstep(0.55, 0.95, p) : smoothstep(0.05, 0.45, p);
}

export function turnFrame(p: number, g: TurnGeometry): TurnFrame {
  const t = turned(clamp01(p), g);
  const lift = Math.sin(Math.PI * t) * LIFT_PX;
  const angle = leafAngle(clamp01(p), g);
  return {
    // Opacidade e 3D não podem estar no mesmo elemento: opacity < 1 (ou animada) achata
    // o preserve-3d e o verso da folha passa a mostrar a frente espelhada.
    fade: { opacity: leafOpacity(clamp01(p), g) },
    leaf: { transform: `translateZ(${lift.toFixed(2)}px) rotateY(${angle.toFixed(2)}deg)` },
    // A face escurece ao ficar de perfil para a luz e clareia ao deitar do outro lado.
    frontShade: { opacity: MAX_FACE_SHADE * smoothstep(0, 0.5, t) },
    backShade: { opacity: MAX_FACE_SHADE * (1 - smoothstep(0.5, 1, t)) },
    // Reflexo perto da lombada: sugere a curvatura do papel ao levantar.
    frontGloss: { opacity: MAX_GLOSS * Math.sin(Math.PI * smoothstep(0, 0.5, t)) },
    backGloss: { opacity: MAX_GLOSS * Math.sin(Math.PI * smoothstep(0.5, 1, t)) },
    // Sombra da folha sobre a página que vai sendo revelada…
    revealShade: { opacity: MAX_CAST_SHADOW * Math.sin(Math.PI * smoothstep(0, 0.75, t)) },
    // …e sobre a página onde ela vai pousar (só existe com duas páginas).
    landShade: {
      opacity: g.twoPage ? MAX_CAST_SHADOW * Math.sin(Math.PI * smoothstep(0.45, 1, t)) : 0,
    },
  };
}

/** Keyframes de cada parte entre os progressos `from` e `to`, amostrados uniformemente. */
export function sampleKeyframes(
  from: number,
  to: number,
  g: TurnGeometry,
): Record<TurnPart, PartKeyframe[]> {
  const out = Object.fromEntries(TURN_PARTS.map((part) => [part, []])) as unknown as Record<
    TurnPart,
    PartKeyframe[]
  >;
  for (let i = 0; i < SAMPLES; i++) {
    const offset = i / (SAMPLES - 1);
    const frame = turnFrame(from + (to - from) * offset, g);
    for (const part of TURN_PARTS) out[part].push({ ...frame[part], offset });
  }
  return out;
}
