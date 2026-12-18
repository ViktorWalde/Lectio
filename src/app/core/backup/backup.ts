import { AnnotationRecord, ReadingProgressRecord, VisualPreferences } from '../models';
import { sanitizePreferences } from '../preferences/preferences';
import {
  MAX_PINS,
  MAX_RECENTS,
  QuickEntry,
  sanitizeQuickEntries,
} from '../quick-access/quick-access';
import {
  sanitizeAnnotations,
  sanitizeCompletedSteps,
  sanitizeProgressMap,
} from '../storage/local-store';

/**
 * Arquivo de backup: tudo o que o leitor guardou neste navegador, para levar a outro ou não
 * perder ao limpar os dados do site. O formato do arquivo tem versão própria, independente das
 * chaves do armazenamento.
 */
export const BACKUP_FORMAT = 'lectiolume-backup';
export const BACKUP_VERSION = 1;
/** O armazenamento local do navegador guarda uns 5 MB: um backup maior não veio daqui. */
export const BACKUP_MAX_BYTES = 5 * 1024 * 1024;

export interface BackupData {
  readonly preferences: VisualPreferences;
  readonly progress: Readonly<Record<string, ReadingProgressRecord>>;
  readonly annotations: readonly AnnotationRecord[];
  readonly completedSteps: Readonly<Record<string, boolean>>;
  readonly pins: readonly QuickEntry[];
  readonly recents: readonly QuickEntry[];
}

/** O que um arquivo trouxe; seção ausente fica como está no navegador. */
export type BackupSections = Partial<BackupData>;

export interface BackupFile {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: number;
  readonly exportedAt: string;
  readonly data: BackupData;
}

export type BackupError = 'not-json' | 'not-backup' | 'newer-version';

export type ParsedBackup =
  | { readonly ok: true; readonly exportedAt: number | null; readonly data: BackupSections }
  | { readonly ok: false; readonly error: BackupError };

export function createBackup(data: BackupData, now: number): BackupFile {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date(now).toISOString(),
    data,
  };
}

/** `lectiolume-backup-AAAA-MM-DD.json`, na data local. */
export function backupFileName(now: number): string {
  const d = new Date(now);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `lectiolume-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Texto do arquivo → seções validadas com as mesmas regras do armazenamento local. */
export function parseBackup(text: string): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'not-json' };
  }
  if (!isRecord(raw) || raw['format'] !== BACKUP_FORMAT || !isRecord(raw['data'])) {
    return { ok: false, error: 'not-backup' };
  }
  const versionError = checkVersion(raw['version']);
  if (versionError) return { ok: false, error: versionError };
  const exportedAt = typeof raw['exportedAt'] === 'string' ? Date.parse(raw['exportedAt']) : NaN;
  return {
    ok: true,
    exportedAt: Number.isFinite(exportedAt) ? exportedAt : null,
    data: sectionsOf(raw['data']),
  };
}

function checkVersion(version: unknown): BackupError | null {
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return 'not-backup';
  }
  return version > BACKUP_VERSION ? 'newer-version' : null;
}

function sectionsOf(d: Record<string, unknown>): BackupSections {
  const has = (key: keyof BackupData) => key in d;
  return {
    ...(has('preferences') && { preferences: sanitizePreferences(d['preferences']) }),
    ...(has('progress') && { progress: sanitizeProgressMap(d['progress']) }),
    ...(has('annotations') && { annotations: sanitizeAnnotations(d['annotations']) }),
    ...(has('completedSteps') && { completedSteps: sanitizeCompletedSteps(d['completedSteps']) }),
    ...(has('pins') && { pins: sanitizeQuickEntries(d['pins'], MAX_PINS) }),
    ...(has('recents') && { recents: sanitizeQuickEntries(d['recents'], MAX_RECENTS) }),
  };
}

export interface BackupSummary {
  readonly works: number;
  readonly annotations: number;
  readonly steps: number;
  readonly pins: number;
  readonly recents: number;
  readonly preferences: boolean;
}

/** Quanto o arquivo traz, para o leitor conferir antes de importar. */
export function summarizeBackup(data: BackupSections): BackupSummary {
  return {
    works: Object.keys(data.progress ?? {}).length,
    annotations: data.annotations?.length ?? 0,
    steps: Object.keys(data.completedSteps ?? {}).length,
    pins: data.pins?.length ?? 0,
    recents: data.recents?.length ?? 0,
    preferences: data.preferences !== undefined,
  };
}
