import { Point } from './affine';

/** Polígonos convexos simples (recortes da dobra). Funções puras, sem DOM. */

export function rectPolygon(x: number, y: number, width: number, height: number): Point[] {
  return [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ];
}

/**
 * Recorta um polígono convexo pelo semiplano {q : (q − point)·normal ≤ 0}
 * (Sutherland–Hodgman com uma só aresta de corte).
 */
export function clipToHalfPlane(poly: readonly Point[], point: Point, normal: Point): Point[] {
  const side = (q: Point) => (q.x - point.x) * normal.x + (q.y - point.y) * normal.y;
  const out: Point[] = [];
  poly.forEach((cur, i) => {
    const prev = poly[(i + poly.length - 1) % poly.length];
    const sc = side(cur);
    const sp = side(prev);
    if (sc <= 0 !== sp <= 0) out.push(lerp(prev, cur, sp / (sp - sc)));
    if (sc <= 0) out.push(cur);
  });
  return out;
}

function lerp(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** `clip-path: polygon(...)` em px; vazio vira um polígono degenerado (nada visível). */
export function toCssPolygon(poly: readonly Point[]): string {
  if (poly.length < 3) return 'polygon(0px 0px, 0px 0px, 0px 0px)';
  const px = (v: number) => `${Number(v.toFixed(2))}px`;
  return `polygon(${poly.map((p) => `${px(p.x)} ${px(p.y)}`).join(', ')})`;
}
