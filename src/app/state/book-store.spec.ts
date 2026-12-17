import { TestBed } from '@angular/core/testing';

import { BookStore } from './book-store';
import { NavigationStore } from './navigation-store';
import { PreferencesStore } from './preferences-store';
import { ReadingProgressStore } from './reading-progress-store';
import { ViewportStore } from './viewport-store';

describe('BookStore', () => {
  let book: BookStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    // Celular: página única, então a obra rende várias aberturas.
    TestBed.inject(ViewportStore).width.set(400);
    book = TestBed.inject(BookStore);
    expect(book.totalSpreads()).toBeGreaterThan(2); // pré-condição dos cenários abaixo
  });

  it('starts a turn without committing the spread until it settles', () => {
    book.next();
    const turn = book.turn();
    expect(turn).toMatchObject({ from: 0, to: 1, interactive: false });
    expect(book.spread()).toBe(0);
    expect(book.target()).toBe(1);

    book.settle(turn!.id, true);
    expect(book.turn()).toBeNull();
    expect(book.spread()).toBe(1);
  });

  it('records reading progress for the committed spread', () => {
    book.next();
    book.settle(book.turn()!.id, true);
    const workId = TestBed.inject(NavigationStore).workId();
    expect(TestBed.inject(ReadingProgressStore).get(workId)?.spreadIndex).toBe(1);
  });

  it('a cancelled drag keeps the current spread', () => {
    const turn = book.beginDrag('next');
    book.settle(turn!.id, false);
    expect(book.spread()).toBe(0);
    expect(book.turn()).toBeNull();
  });

  it('rapid turns finish the one in flight and keep advancing', () => {
    book.next();
    book.next();
    expect(book.spread()).toBe(1); // a primeira concluiu na hora
    expect(book.turn()).toMatchObject({ from: 1, to: 2 });
  });

  it('ignores settle events from stale turns', () => {
    book.next();
    const first = book.turn()!.id;
    book.next();
    book.settle(first, true);
    expect(book.turn()).not.toBeNull();
  });

  it('turns instantly when motion is reduced and refuses drags', () => {
    TestBed.inject(PreferencesStore).set('reducedMotion', true);
    book.next();
    expect(book.turn()).toBeNull();
    expect(book.spread()).toBe(1);
    expect(book.beginDrag('next')).toBeNull();
  });

  it('cannot go before the first spread and clamps jumps', () => {
    expect(book.canPrev()).toBe(false);
    expect(book.beginDrag('prev')).toBeNull();
    book.show(999);
    expect(book.spread()).toBe(book.totalSpreads() - 1);
    expect(book.canNext()).toBe(false);
  });
});
