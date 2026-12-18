import { AnnotationRecord, ReadingProgressRecord } from '../core/models';
import { QuickEntry } from '../core/quick-access/quick-access';

/** Registros completos para os testes de backup: só o que importa em cada caso varia. */
export const progress = (workId: string, updatedAt: number): ReadingProgressRecord => ({
  workId,
  percent: 40,
  lastSectionId: `${workId}-s1`,
  lastBlockId: `${workId}-b3`,
  scrollY: 900,
  scrollRatio: 0.4,
  updatedAt,
});

export const annotation = (
  workId: string,
  blockId: string,
  updatedAt: number,
): AnnotationRecord => ({
  id: `${workId}:${blockId}`,
  workId,
  sectionId: `${workId}-s1`,
  blockId,
  tone: 'amber',
  bookmarked: true,
  note: '',
  excerpt: 'trecho',
  updatedAt,
});

export const place = (workId: string, sectionId: string | null, at: number): QuickEntry => ({
  workId,
  sectionId,
  workTitle: `Obra ${workId}`,
  sectionTitle: sectionId ? `Seção ${sectionId}` : null,
  at,
});
