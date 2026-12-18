import { CATALOG } from '../data/catalog';
import { PageMeasure, measuredPages, sameMeasure } from './page-measure';
import { bookItems } from './pagination';

const work = CATALOG[0];
const items = bookItems(work);

/** Medida com a mesma altura para todos os blocos. */
function uniform(height: number, capacity: number, workId = work.id): PageMeasure {
  return { workId, capacity, heights: new Map(items.map((i) => [i.block.id, height])) };
}

describe('measuredPages', () => {
  it('packs the blocks by their measured height', () => {
    const pages = measuredPages(work.id, items, work.title, uniform(100, 250));
    expect(pages?.map((p) => p.items.length)).toEqual([2, 2, 2]);
  });

  it('falls back (null) without a measure of this work covering every block', () => {
    expect(measuredPages(work.id, items, work.title, null)).toBeNull();
    expect(measuredPages(work.id, items, work.title, uniform(100, 250, 'outra'))).toBeNull();
    expect(measuredPages(work.id, items, work.title, uniform(100, 0))).toBeNull();
    const partial = uniform(100, 250);
    const heights = new Map(partial.heights);
    heights.delete(items[3].block.id);
    expect(measuredPages(work.id, items, work.title, { ...partial, heights })).toBeNull();
  });
});

describe('sameMeasure', () => {
  it('ignores sub-pixel layout noise but not a real change', () => {
    const a = uniform(100, 250);
    expect(sameMeasure(a, uniform(100.3, 250.2))).toBe(true);
    expect(sameMeasure(a, uniform(101, 250))).toBe(false);
    expect(sameMeasure(a, uniform(100, 251))).toBe(false);
    expect(sameMeasure(a, uniform(100, 250, 'outra'))).toBe(false);
    expect(sameMeasure(null, a)).toBe(false);
  });
});
