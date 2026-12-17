import { BookPageItem, ReadingProgressRecord, Work } from '../models';

export interface ContinueReadingEntry {
  readonly work: Work;
  readonly percent: number;
  readonly remainingMin: number;
}

/** Obras iniciadas e não concluídas, da leitura mais recente para a mais antiga. */
export function continueReadingEntries(
  records: Readonly<Record<string, ReadingProgressRecord>>,
  works: readonly Work[],
): ContinueReadingEntry[] {
  const byId = new Map(works.map((w) => [w.id, w]));
  return Object.values(records)
    .filter((r) => r.percent > 0 && r.percent < 100)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .flatMap((rec) => {
      const work = byId.get(rec.workId);
      if (!work) return [];
      const totalMin = work.sections.reduce((acc, s) => acc + s.estimatedMin, 0);
      const remainingMin = Math.max(1, Math.round(totalMin * (1 - rec.percent / 100)));
      return [{ work, percent: Math.round(rec.percent), remainingMin }];
    });
}

/** Registro apontando para o primeiro bloco da obra (leitura reiniciada). */
export function startOfWork(work: Work, now: number): ReadingProgressRecord {
  const first = work.sections[0];
  return {
    workId: work.id,
    percent: 0,
    lastSectionId: first.id,
    lastBlockId: first.blocks[0].id,
    scrollY: 0,
    scrollRatio: 0,
    updatedAt: now,
  };
}

/** Percentual no Livro Aberto: a abertura exibida conta como lida. */
export function bookPercent(spreadIndex: number, totalSpreads: number): number {
  return totalSpreads <= 1 ? 100 : Math.round(((spreadIndex + 1) / totalSpreads) * 100);
}

/**
 * Registro do Livro Aberto. A posição salva é o primeiro bloco da abertura exibida, nunca o
 * número da abertura: esse número muda com fonte, entrelinha e largura da tela.
 */
export function bookProgressRecord(
  work: Work,
  first: Pick<BookPageItem, 'sectionId' | 'block'> | undefined,
  spread: { readonly index: number; readonly total: number },
  now: number,
): ReadingProgressRecord {
  const percent = bookPercent(spread.index, spread.total);
  return {
    workId: work.id,
    percent,
    lastSectionId: first?.sectionId ?? work.sections[0].id,
    lastBlockId: first?.block.id ?? work.sections[0].blocks[0].id,
    scrollY: 0,
    scrollRatio: percent / 100,
    updatedAt: now,
  };
}

/** Fração rolada do documento, sempre em [0, 1]. */
export function scrollRatio(scrollY: number, scrollHeight: number, viewportHeight: number): number {
  const maxScroll = Math.max(1, scrollHeight - viewportHeight);
  return Math.min(1, Math.max(0, scrollY / maxScroll));
}
