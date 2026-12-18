import { AnnotationRecord, HighlightTone, ReadingProgressRecord } from '../models';
import { STORAGE_MIGRATIONS } from './storage-migrations';

/**
 * Chaves versionadas. Ao mudar um formato persistido, incremente a versão da chave e
 * registre a migração da anterior em storage-migrations.ts.
 */
export const STORAGE_KEYS = {
  prefs: 'lectio.v1.prefs',
  progress: 'lectio.v2.progress',
  annotations: 'lectio.v1.annotations',
  completedSteps: 'lectio.v1.trackSteps',
  pins: 'lectio.v1.pins',
  recents: 'lectio.v1.recents',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/**
 * O que o app usa de um armazenamento chave → texto: o `localStorage` no navegador
 * (platform/storage.ts) ou um falso em memória nos testes. null = indisponível.
 */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Lê e valida um valor JSON. Sem a chave atual, migra a versão anterior (grava a nova e só
 * então apaga a antiga). Qualquer falha (storage bloqueado, JSON corrompido, formato
 * inesperado) cai no `sanitize(undefined)`, nunca em exceção.
 */
export function readJson<T>(
  storage: KeyValueStorage | null,
  key: StorageKey,
  sanitize: (raw: unknown) => T,
): T {
  try {
    const raw = storage?.getItem(key);
    if (raw) return sanitize(JSON.parse(raw));
    const legacy = storage && readLegacy(storage, key);
    if (!legacy) return sanitize(undefined);
    const value = sanitize(legacy.value);
    if (writeJson(storage, key, value)) legacy.keys.forEach((k) => storage.removeItem(k));
    return value;
  } catch {
    return sanitize(undefined);
  }
}

/** Valor da versão anterior mais recente que existir, já migrado até `key`. */
function readLegacy(
  storage: KeyValueStorage,
  key: string,
): { value: unknown; keys: string[] } | null {
  const step = STORAGE_MIGRATIONS[key];
  if (!step) return null;
  const raw = storage.getItem(step.from);
  const older = raw ? { value: JSON.parse(raw), keys: [] } : readLegacy(storage, step.from);
  if (!older) return null;
  return { value: step.migrate(older.value), keys: [...older.keys, step.from] };
}

/** Grava sem propagar erros (cota excedida, modo privado, iframe sandbox). Devolve se gravou. */
export function writeJson(
  storage: KeyValueStorage | null,
  key: StorageKey,
  value: unknown,
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    /* storage indisponível: a sessão segue apenas em memória */
    return false;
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

/** Mantém apenas registros válidos cuja chave coincide com o `workId`; campos extras saem. */
export function sanitizeProgressMap(raw: unknown): Record<string, ReadingProgressRecord> {
  if (!isObj(raw)) return {};
  const out: Record<string, ReadingProgressRecord> = {};
  for (const [key, rec] of Object.entries(raw)) {
    if (!isProgressRecord(rec) || rec.workId !== key) continue;
    out[key] = {
      workId: rec.workId,
      percent: Math.min(100, Math.max(0, rec.percent)),
      lastSectionId: rec.lastSectionId,
      lastBlockId: rec.lastBlockId,
      scrollY: rec.scrollY,
      scrollRatio: rec.scrollRatio,
      updatedAt: rec.updatedAt,
    };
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
