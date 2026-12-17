import { TestBed } from '@angular/core/testing';

import { CATALOG } from '../core/data/catalog';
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

  it('restores the saved spread when opening in book mode', () => {
    const work = CATALOG[0];
    TestBed.inject(PreferencesStore).set('readingMode', 'book_spread');
    progress.save({ ...progress.get(work.id), ...savedAt(work.id, 1) });
    session.openWork(work.id);
    expect(TestBed.inject(BookStore).spread()).toBe(1);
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

function savedAt(workId: string, spreadIndex: number) {
  const work = CATALOG.find((w) => w.id === workId)!;
  return {
    workId,
    percent: 50,
    lastSectionId: work.sections[0].id,
    lastBlockId: work.sections[0].blocks[0].id,
    scrollY: 0,
    scrollRatio: 0.5,
    spreadIndex,
    updatedAt: 1,
  };
}
