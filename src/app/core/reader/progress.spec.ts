import { CATALOG } from '../data/catalog';
import { ReadingProgressRecord } from '../models';
import { bookPercent, continueReadingEntries, scrollRatio, startOfWork } from './progress';

const [first, second] = CATALOG;
const rec = (workId: string, percent: number, updatedAt: number): ReadingProgressRecord => ({
  ...startOfWork(
    CATALOG.find((w) => w.id === workId)!,
    updatedAt,
  ),
  percent,
});

describe('continueReadingEntries', () => {
  it('lists only started, unfinished works, most recent first', () => {
    const entries = continueReadingEntries(
      {
        [first.id]: rec(first.id, 40, 1),
        [second.id]: rec(second.id, 10, 2),
        [CATALOG[2].id]: rec(CATALOG[2].id, 100, 3),
        [CATALOG[3].id]: rec(CATALOG[3].id, 0, 4),
      },
      CATALOG,
    );
    expect(entries.map((e) => e.work.id)).toEqual([second.id, first.id]);
  });

  it('estimates at least one remaining minute and ignores unknown works', () => {
    const entries = continueReadingEntries(
      { [first.id]: rec(first.id, 99.6, 1), ghost: { ...rec(first.id, 50, 2), workId: 'ghost' } },
      CATALOG,
    );
    expect(entries).toHaveLength(1);
    expect(entries[0].remainingMin).toBe(1);
    expect(entries[0].percent).toBe(100);
  });
});

describe('startOfWork', () => {
  it('points at the first block of the first section', () => {
    const r = startOfWork(first, 42);
    expect(r).toMatchObject({ percent: 0, spreadIndex: 0, scrollRatio: 0, updatedAt: 42 });
    expect(r.lastBlockId).toBe(first.sections[0].blocks[0].id);
  });
});

describe('bookPercent / scrollRatio', () => {
  it('counts the visible spread as read', () => {
    expect(bookPercent(0, 1)).toBe(100);
    expect(bookPercent(0, 4)).toBe(25);
    expect(bookPercent(3, 4)).toBe(100);
  });

  it('clamps the scroll ratio to [0, 1] even for short documents', () => {
    expect(scrollRatio(500, 2000, 1000)).toBe(0.5);
    expect(scrollRatio(-10, 2000, 1000)).toBe(0);
    expect(scrollRatio(10, 800, 1000)).toBe(1);
  });
});
