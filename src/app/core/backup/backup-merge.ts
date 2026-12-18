import { AnnotationRecord, ReadingProgressRecord } from '../models';
import {
  MAX_PINS,
  MAX_RECENTS,
  QuickEntry,
  sameTarget,
  sanitizeQuickEntries,
} from '../quick-access/quick-access';
import { BackupData, BackupSections } from './backup';

/**
 * Importar junta o backup aos dados do navegador, sem apagar nada: de cada obra e de cada grifo
 * fica o registro mais recente; etapas concluídas somam; fixados e recentes se juntam dentro dos
 * limites. As preferências visuais, que não têm data, passam a ser as do arquivo.
 */
export function mergeBackup(current: BackupData, incoming: BackupSections): BackupData {
  return {
    preferences: incoming.preferences ?? current.preferences,
    progress: mergeProgress(current.progress, incoming.progress ?? {}),
    annotations: mergeAnnotations(current.annotations, incoming.annotations ?? []),
    completedSteps: { ...current.completedSteps, ...incoming.completedSteps },
    pins: mergePins(current.pins, incoming.pins ?? []),
    recents: sanitizeQuickEntries(
      [...current.recents, ...(incoming.recents ?? [])].sort((a, b) => b.at - a.at),
      MAX_RECENTS,
    ),
  };
}

function mergeProgress(
  current: Readonly<Record<string, ReadingProgressRecord>>,
  incoming: Readonly<Record<string, ReadingProgressRecord>>,
): Record<string, ReadingProgressRecord> {
  const out = { ...current };
  for (const [workId, rec] of Object.entries(incoming)) {
    const mine = out[workId];
    if (!mine || rec.updatedAt > mine.updatedAt) out[workId] = rec;
  }
  return out;
}

const annotationKey = (a: AnnotationRecord) => `${a.workId}\u0000${a.blockId}`;

/** Grifo mais novo de cada bloco; os de cá mantêm a ordem, os novos entram no fim. */
function mergeAnnotations(
  current: readonly AnnotationRecord[],
  incoming: readonly AnnotationRecord[],
): AnnotationRecord[] {
  const newest = new Map<string, AnnotationRecord>();
  for (const a of [...current, ...incoming]) {
    const key = annotationKey(a);
    const seen = newest.get(key);
    if (!seen || a.updatedAt > seen.updatedAt) newest.set(key, a);
  }
  return [...newest.values()];
}

/** Os fixados daqui mantêm a tecla; os do arquivo entram depois, até o limite. */
function mergePins(current: readonly QuickEntry[], incoming: readonly QuickEntry[]): QuickEntry[] {
  const out = [...current];
  for (const pin of incoming) {
    if (out.length === MAX_PINS) break;
    if (!out.some((p) => sameTarget(p, pin))) out.push(pin);
  }
  return out;
}
