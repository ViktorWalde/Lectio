import { TestBed } from '@angular/core/testing';

import { buildWork, loadWork, provideContent } from '../testing/content-fixtures';
import { BookStore } from './book-store';
import { NavigationStore } from './navigation-store';
import { PreferencesStore } from './preferences-store';
import { ReadingProgressStore } from './reading-progress-store';
import { ViewportStore } from './viewport-store';

describe('BookStore', () => {
  let book: BookStore;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideContent([buildWork()])] });
    // Celular: página única, então a obra rende várias aberturas.
    TestBed.inject(ViewportStore).width.set(400);
    book = TestBed.inject(BookStore);
    await loadWork('obra');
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

  it('records the first block of the committed spread as the reading position', () => {
    book.next();
    book.settle(book.turn()!.id, true);
    const workId = TestBed.inject(NavigationStore).workId()!;
    const firstBlock = book.displayed().left?.items[0].block.id;
    expect(TestBed.inject(ReadingProgressStore).get(workId)?.lastBlockId).toBe(firstBlock);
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
    book.goTo(999);
    book.settle(book.turn()!.id, true);
    expect(book.spread()).toBe(book.totalSpreads() - 1);
    expect(book.canNext()).toBe(false);
  });
});

/**
 * A posição é o trecho, não o número da abertura. Obra do tamanho de uma documentação real:
 * com o acervo de demonstração (obras pequenas) estes defeitos não apareciam.
 */
describe('BookStore: o leitor não perde o trecho', () => {
  const work = buildWork({ id: 'doc' });
  let book: BookStore;
  let viewport: ViewportStore;

  const shown = () =>
    [book.displayed().left, book.displayed().right].flatMap(
      (page) => page?.items.map((i) => i.block.id) ?? [],
    );

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideContent([work])] });
    viewport = TestBed.inject(ViewportStore);
    viewport.width.set(1280);
    viewport.height.set(900);
    book = TestBed.inject(BookStore);
    await loadWork(work.id);
    book.goTo(10);
    book.settle(book.turn()!.id, true);
  });

  it('ao mudar o tamanho da fonte', () => {
    const reading = shown()[0];
    TestBed.inject(PreferencesStore).set('fontSizePx', 22);
    expect(shown()).toContain(reading);
    TestBed.inject(PreferencesStore).set('fontSizePx', 18);
    expect(shown()[0]).toBe(reading); // e volta exatamente à mesma abertura
  });

  it('ao girar o aparelho (duas páginas → uma)', () => {
    const reading = shown()[0];
    viewport.width.set(800);
    expect(shown()).toContain(reading);
  });

  it('ao reabrir a obra numa tela de outra largura', () => {
    const saved = TestBed.inject(ReadingProgressStore).get(work.id)!;
    viewport.width.set(400);
    book.show(saved.lastBlockId); // o que ReaderPlacement faz ao restaurar
    expect(shown()).toContain(saved.lastBlockId);
  });

  it('a virada confirma o trecho que o leitor viu chegar, mesmo se a tela mudar no meio', () => {
    book.next();
    const arriving = book.turn()!.toBlockId;
    viewport.width.set(800);
    book.settle(book.turn()!.id, true);
    expect(shown()).toContain(arriving);
  });
});
