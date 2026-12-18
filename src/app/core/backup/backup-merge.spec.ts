import { annotation, place, progress } from '../../testing/backup-fixtures';
import { DEFAULT_PREFS } from '../preferences/preferences';
import { MAX_PINS, MAX_RECENTS } from '../quick-access/quick-access';
import { BackupData } from './backup';
import { mergeBackup } from './backup-merge';

const HERE: BackupData = {
  preferences: DEFAULT_PREFS,
  progress: { a: progress('a', 50), b: progress('b', 10) },
  annotations: [annotation('a', 'a-b1', 5), annotation('a', 'a-b2', 5)],
  completedSteps: { 't:1': true },
  pins: [place('a', null, 1)],
  recents: [place('a', 'a-s1', 30), place('b', 'b-s1', 10)],
};

describe('mergeBackup', () => {
  it('de cada obra e de cada grifo fica o registro mais recente', () => {
    const merged = mergeBackup(HERE, {
      progress: { a: progress('a', 40), b: progress('b', 20), c: progress('c', 1) },
      annotations: [annotation('a', 'a-b2', 9), annotation('c', 'c-b1', 1)],
    });
    expect(merged.progress['a'].updatedAt).toBe(50); // o daqui é mais novo
    expect(merged.progress['b'].updatedAt).toBe(20);
    expect(Object.keys(merged.progress)).toEqual(['a', 'b', 'c']);
    expect(merged.annotations.map((x) => `${x.blockId}@${x.updatedAt}`)).toEqual([
      'a-b1@5',
      'a-b2@9',
      'c-b1@1',
    ]);
  });

  it('nada daqui some: seção ausente no arquivo fica como está', () => {
    expect(mergeBackup(HERE, {})).toEqual(HERE);
  });

  it('etapas somam; preferências passam a ser as do arquivo', () => {
    const prefs = { ...DEFAULT_PREFS, fontSizePx: 22 };
    const merged = mergeBackup(HERE, { completedSteps: { 't:2': true }, preferences: prefs });
    expect(merged.completedSteps).toEqual({ 't:1': true, 't:2': true });
    expect(merged.preferences).toEqual(prefs);
  });

  it('fixados daqui mantêm a tecla; os do arquivo entram depois, até o limite', () => {
    const many = Array.from({ length: MAX_PINS }, (_, i) => place(`w${i}`, null, i));
    const merged = mergeBackup(HERE, { pins: [place('a', null, 99), ...many] });
    expect(merged.pins).toHaveLength(MAX_PINS);
    expect(merged.pins[0]).toEqual(place('a', null, 1));
    expect(merged.pins[1].workId).toBe('w0');
  });

  it('recentes: os mais novos dos dois lados, sem repetir', () => {
    const merged = mergeBackup(HERE, {
      recents: [place('b', 'b-s1', 40), place('c', 'c-s1', 20)],
    });
    expect(merged.recents.map((r) => `${r.workId}@${r.at}`)).toEqual(['b@40', 'a@30', 'c@20']);
    const lots = Array.from({ length: 20 }, (_, i) => place('z', `z-s${i}`, 100 + i));
    expect(mergeBackup(HERE, { recents: lots }).recents).toHaveLength(MAX_RECENTS);
  });
});
