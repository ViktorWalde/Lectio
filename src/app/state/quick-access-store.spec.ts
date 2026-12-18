import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { buildWork, provideContent, settle } from '../testing/content-fixtures';
import { memoryStorage } from '../testing/memory-storage';
import { provideTestRouting, visit } from '../testing/routing-fixtures';
import { KEY_VALUE_STORAGE } from '../platform/storage';
import { QuickAccessStore } from './quick-access-store';
import { ReaderSession } from './reader-session';

const docA = buildWork({ id: 'a', sections: 4, blocksPerSection: 3 });
const docB = buildWork({ id: 'b', sections: 4, blocksPerSection: 3 });

const place = (workId: string, sectionId: string | null) => ({
  workId,
  sectionId,
  workTitle: `Obra ${workId}`,
  sectionTitle: sectionId ? `Seção de ${sectionId}` : null,
});

let storage: ReturnType<typeof memoryStorage>;

function setup(works = [docA, docB]): void {
  TestBed.configureTestingModule({
    providers: [
      provideContent(works),
      provideTestRouting(),
      { provide: KEY_VALUE_STORAGE, useValue: storage },
    ],
  });
}

const quick = () => TestBed.inject(QuickAccessStore);
const url = () => TestBed.inject(Router).url;

describe('QuickAccessStore', () => {
  beforeEach(() => (storage = memoryStorage()));

  it('fixa e desfixa; os fixados sobrevivem a uma nova visita ao site', async () => {
    setup();
    await settle();
    expect(quick().togglePin(place('a', null))).toBe('pinned');
    expect(quick().togglePin(place('b', 'b-s2'))).toBe('pinned');
    expect(quick().pinAt(2)?.sectionId).toBe('b-s2');
    await settle();

    TestBed.resetTestingModule();
    setup();
    await settle();
    expect(
      quick()
        .pins()
        .map((p) => p.workId),
    ).toEqual(['a', 'b']);
    expect(quick().isPinned({ workId: 'a', sectionId: null })).toBe(true);
  });

  it('esconde lugares de obras que saíram do acervo, sem apagá-los', async () => {
    setup();
    await settle();
    quick().togglePin(place('b', null));
    await settle();

    TestBed.resetTestingModule();
    setup([docA]);
    await settle();
    expect(quick().pins()).toEqual([]);
    expect(JSON.parse(storage.data.get('lectio.v1.pins')!)).toHaveLength(1);
  });
});

describe('Acesso rápido na leitura', () => {
  beforeEach(() => {
    storage = memoryStorage();
    setup();
  });

  it('cada seção a que o leitor chega entra nos recentes, a mais nova primeiro', async () => {
    await visit('/ler/a');
    await visit('/ler/b/b-s2');
    await visit('/ler/a/a-s3');
    expect(
      quick()
        .recents()
        .map((r) => `${r.workId}/${r.sectionId}`),
    ).toEqual(['a/a-s3', 'b/b-s2', 'a/a-s0']);
    expect(quick().recents()[1]).toMatchObject({ workTitle: 'Obra b', sectionTitle: 'Seção 2' });
  });

  it('abrir um fixado: a seção pela URL; a obra, onde o leitor parou', async () => {
    const session = TestBed.inject(ReaderSession);
    session.openPlace({ workId: 'b', sectionId: 'b-s3' });
    await settle();
    expect(url()).toBe('/ler/b/b-s3');

    session.openPlace({ workId: 'a', sectionId: null });
    await settle();
    expect(url()).toBe('/ler/a/a-s0');
  });
});
