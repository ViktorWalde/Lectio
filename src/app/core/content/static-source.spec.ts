import { CATALOG } from '../data/catalog';
import { WorkNotFoundError } from './content-source';
import { staticContentSource, summarizeWork } from './static-source';

const content = { works: CATALOG, glossary: {}, tracks: [] };

describe('summarizeWork', () => {
  it('keeps everything but the text and sums the reading time', () => {
    const work = CATALOG[0];
    const summary = summarizeWork(work);
    expect(summary).not.toHaveProperty('sections');
    expect(summary.title).toBe(work.title);
    expect(summary.estimatedMin).toBe(work.sections.reduce((acc, s) => acc + s.estimatedMin, 0));
  });
});

describe('staticContentSource', () => {
  it('serves a manifest of summaries and each work on demand', async () => {
    const source = staticContentSource(() => content);
    const catalog = await source.loadCatalog();
    expect(catalog.works.map((w) => w.id)).toEqual(CATALOG.map((w) => w.id));
    expect(await source.loadWork(CATALOG[2].id)).toBe(CATALOG[2]);
  });

  it('rejects an unknown work with WorkNotFoundError instead of serving another', async () => {
    const source = staticContentSource(() => content);
    await expect(source.loadWork('ghost')).rejects.toBeInstanceOf(WorkNotFoundError);
  });

  it('loads the content once, lazily, and retries after a failure', async () => {
    const load = vi
      .fn<() => Promise<typeof content>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(content);
    const source = staticContentSource(load);
    expect(load).not.toHaveBeenCalled();

    await expect(source.loadCatalog()).rejects.toThrow('offline');
    await source.loadCatalog();
    await source.loadWork(CATALOG[0].id);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
