import {
  Affine,
  Point,
  apply,
  applyLinear,
  compose,
  invert,
  mirrorX,
  reflectAcross,
} from '../../../core/geometry/affine';
import { clipToHalfPlane, rectPolygon } from '../../../core/geometry/polygon';
import { BookPage } from '../../../core/models';
import { TurnPlan } from '../../../core/reader/book-turn';
import { PageSide } from './book-page';

/**
 * Geometria de uma página sendo dobrada, como papel de verdade: o canto livre é puxado
 * até um ponto P; a dobra é a mediatriz entre a posição original do canto e P; tudo
 * além da dobra é refletido por cima, mostrando o verso.
 *
 * Espaço da virada: origem na lombada, no topo da página; x cresce para fora. A folha
 * fica à direita (x > 0) e pousa à esquerda. Voltar página é o mesmo movimento com o
 * tempo invertido, então um único espaço serve às quatro situações (avançar/voltar,
 * uma/duas páginas).
 */

export interface FoldDims {
  readonly pageWidth: number;
  /** Distância da lombada até a borda interna da página (meia calha; 0 na página única). */
  readonly inset: number;
  readonly height: number;
}

/** Canto puxado: o de baixo ou o de cima da borda externa. */
export type FoldCorner = 'top' | 'bottom';

export interface Fold {
  /** 0: folha deitada à direita · 1: deitada à esquerda. */
  readonly t: number;
  readonly point: Point;
  /** Normal unitária da dobra, apontando para o lado que dobra (o do canto original). */
  readonly normal: Point;
  /** Verso no espaço da virada. A frente não se move: fica na caixa da página. */
  readonly flapInSpace: Affine;
}

/**
 * O que cada camada mostra, em coordenadas dela (para `clip-path`): só o lado da lombada.
 * Recortar cada face, em vez de pôr tudo num contêiner girado, mantém a frente alinhada
 * aos pixels: sem reamostragem, o texto da página continua nítido durante a virada.
 */
export interface FoldClips {
  readonly front: Point[];
  readonly flap: Point[];
  /** A sombra do verso vai além dele (desfoque), mas também não passa da dobra. */
  readonly flapShadow: Point[];
}

/** Folga da sombra do verso além da página (≥ desfoque do box-shadow em page-turn.css). */
const SHADOW_BLEED_PX = 40;

export const outerEdge = (d: FoldDims): number => d.inset + d.pageWidth;

const edgeY = (d: FoldDims, corner: FoldCorner) => (corner === 'top' ? 0 : d.height);

/** Canto com a folha deitada à direita (início de avançar, fim de voltar). */
export function cornerAtRest(d: FoldDims, corner: FoldCorner): Point {
  return { x: outerEdge(d), y: edgeY(d, corner) };
}

/** Canto com a folha pousada à esquerda. */
export function cornerLanded(d: FoldDims, corner: FoldCorner): Point {
  return { x: -outerEdge(d), y: edgeY(d, corner) };
}

export function foldProgress(p: Point, d: FoldDims): number {
  const outer = outerEdge(d);
  return Math.min(1, Math.max(0, (outer - p.x) / (2 * outer)));
}

/**
 * Papel não estica: a borda presa ao canto mede `outerEdge` a partir da lombada, e a
 * diagonal até o outro canto da lombada também é fixa. O canto também não passa para fora
 * da própria borda (a dobra se inverteria). P fora disso volta ao limite.
 */
export function constrainCorner(p: Point, d: FoldDims, corner: FoldCorner): Point {
  const outer = outerEdge(d);
  const near = { x: 0, y: edgeY(d, corner) };
  const far = { x: 0, y: d.height - edgeY(d, corner) };
  const inside = { x: p.x, y: corner === 'top' ? Math.max(0, p.y) : Math.min(d.height, p.y) };
  return clampToCircle(clampToCircle(inside, near, outer), far, Math.hypot(outer, d.height));
}

function clampToCircle(p: Point, center: Point, radius: number): Point {
  const dx = p.x - center.x;
  const dy = p.y - center.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= radius) return p;
  return { x: center.x + (dx * radius) / dist, y: center.y + (dy * radius) / dist };
}

/** Dobra com o canto em `p` (já restrito). */
export function foldAt(p: Point, d: FoldDims, corner: FoldCorner): Fold {
  const origin = cornerAtRest(d, corner);
  const dx = origin.x - p.x;
  const dy = origin.y - p.y;
  const len = Math.hypot(dx, dy);
  const flat = len < 1e-6;
  const normal = flat ? { x: 1, y: 0 } : { x: dx / len, y: dy / len };
  const point = flat ? origin : { x: (origin.x + p.x) / 2, y: (origin.y + p.y) / 2 };

  // O verso pousa espelhado em relação à frente: (u, v) do verso ↔ (outer − u, v) da folha.
  const flapInSpace = compose(reflectAcross(point, normal), mirrorX(outerEdge(d) / 2));
  return { t: foldProgress(p, d), point, normal, flapInSpace };
}

export function foldClips(fold: Fold, d: FoldDims): FoldClips {
  const page = rectPolygon(0, 0, d.pageWidth, d.height);
  const toFlap = invert(fold.flapInSpace);
  const flapPoint = apply(toFlap, fold.point);
  const flapNormal = applyLinear(toFlap, fold.normal);
  const bleed = SHADOW_BLEED_PX;
  return {
    front: clipToHalfPlane(page, { x: fold.point.x - d.inset, y: fold.point.y }, fold.normal),
    flap: clipToHalfPlane(page, flapPoint, flapNormal),
    flapShadow: clipToHalfPlane(
      rectPolygon(-bleed, -bleed, d.pageWidth + 2 * bleed, d.height + 2 * bleed),
      flapPoint,
      flapNormal,
    ),
  };
}

/** O que cada face mostra: com o tempo invertido, voltar troca frente e verso. */
export interface FoldFaces {
  readonly front: BookPage | null;
  readonly back: BookPage | null;
  readonly frontSide: PageSide;
  readonly backSide: PageSide;
  /** Página única: o verso é papel em branco com o texto da frente transparecendo. */
  readonly showThrough: boolean;
}

export function foldFaces(plan: TurnPlan, twoPage: boolean): FoldFaces {
  if (!twoPage) {
    return {
      front: plan.leafFront,
      back: null,
      frontSide: 'single',
      backSide: 'single',
      showThrough: true,
    };
  }
  const next = plan.direction === 'next';
  return {
    front: next ? plan.leafFront : plan.leafBack,
    back: next ? plan.leafBack : plan.leafFront,
    frontSide: 'right',
    backSide: 'left',
    showThrough: false,
  };
}
