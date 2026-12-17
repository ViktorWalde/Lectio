import { FormatFilter, Work, WorkMeta } from '../models';
import { extractBlockText } from './block-text';

export interface CatalogFilter {
  query: string;
  topic: string | null;
  format: FormatFilter;
}

export interface InTextMatch {
  sectionId: string;
  sectionTitle: string;
  blockId: string;
  snippet: string;
}

const norm = (s: string) => s.trim().toLowerCase();

/** Filtro da Estante: formato, tema e texto livre em título/autor/resumo/temas. */
export function filterCatalog<W extends WorkMeta>(catalog: readonly W[], f: CatalogFilter): W[] {
  const q = norm(f.query);
  return catalog.filter((w) => {
    if (f.format !== 'all' && w.format !== f.format) return false;
    if (f.topic && !w.topics.includes(f.topic)) return false;
    if (!q) return true;
    return (
      w.title.toLowerCase().includes(q) ||
      w.author.toLowerCase().includes(q) ||
      w.summary.toLowerCase().includes(q) ||
      w.topics.some((t) => t.toLowerCase().includes(q))
    );
  });
}

/** Busca rápida da bolha Spotlight (título, autor, temas). */
export function searchWorks<W extends WorkMeta>(
  catalog: readonly W[],
  query: string,
): readonly W[] {
  const q = norm(query);
  if (!q) return catalog;
  return catalog.filter(
    (w) =>
      w.title.toLowerCase().includes(q) ||
      w.author.toLowerCase().includes(q) ||
      w.topics.some((t) => t.toLowerCase().includes(q)),
  );
}

/** "Buscar neste texto": primeira ocorrência por bloco, com trecho de contexto. */
export function searchInWork(work: Work, query: string, limit = 20): InTextMatch[] {
  const q = norm(query);
  if (q.length < 2) return [];
  const hits: InTextMatch[] = [];
  for (const sec of work.sections) {
    for (const blk of sec.blocks) {
      const text = extractBlockText(blk);
      const idx = text.toLowerCase().indexOf(q);
      if (idx < 0) continue;
      const start = Math.max(0, idx - 32);
      const snippet = (start > 0 ? '…' : '') + text.slice(start, idx + 84) + '…';
      hits.push({ sectionId: sec.id, sectionTitle: sec.title, blockId: blk.id, snippet });
      if (hits.length >= limit) return hits;
    }
  }
  return hits;
}

export function countTopics(catalog: readonly WorkMeta[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const w of catalog) {
    for (const t of w.topics) counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return Array.from(counts, ([name, count]) => ({ name, count }));
}
