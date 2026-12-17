import { TestBed } from '@angular/core/testing';

import { PageMeasure } from '../core/reader/page-measure';
import { bookItems } from '../core/reader/pagination';
import { buildWork, loadWork, provideContent } from '../testing/content-fixtures';
import { BookPagination } from './book-pagination';
import { BookStore } from './book-store';
import { PreferencesStore } from './preferences-store';
import { ViewportStore } from './viewport-store';

const work = buildWork({ paragraphs: 'short' });
const other = buildWork({ id: 'outra' });

/** Medida com a mesma altura para todos os blocos da obra. */
function uniform(height: number, capacity: number, of = work): PageMeasure {
  const heights = new Map(bookItems(of).map((i) => [i.block.id, height]));
  return { workId: of.id, capacity, heights };
}

describe('BookPagination', () => {
  let pagination: BookPagination;
  let prefs: PreferencesStore;
  let viewport: ViewportStore;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideContent([work, other])] });
    pagination = TestBed.inject(BookPagination);
    prefs = TestBed.inject(PreferencesStore);
    viewport = TestBed.inject(ViewportStore);
    viewport.width.set(1440);
    viewport.height.set(900);
    await loadWork('obra');
  });

  const pageCount = (fontSizePx: number) => {
    prefs.set('fontSizePx', fontSizePx);
    return pagination.pages().length;
  };

  it('estimates with the font drawn on the page, not the preferred one (A-13)', () => {
    // Desktop: a página desenha no máximo 19 px; preferir 26 px não pode encolher as páginas.
    expect(pageCount(26)).toBe(pageCount(19));
    expect(pageCount(14)).toBeLessThan(pageCount(19));
    // Celular: no máximo 17 px.
    viewport.width.set(400);
    expect(pageCount(18)).toBe(pageCount(17));
    expect(pageCount(26)).toBe(pageCount(17));
  });

  it('paginates by the real measure once the mold reports it', () => {
    pagination.measured(uniform(100, 450));
    const pages = pagination.pages();
    expect(pages.every((p) => p.items.length === 4)).toBe(true); // 4 × 100 cabem em 450; 5 não
    expect(pages.length).toBe(bookItems(work).length / 4);
  });

  it('ignores a measure of another work and falls back to the estimate', async () => {
    const estimate = pagination.pages().length;
    pagination.measured(uniform(100, 450, other));
    expect(pagination.pages().length).toBe(estimate);

    pagination.measured(uniform(100, 450));
    await loadWork('outra'); // a medida que ficou é da obra anterior: volta a estimativa
    expect(pagination.pages().flatMap((p) => p.items)[0].block.id).toBe('outra-s0-b0');
    expect(pagination.pages().every((p) => p.items.length === 4)).toBe(false);
  });

  it('a new measure repaginates without moving the reader off the passage', () => {
    const book = TestBed.inject(BookStore);
    const passage = 'obra-s5-b7';
    book.show(passage);
    pagination.measured(uniform(100, 250));
    const visible = () => {
      const { left, right } = book.displayed();
      return [...(left?.items ?? []), ...(right?.items ?? [])].map((i) => i.block.id);
    };
    expect(visible()).toContain(passage);
    pagination.measured(uniform(40, 900));
    expect(visible()).toContain(passage);
  });
});
