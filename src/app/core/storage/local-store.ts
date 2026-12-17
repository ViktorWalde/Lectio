import { AnnotationRecord, HighlightTone, ReadingProgressRecord } from '../models';

/** Chaves versionadas: incrementar o sufixo ao mudar o formato persistido. */
export const STORAGE_KEYS = {
  prefs: 'lectio.v1.prefs',
  progress: 'lectio.v1.progress',
  annotations: 'lectio.v1.annotations',
  completedSteps: 'lectio.v1.trackSteps',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/**
 * Lê e valida um valor JSON. Qualquer falha (storage bloqueado, JSON corrompido,
 * formato inesperado) cai no `sanitize(undefined)`, nunca em exceção.
 */
export function readJson<T>(key: StorageKey, sanitize: (raw: unknown) => T): T {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    return sanitize(raw ? JSON.parse(raw) : undefined);
  } catch {
    return sanitize(undefined);
  }
}

/** Grava sem propagar erros (cota excedida, modo privado, iframe sandbox). */
export function writeJson(key: StorageKey, value: unknown): void {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    /* storage indisponível: a sessão segue apenas em memória */
  }
}

/* ---------- Validadores de formato ---------- */

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const TONES: readonly HighlightTone[] = ['amber', 'sage', 'terracotta'];

function isProgressRecord(v: unknown): v is ReadingProgressRecord {
  return (
    isObj(v) &&
    isStr(v['workId']) &&
    isNum(v['percent']) &&
    isStr(v['lastSectionId']) &&
    isStr(v['lastBlockId']) &&
    isNum(v['scrollY']) &&
    isNum(v['scrollRatio']) &&
    isNum(v['spreadIndex']) &&
    isNum(v['updatedAt'])
  );
}

function isAnnotation(v: unknown): v is AnnotationRecord {
  return (
    isObj(v) &&
    isStr(v['id']) &&
    isStr(v['workId']) &&
    isStr(v['sectionId']) &&
    isStr(v['blockId']) &&
    TONES.includes(v['tone'] as HighlightTone) &&
    typeof v['bookmarked'] === 'boolean' &&
    isStr(v['note']) &&
    isStr(v['excerpt']) &&
    isNum(v['updatedAt'])
  );
}

/** Mantém apenas registros válidos cuja chave coincide com o `workId`. */
export function sanitizeProgressMap(raw: unknown): Record<string, ReadingProgressRecord> {
  if (!isObj(raw)) return {};
  const out: Record<string, ReadingProgressRecord> = {};
  for (const [key, rec] of Object.entries(raw)) {
    if (isProgressRecord(rec) && rec.workId === key) {
      out[key] = { ...rec, percent: Math.min(100, Math.max(0, rec.percent)) };
    }
  }
  return out;
}

export function sanitizeAnnotations(raw: unknown): AnnotationRecord[] {
  return Array.isArray(raw) ? raw.filter(isAnnotation) : [];
}

export function sanitizeCompletedSteps(raw: unknown): Record<string, boolean> {
  if (!isObj(raw)) return {};
  const out: Record<string, boolean> = {};
  for (const [key, done] of Object.entries(raw)) {
    if (done === true) out[key] = true;
  }
  return out;
}
