import { summarizeWork } from '../content/static-source';
import { CATALOG } from '../data/catalog';
import { ReadingProgressRecord } from '../models';
import {
  bookPercent,
  bookProgressRecord,
  continueReadingEntries,
  lastReadWorkId,
  scrollRatio,
  startOfWork,
} from './progress';

const SUMMARIES = CATALOG.map(summarizeWork);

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
      SUMMARIES,
    );
    expect(entries.map((e) => e.work.id)).toEqual([second.id, first.id]);
  });

  it('estimates at least one remaining minute and ignores unknown works', () => {
    const entries = continueReadingEntries(
      { [first.id]: rec(first.id, 99.6, 1), ghost: { ...rec(first.id, 50, 2), workId: 'ghost' } },
      SUMMARIES,
    );
    expect(entries).toHaveLength(1);
    expect(entries[0].remainingMin).toBe(1);
    expect(entries[0].percent).toBe(100);
  });
});

describe('lastReadWorkId', () => {
  it('is the most recently updated work, finished or not', () => {
    const records = { [first.id]: rec(first.id, 40, 1), [second.id]: rec(second.id, 100, 2) };
    expect(lastReadWorkId(records)).toBe(second.id);
    expect(lastReadWorkId({})).toBeUndefined();
  });
});

describe('startOfWork', () => {
  it('points at the first block of the first section', () => {
    const r = startOfWork(first, 42);
    expect(r).toMatchObject({ percent: 0, scrollRatio: 0, updatedAt: 42 });
    expect(r.lastBlockId).toBe(first.sections[0].blocks[0].id);
  });
});

describe('bookProgressRecord', () => {
  it('salva o bloco da abertura (não o número dela) e o percentual lido', () => {
    const block = first.sections[1].blocks[0];
    const r = bookProgressRecord(
      first,
      { sectionId: first.sections[1].id, block },
      { index: 1, total: 4 },
      7,
    );
    expect(r).toEqual({
      workId: first.id,
      percent: 50,
      lastSectionId: first.sections[1].id,
      lastBlockId: block.id,
      scrollY: 0,
      scrollRatio: 0.5,
      updatedAt: 7,
    });
  });

  it('sem bloco na abertura, aponta para o início da obra', () => {
    const r = bookProgressRecord(first, undefined, { index: 0, total: 1 }, 7);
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
