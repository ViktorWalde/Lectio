import {
  IDENTITY,
  apply,
  compose,
  invert,
  mirrorX,
  reflectAcross,
  rotateTo,
  toCssMatrix,
  translate,
} from './affine';

const close = (p: { x: number; y: number }, x: number, y: number) => {
  expect(p.x).toBeCloseTo(x, 9);
  expect(p.y).toBeCloseTo(y, 9);
};

describe('affine', () => {
  it('composes right-to-left: the inner transform runs first', () => {
    const m = compose(translate(10, 0), mirrorX(0));
    close(apply(m, { x: 3, y: 4 }), 7, 4); // espelha (−3) e depois translada (+10)
  });

  it('inverts back to the identity', () => {
    const m = compose(rotateTo({ x: 0.6, y: 0.8 }, { x: 5, y: -2 }), translate(-7, 3));
    const id = compose(invert(m), m);
    for (const k of ['a', 'b', 'c', 'd', 'e', 'f'] as const)
      expect(id[k]).toBeCloseTo(IDENTITY[k], 9);
  });

  it('reflects across a line: points on it stay, the rest swap sides at equal distance', () => {
    const line = { point: { x: 2, y: 0 }, normal: { x: Math.SQRT1_2, y: Math.SQRT1_2 } };
    const r = reflectAcross(line.point, line.normal);
    close(apply(r, { x: 2, y: 0 }), 2, 0);
    close(apply(r, { x: 0, y: 2 }), 0, 2); // também está na reta x + y = 2
    close(apply(r, { x: 3, y: 1 }), 1, -1);
    close(apply(compose(r, r), { x: 9, y: -4 }), 9, -4); // involução
  });

  it('serializes to CSS matrix(), without -0 or float noise', () => {
    expect(toCssMatrix(mirrorX(0))).toBe('matrix(-1, 0, 0, 1, 0, 0)');
    expect(toCssMatrix(translate(1 / 3, -1e-12))).toBe('matrix(1, 0, 0, 1, 0.33333, 0)');
  });
});
