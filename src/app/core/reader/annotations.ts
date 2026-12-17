import { AnnotationRecord, ContentBlock, HighlightTone } from '../models';
import { extractBlockText } from './block-text';

const EXCERPT_MAX_CHARS = 140;

export interface HighlightInput {
  readonly workId: string;
  readonly sectionId: string;
  readonly block: ContentBlock;
  readonly tone: HighlightTone;
  readonly now: number;
}

const isTarget = (a: AnnotationRecord, workId: string, blockId: string) =>
  a.workId === workId && a.blockId === blockId;

/** Índice bloco → grifo de uma obra: O(n) na construção, O(1) por consulta no render. */
export function annotationsForWork(
  list: readonly AnnotationRecord[],
  workId: string,
): Map<string, AnnotationRecord> {
  const map = new Map<string, AnnotationRecord>();
  for (const a of list) if (a.workId === workId) map.set(a.blockId, a);
  return map;
}

/** Cria o grifo (no topo da lista) ou troca a cor do existente. */
export function upsertHighlight(
  list: readonly AnnotationRecord[],
  { workId, sectionId, block, tone, now }: HighlightInput,
): AnnotationRecord[] {
  if (list.some((a) => isTarget(a, workId, block.id))) {
    return list.map((a) => (isTarget(a, workId, block.id) ? { ...a, tone, updatedAt: now } : a));
  }
  const created: AnnotationRecord = {
    id: `${workId}:${block.id}`,
    workId,
    sectionId,
    blockId: block.id,
    tone,
    bookmarked: true,
    note: '',
    excerpt: extractBlockText(block).slice(0, EXCERPT_MAX_CHARS),
    updatedAt: now,
  };
  return [created, ...list];
}

export function setAnnotationNote(
  list: readonly AnnotationRecord[],
  workId: string,
  blockId: string,
  note: string,
  now: number,
): AnnotationRecord[] {
  return list.map((a) => (isTarget(a, workId, blockId) ? { ...a, note, updatedAt: now } : a));
}

export function removeAnnotation(
  list: readonly AnnotationRecord[],
  workId: string,
  blockId: string,
): AnnotationRecord[] {
  return list.filter((a) => !isTarget(a, workId, blockId));
}
