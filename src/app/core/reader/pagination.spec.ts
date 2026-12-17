import { CATALOG } from '../data/catalog';
import { Work } from '../models';
import {
  PaginationMetrics,
  buildBookPages,
  firstPageOfSpread,
  pageCapacity,
  spreadForBlock,
  totalSpreads,
} from './pagination';

const DESKTOP: PaginationMetrics = {
  fontSizePx: 18,
  lineHeight: 1.7,
  viewportWidth: 1440,
  viewportHeight: 900,
};

const blockIds = (w: Work) => w.sections.flatMap((s) => s.blocks.map((b) => b.id));

describe('buildBookPages', () => {
  it.each(CATALOG.map((w) => [w.id, w] as const))(
    'places every block of "%s" exactly once, in reading order',
    (_id, work) => {
      const pages = buildBookPages(work, DESKTOP);
      const placed = pages.flatMap((p) => p.items.map((i) => i.block.id));
      expect(placed).toEqual(blockIds(work));
      expect(pages.map((p) => p.pageNumber)).toEqual(pages.map((_, i) => i + 1));
    },
  );

  it('flags only the first block of each section as a section start', () => {
    const work = CATALOG[0];
    const starts = buildBookPages(work, DESKTOP)
      .flatMap((p) => p.items)
      .filter((i) => i.isSectionStart)
      .map((i) => i.block.id);
    expect(starts).toEqual(work.sections.map((s) => s.blocks[0].id));
  });

  it('returns one empty page for a work without blocks', () => {
    const empty: Work = { ...CATALOG[0], sections: [] };
    expect(buildBookPages(empty, DESKTOP)).toEqual([
      { pageNumber: 1, sectionTitle: empty.title, items: [] },
    ]);
  });

  it('needs at least as many pages when the type grows', () => {
    for (const work of CATALOG) {
      const normal = buildBookPages(work, DESKTOP).length;
      const large = buildBookPages(work, { ...DESKTOP, fontSizePx: 26, lineHeight: 2.1 }).length;
      expect(large).toBeGreaterThanOrEqual(normal);
    }
  });

  it('shrinks page capacity on phones and short viewports', () => {
    const phone = pageCapacity({ ...DESKTOP, viewportWidth: 390, viewportHeight: 700 });
    expect(phone).toBeLessThan(pageCapacity(DESKTOP));
  });
});

describe('spread helpers', () => {
  it('counts spreads for one- and two-page layouts', () => {
    expect(totalSpreads(5, true)).toBe(3);
    expect(totalSpreads(5, false)).toBe(5);
    expect(totalSpreads(0, true)).toBe(1);
  });

  it('maps spreads to their first page', () => {
    expect(firstPageOfSpread(2, true)).toBe(4);
    expect(firstPageOfSpread(2, false)).toBe(2);
  });

  it('finds the spread containing a block, falling back to 0', () => {
    const work = CATALOG[0];
    const pages = buildBookPages(work, { ...DESKTOP, viewportWidth: 390, viewportHeight: 600 });
    const lastPage = pages.length - 1;
    const lastBlock = pages[lastPage].items[0].block.id;
    expect(spreadForBlock(pages, lastBlock, false)).toBe(lastPage);
    expect(spreadForBlock(pages, lastBlock, true)).toBe(Math.floor(lastPage / 2));
    expect(spreadForBlock(pages, 'does-not-exist', true)).toBe(0);
  });
});
