import { TestBed } from '@angular/core/testing';

import { CATALOG } from '../core/data/catalog';
import { TrackStep } from '../core/models';
import { buildWork, provideContent } from '../testing/content-fixtures';
import { BookStore } from './book-store';
import { HudStore } from './hud-store';
import { NavigationStore } from './navigation-store';
import { PreferencesStore } from './preferences-store';
import { ReaderSession } from './reader-session';
import { ReadingProgressStore } from './reading-progress-store';
import { ViewportStore } from './viewport-store';

describe('ReaderSession', () => {
  let session: ReaderSession;
  let nav: NavigationStore;
  let progress: ReadingProgressStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    session = TestBed.inject(ReaderSession);
    nav = TestBed.inject(NavigationStore);
    progress = TestBed.inject(ReadingProgressStore);
  });

  it('measures the current position before changing work (checkpoint)', () => {
    const probe = vi.fn();
    progress.registerProbe(probe);
    session.openWork(CATALOG[2].id);
    expect(probe).toHaveBeenCalledTimes(1);
    expect(nav.workId()).toBe(CATALOG[2].id);
    expect(nav.view()).toBe('reader');
  });

  it('asks the docs reader to restore the saved position', () => {
    session.openWork(CATALOG[1].id);
    expect(nav.scrollRequest()).toEqual({ kind: 'restore' });
  });

  it('restores the saved block when opening in book mode', () => {
    const work = CATALOG[0];
    const lastSection = work.sections.at(-1)!;
    TestBed.inject(PreferencesStore).set('readingMode', 'book_spread');
    progress.save(savedAt(work.id, lastSection.id, lastSection.blocks.at(-1)!.id));
    session.openWork(work.id);
    const book = TestBed.inject(BookStore);
    expect(book.spread()).toBe(book.totalSpreads() - 1);
    expect(book.spread()).toBeGreaterThan(0);
    expect(nav.scrollRequest()).toBeNull();
  });

  it('jumps to a section by scrolling in docs and by turning in book mode', () => {
    TestBed.inject(ViewportStore).width.set(400);
    const work = nav.currentWork();
    const target = work.sections.at(-1)!;
    session.jumpToSection(target.id);
    expect(nav.scrollRequest()).toEqual({ kind: 'section', sectionId: target.id });

    TestBed.inject(PreferencesStore).set('readingMode', 'book_spread');
    session.jumpToSection(target.id);
    expect(TestBed.inject(BookStore).target()).toBeGreaterThan(0);
  });

  it('closes the bubble when switching views', () => {
    const hud = TestBed.inject(HudStore);
    hud.open('ergonomics', 'right');
    session.setView('tracks');
    expect(hud.bubble()).toBeNull();
  });
});

function savedAt(workId: string, lastSectionId: string, lastBlockId: string) {
  return {
    workId,
    percent: 50,
    lastSectionId,
    lastBlockId,
    scrollY: 0,
    scrollRatio: 0.5,
    updatedAt: 1,
  };
}

describe('ReaderSession: etapa de trilha no Livro Aberto', () => {
  const [docA, docB] = [buildWork({ id: 'a' }), buildWork({ id: 'b' })];
  const step = (workId: string, sectionId: string): TrackStep => ({
    workId,
    sectionId,
    linearOrder: 1,
    tier: '1x',
    label: '',
    objective: '',
  });

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideContent(docA, docB)] });
    TestBed.inject(ViewportStore).width.set(1280);
    TestBed.inject(PreferencesStore).set('readingMode', 'book_spread');
  });

  it('de outra obra, abre direto na seção, sem virar a partir da página da obra anterior', () => {
    const session = TestBed.inject(ReaderSession);
    const book = TestBed.inject(BookStore);
    session.openWork(docA.id);
    book.goTo(12);
    book.settle(book.turn()!.id, true);

    const target = docB.sections[3];
    session.openTrackStep('t', step(docB.id, target.id));

    expect(book.turn()).toBeNull();
    const shown = [book.displayed().left, book.displayed().right].flatMap(
      (page) => page?.items.map((i) => i.block.id) ?? [],
    );
    expect(shown).toContain(target.blocks[0].id);
    expect(TestBed.inject(NavigationStore).sectionId()).toBe(target.id);
    expect(TestBed.inject(ReadingProgressStore).get(docB.id)).toBeDefined();
  });

  it('na mesma obra, vira a página até a seção', () => {
    const session = TestBed.inject(ReaderSession);
    session.openWork(docA.id);
    session.openTrackStep('t', step(docA.id, docA.sections[3].id));
    expect(TestBed.inject(BookStore).turn()).toMatchObject({ from: 0 });
  });
});
