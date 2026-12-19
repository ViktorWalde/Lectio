import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { ContentSource } from '../core/content/content-source';
import { summarizeWork } from '../core/content/static-source';
import { TrackStep, Work, WorkEdition } from '../core/models';
import { buildWork, provideContent, settle } from '../testing/content-fixtures';
import { provideMemoryStorage, resizeWindow } from '../testing/platform-fixtures';
import { provideTestRouting, visit } from '../testing/routing-fixtures';
import { BookStore } from './book-store';
import { CONTENT_SOURCE } from './library-store';
import { NavigationStore } from './navigation-store';
import { PreferencesStore } from './preferences-store';
import { ReaderSession } from './reader-session';
import { ReadingProgressStore } from './reading-progress-store';
import { TracksStore } from './tracks-store';

const docA = buildWork({ id: 'a' });
const docB = buildWork({ id: 'b' });

function setup(): void {
  TestBed.configureTestingModule({
    providers: [provideContent([docA, docB]), provideTestRouting(), provideMemoryStorage()],
  });
  resizeWindow(1280, 900);
}

const session = () => TestBed.inject(ReaderSession);
const nav = () => TestBed.inject(NavigationStore);
const url = () => TestBed.inject(Router).url;

describe('ReaderSession', () => {
  beforeEach(setup);

  it('abre a obra pela URL e pede ao leitor de documentação a posição salva', async () => {
    session().openWork('a');
    await settle();
    expect(url()).toBe('/ler/a/a-s0');
    expect(nav().currentWork()?.id).toBe('a');
    expect(nav().scrollRequest()).toEqual({ kind: 'restore' });
  });

  it('mede a posição atual antes de trocar de obra (checkpoint)', async () => {
    await visit('/ler/a');
    const probe = vi.fn();
    TestBed.inject(ReadingProgressStore).registerProbe(probe);
    session().openWork('b');
    await settle();
    expect(probe).toHaveBeenCalledTimes(1);
    expect(nav().workId()).toBe('b');
  });

  it('no Livro, reabre no bloco salvo', async () => {
    TestBed.inject(PreferencesStore).set('readingMode', 'book_spread');
    const last = docA.sections.at(-1)!;
    TestBed.inject(ReadingProgressStore).save({
      workId: 'a',
      percent: 90,
      lastSectionId: last.id,
      lastBlockId: last.blocks.at(-1)!.id,
      scrollY: 0,
      scrollRatio: 0.9,
      updatedAt: 1,
    });
    session().openWork('a');
    await settle();
    const book = TestBed.inject(BookStore);
    expect(book.spread()).toBe(book.totalSpreads() - 1);
    expect(nav().scrollRequest()).toBeNull();
  });

  it('salta para a seção: rola na documentação, vira a página no livro', async () => {
    await visit('/ler/a');
    session().jumpToSection('a-s6');
    await settle();
    expect(url()).toBe('/ler/a/a-s6');
    expect(nav().scrollRequest()).toEqual({ kind: 'section', sectionId: 'a-s6', smooth: true });

    TestBed.inject(PreferencesStore).set('readingMode', 'book_spread');
    session().jumpToSection('a-s7');
    await settle();
    expect(TestBed.inject(BookStore).turn()).toMatchObject({ toBlockId: 'a-s7-b0' });
  });

  it('clicar de novo na seção em que a URL já está ainda leva ao início dela', async () => {
    await visit('/ler/a/a-s3');
    nav().clearScrollRequest(); // o leitor atendeu o pedido
    session().jumpToSection('a-s3');
    await settle();
    expect(nav().scrollRequest()).toEqual({ kind: 'section', sectionId: 'a-s3', smooth: true });
  });

  it('salta para um bloco (busca, caderno) com o bloco no fragmento da URL', async () => {
    await visit('/ler/a');
    session().jumpToBlock('a-s4', 'a-s4-b9');
    await settle();
    expect(url()).toBe('/ler/a/a-s4#a-s4-b9');
    expect(nav().scrollRequest()).toEqual({ kind: 'block', blockId: 'a-s4-b9', smooth: true });
  });
});

describe('ReaderSession: troca de edição', () => {
  it('a outra edição da obra aberta chega e o leitor volta ao trecho salvo', async () => {
    const editions: WorkEdition[] = [
      { language: 'pt-BR', kind: 'translation' },
      { language: 'en', kind: 'original' },
    ];
    const pt: Work = { ...docA, editions };
    const en: Work = { ...pt, language: 'en' };
    const source: ContentSource = {
      loadCatalog: async () => ({ works: [summarizeWork(pt)], glossary: {}, tracks: [] }),
      loadWork: async (_id, language) => (language === 'en' ? en : pt),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: CONTENT_SOURCE, useValue: source },
        provideTestRouting(),
        provideMemoryStorage(),
      ],
    });
    resizeWindow(1280, 900);
    await visit('/ler/a');
    nav().clearScrollRequest();

    nav().chooseEdition('en');
    await settle();
    expect(nav().currentWork()).toBe(en);
    expect(nav().scrollRequest()).toEqual({ kind: 'restore' });
  });
});

describe('ReaderSession: etapa de trilha no Livro Aberto', () => {
  const step = (workId: string, sectionId: string): TrackStep => ({
    workId,
    sectionId,
    linearOrder: 1,
    tier: '1x',
    label: '',
    objective: '',
  });

  beforeEach(() => {
    setup();
    TestBed.inject(PreferencesStore).set('readingMode', 'book_spread');
  });

  it('de outra obra, abre direto na seção, sem virar a partir da página da obra anterior', async () => {
    const book = TestBed.inject(BookStore);
    await visit('/ler/a');
    book.goTo(12);
    book.settle(book.turn()!.id, true);

    const target = docB.sections[3];
    session().openTrackStep('t', step('b', target.id));
    await settle();

    expect(book.turn()).toBeNull();
    const shown = [book.displayed().left, book.displayed().right].flatMap(
      (page) => page?.items.map((i) => i.block.id) ?? [],
    );
    expect(shown).toContain(target.blocks[0].id);
    expect(nav().sectionId()).toBe(target.id);
    expect(TestBed.inject(ReadingProgressStore).get('b')).toBeDefined();
    expect(TestBed.inject(TracksStore).activeTrackId()).toBe('t');
  });

  it('na mesma obra, vira a página até a seção', async () => {
    await visit('/ler/a');
    session().openTrackStep('t', step('a', 'a-s3'));
    await settle();
    expect(TestBed.inject(BookStore).turn()).toMatchObject({ from: 0, toBlockId: 'a-s3-b0' });
  });
});
