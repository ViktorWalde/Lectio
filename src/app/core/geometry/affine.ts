/**
 * Transformações afins 2D (x' = a·x + c·y + e, y' = b·x + d·y + f), no mesmo formato
 * de `matrix(a, b, c, d, e, f)` do CSS. Funções puras, sem DOM.
 */

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Affine {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly e: number;
  readonly f: number;
}

export const IDENTITY: Affine = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

export function translate(x: number, y: number): Affine {
  return { ...IDENTITY, e: x, f: y };
}

export function scale(x: number, y: number): Affine {
  return { a: x, b: 0, c: 0, d: y, e: 0, f: 0 };
}

/** Espelho horizontal em torno da reta vertical x = axis. */
export function mirrorX(axis: number): Affine {
  return { a: -1, b: 0, c: 0, d: 1, e: 2 * axis, f: 0 };
}

/** Rotação que leva o eixo x à direção `unit` e depois translada a origem para `origin`. */
export function rotateTo(unit: Point, origin: Point): Affine {
  return { a: unit.x, b: unit.y, c: -unit.y, d: unit.x, e: origin.x, f: origin.y };
}

/** Reflexão em torno da reta que passa por `point` com normal unitária `normal`. */
export function reflectAcross(point: Point, normal: Point): Affine {
  const { x: nx, y: ny } = normal;
  const k = 2 * (point.x * nx + point.y * ny);
  return {
    a: 1 - 2 * nx * nx,
    b: -2 * nx * ny,
    c: -2 * nx * ny,
    d: 1 - 2 * ny * ny,
    e: k * nx,
    f: k * ny,
  };
}

/** `outer ∘ inner`: aplica `inner` primeiro. */
export function compose(outer: Affine, inner: Affine): Affine {
  return {
    a: outer.a * inner.a + outer.c * inner.b,
    b: outer.b * inner.a + outer.d * inner.b,
    c: outer.a * inner.c + outer.c * inner.d,
    d: outer.b * inner.c + outer.d * inner.d,
    e: outer.a * inner.e + outer.c * inner.f + outer.e,
    f: outer.b * inner.e + outer.d * inner.f + outer.f,
  };
}

export function invert(m: Affine): Affine {
  const det = m.a * m.d - m.b * m.c;
  return {
    a: m.d / det,
    b: -m.b / det,
    c: -m.c / det,
    d: m.a / det,
    e: (m.c * m.f - m.d * m.e) / det,
    f: (m.b * m.e - m.a * m.f) / det,
  };
}

export function apply(m: Affine, p: Point): Point {
  return { x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f };
}

/** Só a parte linear (para direções, sem translação). */
export function applyLinear(m: Affine, v: Point): Point {
  return { x: m.a * v.x + m.c * v.y, y: m.b * v.x + m.d * v.y };
}

export function toCssMatrix(m: Affine): string {
  const n = (v: number) => (Math.abs(v) < 1e-9 ? 0 : Number(v.toFixed(5)));
  return `matrix(${n(m.a)}, ${n(m.b)}, ${n(m.c)}, ${n(m.d)}, ${n(m.e)}, ${n(m.f)})`;
}
