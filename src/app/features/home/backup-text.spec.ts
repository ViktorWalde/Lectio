import { backupItems, describeBackup, problemText } from './backup-text';

const none = { works: 0, annotations: 0, steps: 0, pins: 0, recents: 0, preferences: false };

describe('texto do backup', () => {
  it('lista só o que o arquivo traz, no singular ou no plural', () => {
    expect(backupItems(none)).toEqual([]);
    expect(backupItems({ ...none, works: 1, annotations: 3, preferences: true })).toEqual([
      'progresso em 1 obra',
      '3 grifos',
      'as preferências visuais',
    ]);
    expect(backupItems({ ...none, steps: 2, pins: 1, recents: 1 })).toEqual([
      '2 etapas de trilha',
      '1 fixado',
      '1 recente',
    ]);
  });

  it('resume em uma frase, com a data quando o arquivo a traz', () => {
    expect(describeBackup(['2 grifos'], null)).toBe('Backup: 2 grifos.');
    expect(describeBackup(['1 fixado', '2 grifos', 'as preferências visuais'], null)).toBe(
      'Backup: 1 fixado, 2 grifos e as preferências visuais.',
    );
    expect(describeBackup(['2 grifos'], Date.UTC(2026, 11, 18, 12))).toMatch(
      /^Backup de \d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}: 2 grifos\.$/,
    );
  });

  it('explica por que um arquivo foi recusado', () => {
    expect(problemText('not-json')).toContain('não é um backup');
    expect(problemText('newer-version')).toContain('versão mais nova');
  });
});
