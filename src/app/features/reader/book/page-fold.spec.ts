import { apply } from '../../../core/geometry/affine';
import { BookPage } from '../../../core/models';
import { TurnPlan } from '../../../core/reader/book-turn';
import {
  FoldDims,
  constrainCorner,
  cornerAtRest,
  cornerLanded,
  foldAt,
  foldClips,
  foldFaces,
  foldProgress,
  outerEdge,
} from './page-fold';

const D: FoldDims = { pageWidth: 400, inset: 5, height: 600 };

const close = (p: { x: number; y: number }, x: number, y: number) => {
  expect(p.x).toBeCloseTo(x, 6);
  expect(p.y).toBeCloseTo(y, 6);
};

describe('page fold geometry', () => {
  it('lies flat at rest and over the facing page once landed', () => {
    const rest = foldAt(cornerAtRest(D, 'bottom'), D, 'bottom');
    expect(rest.t).toBe(0);
    const landed = foldAt(cornerLanded(D, 'bottom'), D, 'bottom');
    expect(landed.t).toBe(1);
    // O verso pousa exatamente sobre a página da esquerda: de −outer até −inset.
    close(apply(landed.flapInSpace, { x: 0, y: 0 }), -outerEdge(D), 0);
    close(apply(landed.flapInSpace, { x: D.pageWidth, y: D.height }), -D.inset, D.height);
  });

  it('carries the pulled corner exactly to the pointer', () => {
    for (const p of [
      { x: 300, y: 560 },
      { x: 120, y: 480 },
      { x: -200, y: 590 },
    ]) {
      const fold = foldAt(p, D, 'bottom');
      // Canto de baixo da borda externa: no verso é a borda esquerda (u = 0).
      close(apply(fold.flapInSpace, { x: 0, y: D.height }), p.x, p.y);
    }
    const top = foldAt({ x: 200, y: 40 }, D, 'top');
    close(apply(top.flapInSpace, { x: 0, y: 0 }), 200, 40);
  });

  it('shows only the spine side of the fold on both faces', () => {
    const fold = foldAt({ x: 100, y: 500 }, D, 'bottom');
    const n = fold.normal;
    const side = (q: { x: number; y: number }) =>
      (q.x - fold.point.x) * n.x + (q.y - fold.point.y) * n.y;
    expect(side({ x: 0, y: 0 })).toBeLessThan(0);
    expect(side(cornerAtRest(D, 'bottom'))).toBeGreaterThan(0);
    const clips = foldClips(fold, D);
    // Frente: coordenadas da página (x + inset no espaço da virada).
    for (const q of clips.front) expect(side({ x: q.x + D.inset, y: q.y })).toBeLessThan(1e-9);
    // Verso: levado ao espaço da virada pelo próprio movimento.
    for (const q of clips.flap) expect(side(apply(fold.flapInSpace, q))).toBeLessThan(1e-9);
    expect(clips.front.length).toBeGreaterThanOrEqual(3);
    expect(clips.flap.length).toBeGreaterThanOrEqual(3);
  });

  it('flat leaf: front whole, back hidden (zero area)', () => {
    const area = (poly: readonly { x: number; y: number }[]) =>
      Math.abs(
        poly.reduce((sum, p, i) => {
          const q = poly[(i + 1) % poly.length];
          return sum + p.x * q.y - q.x * p.y;
        }, 0),
      ) / 2;
    const clips = foldClips(foldAt(cornerAtRest(D, 'bottom'), D, 'bottom'), D);
    expect(area(clips.front)).toBeCloseTo(D.pageWidth * D.height, 6);
    expect(area(clips.flap)).toBeCloseTo(0, 6);
  });

  it('does not let paper stretch or the corner cross its own edge', () => {
    const far = constrainCorner({ x: 900, y: 0 }, D, 'bottom');
    expect(Math.hypot(far.x, far.y - D.height)).toBeLessThanOrEqual(outerEdge(D) + 1e-9);
    expect(constrainCorner({ x: 200, y: 700 }, D, 'bottom').y).toBeLessThanOrEqual(D.height);
    expect(constrainCorner({ x: 200, y: -50 }, D, 'top').y).toBeGreaterThanOrEqual(0);
    const fine = { x: 150, y: 520 };
    expect(constrainCorner(fine, D, 'bottom')).toEqual(fine);
  });

  it('measures progress along the turn', () => {
    expect(foldProgress({ x: 0, y: 600 }, D)).toBeCloseTo(0.5, 9);
    expect(foldProgress({ x: 999, y: 600 }, D)).toBe(0);
    expect(foldProgress({ x: -999, y: 600 }, D)).toBe(1);
  });
});

describe('fold faces', () => {
  const page = (n: number) => ({ number: n }) as unknown as BookPage;
  const plan = (direction: 'next' | 'prev'): TurnPlan => ({
    direction,
    under: { left: null, right: null } as unknown as TurnPlan['under'],
    leafFront: page(2),
    leafBack: page(3),
  });

  it('turning back is the same fold in reverse: front and back swap', () => {
    expect(foldFaces(plan('next'), true)).toMatchObject({ front: page(2), back: page(3) });
    expect(foldFaces(plan('prev'), true)).toMatchObject({ front: page(3), back: page(2) });
  });

  it('single page shows blank paper on the back, with the text showing through', () => {
    expect(foldFaces(plan('next'), false)).toMatchObject({
      front: page(2),
      back: null,
      showThrough: true,
    });
  });
});
