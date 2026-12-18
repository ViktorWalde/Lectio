import { annotation, place, progress } from '../../testing/backup-fixtures';
import { DEFAULT_PREFS } from '../preferences/preferences';
import {
  BACKUP_FORMAT,
  BackupData,
  backupFileName,
  createBackup,
  parseBackup,
  summarizeBackup,
} from './backup';

const DATA: BackupData = {
  preferences: { ...DEFAULT_PREFS, fontSizePx: 21 },
  progress: { a: progress('a', 10) },
  annotations: [annotation('a', 'a-b1', 11)],
  completedSteps: { 'trilha:1': true },
  pins: [place('a', null, 1)],
  recents: [place('a', 'a-s1', 2)],
};

const text = (v: unknown) => JSON.stringify(v);

describe('backup', () => {
  it('o arquivo exportado volta igual ao importar', () => {
    const file = createBackup(DATA, Date.UTC(2026, 11, 18, 12));
    expect(file.format).toBe(BACKUP_FORMAT);
    expect(file.exportedAt).toBe('2026-12-18T12:00:00.000Z');
    const parsed = parseBackup(text(file));
    expect(parsed).toEqual({ ok: true, exportedAt: Date.UTC(2026, 11, 18, 12), data: DATA });
  });

  it('recusa o que não é backup e o que veio de uma versão mais nova', () => {
    expect(parseBackup('{ quebrado')).toEqual({ ok: false, error: 'not-json' });
    expect(parseBackup(text({ format: 'outro', version: 1, data: {} })).ok).toBe(false);
    expect(parseBackup(text({ format: BACKUP_FORMAT, version: 0, data: {} }))).toEqual({
      ok: false,
      error: 'not-backup',
    });
    expect(parseBackup(text([1, 2]))).toEqual({ ok: false, error: 'not-backup' });
    expect(parseBackup(text({ format: BACKUP_FORMAT, version: 2, data: {} }))).toEqual({
      ok: false,
      error: 'newer-version',
    });
  });

  it('valida cada seção com as regras do armazenamento; seção ausente não vem', () => {
    const parsed = parseBackup(
      text({
        format: BACKUP_FORMAT,
        version: 1,
        exportedAt: 'ontem',
        data: {
          annotations: [annotation('a', 'a-b1', 1), { workId: 'incompleto' }],
          progress: { a: progress('b', 1) }, // chave não bate com o workId
          pins: 'não é lista',
        },
      }),
    );
    expect(parsed).toEqual({
      ok: true,
      exportedAt: null,
      data: { annotations: [annotation('a', 'a-b1', 1)], progress: {}, pins: [] },
    });
  });

  it('resume o conteúdo e nomeia o arquivo com a data local', () => {
    expect(summarizeBackup(DATA)).toEqual({
      works: 1,
      annotations: 1,
      steps: 1,
      pins: 1,
      recents: 1,
      preferences: true,
    });
    expect(summarizeBackup({}).preferences).toBe(false);
    expect(backupFileName(new Date(2026, 0, 5, 23, 59).getTime())).toBe(
      'lectiolume-backup-2026-01-05.json',
    );
  });
});
