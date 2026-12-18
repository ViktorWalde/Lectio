import { BookPage } from '../models';
import { planTurn, spreadPages } from './book-turn';

const pages: BookPage[] = Array.from({ length: 5 }, (_, i) => ({
  pageNumber: i + 1,
  sectionTitle: 's',
  items: [],
}));
const n = (p: BookPage | null) => p?.pageNumber ?? null;

describe('spreadPages', () => {
  it('pairs pages in two-page mode and leaves the last right page empty when odd', () => {
    expect([n(spreadPages(pages, 0, true).left), n(spreadPages(pages, 0, true).right)]).toEqual([
      1, 2,
    ]);
    expect(n(spreadPages(pages, 2, true).right)).toBeNull();
    expect(n(spreadPages(pages, 3, false).left)).toBe(4);
  });
});

describe('planTurn (duas páginas)', () => {
  it('next: the right page turns over, revealing the destination right page', () => {
    const plan = planTurn(pages, 0, 1, true);
    expect(plan.direction).toBe('next');
    expect([n(plan.under.left), n(plan.under.right)]).toEqual([1, 4]);
    expect([n(plan.leafFront), n(plan.leafBack)]).toEqual([2, 3]);
  });

  it('prev: the left page turns back, revealing the destination left page', () => {
    const plan = planTurn(pages, 1, 0, true);
    expect(plan.direction).toBe('prev');
    expect([n(plan.under.left), n(plan.under.right)]).toEqual([1, 4]);
    expect([n(plan.leafFront), n(plan.leafBack)]).toEqual([3, 2]);
  });
});

describe('planTurn (página única)', () => {
  it('next: the leaving page is the leaf; prev: the arriving page is the leaf', () => {
    const next = planTurn(pages, 1, 2, false);
    expect([n(next.under.left), n(next.leafFront), n(next.leafBack)]).toEqual([3, 2, null]);
    const prev = planTurn(pages, 2, 1, false);
    expect([n(prev.under.left), n(prev.leafFront), n(prev.leafBack)]).toEqual([3, 2, null]);
  });
});
