import { clipToHalfPlane, rectPolygon, toCssPolygon } from './polygon';

describe('polygon', () => {
  const square = rectPolygon(0, 0, 10, 10);

  it('keeps the side opposite to the normal', () => {
    const left = clipToHalfPlane(square, { x: 4, y: 0 }, { x: 1, y: 0 });
    expect(left).toEqual([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 10 },
      { x: 0, y: 10 },
    ]);
  });

  it('cuts a corner along a diagonal (triangle left over)', () => {
    const n = { x: Math.SQRT1_2, y: Math.SQRT1_2 };
    const corner = clipToHalfPlane(square, { x: 3, y: 0 }, n); // x + y ≤ 3
    expect(corner).toHaveLength(3);
    for (const p of corner) expect(p.x + p.y).toBeLessThanOrEqual(3 + 1e-9);
  });

  it('keeps everything or nothing when the line misses the polygon', () => {
    expect(clipToHalfPlane(square, { x: 20, y: 0 }, { x: 1, y: 0 })).toEqual(square);
    expect(clipToHalfPlane(square, { x: -5, y: 0 }, { x: 1, y: 0 })).toEqual([]);
  });

  it('serializes to CSS, with a degenerate polygon when empty', () => {
    expect(toCssPolygon(rectPolygon(0, 0, 1.005, 2))).toBe(
      'polygon(0px 0px, 1px 0px, 1px 2px, 0px 2px)',
    );
    expect(toCssPolygon([])).toBe('polygon(0px 0px, 0px 0px, 0px 0px)');
  });
});
