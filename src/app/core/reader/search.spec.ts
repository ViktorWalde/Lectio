import { CATALOG } from '../data/catalog';
import { countTopics, filterCatalog, searchInWork, searchWorks } from './search';

describe('filterCatalog', () => {
  const all = { query: '', topic: null, format: 'all' as const };

  it('returns the full catalog without filters', () => {
    expect(filterCatalog(CATALOG, all)).toHaveLength(CATALOG.length);
  });

  it('filters by format and topic together', () => {
    const out = filterCatalog(CATALOG, { ...all, format: 'book', topic: 'Embarcados' });
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((w) => w.format === 'book' && w.topics.includes('Embarcados'))).toBe(true);
  });

  it('matches the query case-insensitively against title, author, summary and topics', () => {
    expect(filterCatalog(CATALOG, { ...all, query: '  KOTLIN ' }).map((w) => w.id)).toContain(
      'kotlin-desktop-concorrencia',
    );
  });
});

describe('searchWorks', () => {
  it('returns everything for a blank query', () => {
    expect(searchWorks(CATALOG, '   ')).toBe(CATALOG);
  });

  it('finds works by topic', () => {
    expect(searchWorks(CATALOG, 'robótica').map((w) => w.id)).toEqual(['ros2-arquitetura']);
  });
});

describe('searchInWork', () => {
  const work = CATALOG[0];

  it('ignores queries shorter than two characters', () => {
    expect(searchInWork(work, 'a')).toEqual([]);
  });

  it('returns one hit per matching block with a context snippet', () => {
    const hits = searchInWork(work, 'std::expected');
    expect(hits.length).toBeGreaterThan(0);
    for (const h of hits) {
      expect(h.snippet.toLowerCase()).toContain('std::expected');
      expect(work.sections.find((s) => s.id === h.sectionId)).toBeDefined();
    }
    expect(new Set(hits.map((h) => h.blockId)).size).toBe(hits.length);
  });

  it('respects the result limit', () => {
    expect(searchInWork(work, 'e', 3).length).toBe(0);
    expect(searchInWork(work, 'de', 2).length).toBeLessThanOrEqual(2);
  });
});

describe('countTopics', () => {
  it('counts each topic once per work', () => {
    const total = countTopics(CATALOG).reduce((acc, t) => acc + t.count, 0);
    expect(total).toBe(CATALOG.reduce((acc, w) => acc + w.topics.length, 0));
  });
});
