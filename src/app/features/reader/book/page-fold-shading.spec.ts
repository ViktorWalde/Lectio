import { apply } from '../../../core/geometry/affine';
import { cornerAtRest, foldAt } from './page-fold';
import {
  SEAM_OVERLAP_PX,
  castStrip,
  curlStrip,
  foldIntensity,
  stripSizes,
} from './page-fold-shading';

const D = { pageWidth: 400, inset: 5, height: 600 };
const CLIP = 2000;

const close = (p: { x: number; y: number }, x: number, y: number) => {
  expect(p.x).toBeCloseTo(x, 6);
  expect(p.y).toBeCloseTo(y, 6);
};

describe('page fold shading', () => {
  const mid = foldAt({ x: 100, y: 520 }, D, 'bottom');

  it('runs the curl strip from just past the fold (no light seam) over the back face', () => {
    const { curl } = stripSizes(D);
    const strip = curlStrip(mid, D, CLIP);
    // Borda direita da faixa, no meio da altura, levada ao espaço da virada: logo além da dobra.
    const edge = apply(mid.flapInSpace, apply(strip.transform, { x: curl, y: CLIP }));
    const n = mid.normal;
    close(edge, mid.point.x + SEAM_OVERLAP_PX * n.x, mid.point.y + SEAM_OVERLAP_PX * n.y);
    // A faixa avança para o lado da lombada (oposto à normal).
    const inner = apply(mid.flapInSpace, apply(strip.transform, { x: 0, y: CLIP }));
    const along = (inner.x - edge.x) * mid.normal.x + (inner.y - edge.y) * mid.normal.y;
    expect(along).toBeLessThan(0);
  });

  it('starts the cast strip just under the fold (no light seam) and spreads it outward', () => {
    const strip = castStrip(mid, D, CLIP);
    const start = apply(strip.transform, { x: 0, y: CLIP });
    const n = mid.normal;
    close(
      { x: start.x + D.inset, y: start.y },
      mid.point.x - SEAM_OVERLAP_PX * n.x,
      mid.point.y - SEAM_OVERLAP_PX * n.y,
    );
    const end = apply(strip.transform, { x: stripSizes(D).cast, y: CLIP });
    const along = (end.x - start.x) * n.x + (end.y - start.y) * n.y;
    expect(along).toBeGreaterThan(0);
  });

  it('vanishes while the leaf lies flat, so start and end are seamless', () => {
    const flat = foldAt(cornerAtRest(D, 'bottom'), D, 'bottom');
    expect(foldIntensity(flat)).toBe(0);
    expect(curlStrip(flat, D, CLIP).opacity).toBe(0);
    expect(castStrip(flat, D, CLIP).opacity).toBe(0);
  });

  it('is strongest mid-turn', () => {
    const half = foldAt({ x: 0, y: D.height }, D, 'bottom');
    expect(foldIntensity(half)).toBeCloseTo(1, 6);
  });
});
