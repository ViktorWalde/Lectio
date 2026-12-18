import { WorkMeta, WorkSeries } from '../models';

/** Um grupo da estante: os volumes de uma série, ou as obras avulsas (`series` null). */
export interface ShelfGroup<W> {
  readonly series: Pick<WorkSeries, 'id' | 'title' | 'volumes'> | null;
  readonly works: readonly W[];
}

/**
 * Agrupa as obras da estante por série, na ordem em que cada série aparece, com os volumes em
 * ordem; as obras avulsas vêm num grupo só, no fim. Sem séries, é um grupo único.
 */
export function groupBySeries<W extends WorkMeta>(works: readonly W[]): ShelfGroup<W>[] {
  const bySeries = new Map<string, W[]>();
  const loose: W[] = [];
  for (const work of works) {
    if (!work.series) loose.push(work);
    else bySeries.set(work.series.id, [...(bySeries.get(work.series.id) ?? []), work]);
  }
  const groups: ShelfGroup<W>[] = [...bySeries.values()].map((volumes) => {
    const { id, title, volumes: total } = volumes[0].series as WorkSeries;
    const ordered = [...volumes].sort((a, b) => (a.series?.volume ?? 0) - (b.series?.volume ?? 0));
    return { series: { id, title, volumes: total }, works: ordered };
  });
  return loose.length > 0 ? [...groups, { series: null, works: loose }] : groups;
}
