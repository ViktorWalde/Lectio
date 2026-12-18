import { TestBed } from '@angular/core/testing';

import { BackupFile, parseBackup } from '../core/backup/backup';
import { KEY_VALUE_STORAGE } from '../platform/storage';
import { buildWork, loadWork, provideContent, settle } from '../testing/content-fixtures';
import { memoryStorage } from '../testing/memory-storage';
import { AnnotationsStore } from './annotations-store';
import { DataBackup } from './data-backup';
import { PreferencesStore } from './preferences-store';
import { QuickAccessStore } from './quick-access-store';
import { ReadingProgressStore } from './reading-progress-store';
import { TracksStore } from './tracks-store';

const doc = buildWork({ id: 'a', sections: 2, blocksPerSection: 3 });

function setup(storage: ReturnType<typeof memoryStorage>): void {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [provideContent([doc]), { provide: KEY_VALUE_STORAGE, useValue: storage }],
  });
}

/** Usa o app num navegador e devolve o backup exportado dele, como texto. */
async function exportFromBrowserA(): Promise<string> {
  setup(memoryStorage());
  await loadWork('a');
  TestBed.inject(AnnotationsStore).highlight('a-s1', doc.sections[1].blocks[2], 'sage');
  TestBed.inject(PreferencesStore).set('fontSizePx', 22);
  TestBed.inject(TracksStore).toggleDone('trilha', 1);
  TestBed.inject(QuickAccessStore).togglePin({
    workId: 'a',
    sectionId: 'a-s1',
    workTitle: 'Obra a',
    sectionTitle: 'Seção 1',
  });
  TestBed.inject(ReadingProgressStore).restart(doc);
  return JSON.stringify(TestBed.inject(DataBackup).export(Date.now()));
}

describe('DataBackup', () => {
  it('o que um navegador exporta, outro importa, e fica gravado', async () => {
    const text = await exportFromBrowserA();
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error(parsed.error);

    const storageB = memoryStorage();
    setup(storageB);
    await settle();
    TestBed.inject(DataBackup).import(parsed.data);
    await settle();

    expect(
      TestBed.inject(AnnotationsStore)
        .all()
        .map((a) => a.blockId),
    ).toEqual(['a-s1-b2']);
    expect(TestBed.inject(PreferencesStore).prefs().fontSizePx).toBe(22);
    expect(TestBed.inject(TracksStore).isDone('trilha', 1)).toBe(true);
    expect(TestBed.inject(QuickAccessStore).pinAt(1)?.sectionId).toBe('a-s1');
    expect(TestBed.inject(ReadingProgressStore).get('a')?.lastBlockId).toBe('a-s0-b0');
    // Progresso gravado na hora, sem esperar o debounce.
    expect(JSON.parse(storageB.data.get('lectio.v2.progress')!)['a']).toBeTruthy();
    expect(JSON.parse(storageB.data.get('lectio.v1.pins')!)).toHaveLength(1);
  });

  it('importar não apaga o que já havia aqui', async () => {
    const text = await exportFromBrowserA();
    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error(parsed.error);

    setup(memoryStorage());
    await loadWork('a');
    TestBed.inject(AnnotationsStore).highlight('a-s0', doc.sections[0].blocks[0], 'amber');
    TestBed.inject(DataBackup).import(parsed.data);

    const blocks = TestBed.inject(AnnotationsStore)
      .all()
      .map((a) => a.blockId);
    expect(blocks.sort()).toEqual(['a-s0-b0', 'a-s1-b2']);
  });

  it('o arquivo traz formato e versão', async () => {
    const file = JSON.parse(await exportFromBrowserA()) as BackupFile;
    expect(file.format).toBe('lectiolume-backup');
    expect(file.version).toBe(1);
  });
});
