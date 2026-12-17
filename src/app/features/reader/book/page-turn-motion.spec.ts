import { cornerAtRest, cornerLanded, foldProgress } from './page-fold';
import {
  TurnContext,
  autoTurn,
  dragCorner,
  liftProfile,
  settleDurationMs,
  settleTurn,
} from './page-turn-motion';

const dims = { pageWidth: 400, inset: 5, height: 600 };
const ctx = (direction: 'next' | 'prev', twoPage = true): TurnContext => ({
  dims,
  corner: 'bottom',
  direction,
  twoPage,
});

describe('page-turn motion', () => {
  it('auto turn carries the corner from rest to landed (and back for prev)', () => {
    const next = autoTurn(ctx('next'));
    expect(next.path(0)).toEqual(cornerAtRest(dims, 'bottom'));
    expect(next.path(1).x).toBeCloseTo(cornerLanded(dims, 'bottom').x, 9);
    expect(next.path(1).y).toBeCloseTo(dims.height, 9);
    const prev = autoTurn(ctx('prev'));
    expect(prev.path(0).x).toBeCloseTo(cornerLanded(dims, 'bottom').x, 9);
    expect(prev.path(1).x).toBeCloseTo(cornerAtRest(dims, 'bottom').x, 9);
    expect(next.completes && prev.completes).toBe(true);
  });

  it('lifts the corner early in the turn and never below the page', () => {
    expect(liftProfile(0)).toBe(0);
    expect(liftProfile(1)).toBeCloseTo(0, 9);
    const peak = Math.max(...Array.from({ length: 101 }, (_, i) => liftProfile(i / 100)));
    expect(peak).toBeGreaterThan(0.99);
    expect(peak).toBeLessThan(1.01);
    expect(liftProfile(0.3)).toBeGreaterThan(liftProfile(0.7));
    const path = autoTurn(ctx('next')).path;
    for (let i = 0; i <= 20; i++) expect(path(i / 20).y).toBeLessThanOrEqual(dims.height);
  });

  it('prev retraces the next arc in reverse', () => {
    const next = autoTurn(ctx('next')).path;
    const prev = autoTurn(ctx('prev')).path;
    for (const tau of [0.2, 0.5, 0.8]) expect(prev(tau).y).toBeCloseTo(next(1 - tau).y, 9);
  });

  it('a released drag continues from where the pointer left the corner', () => {
    const from = { x: 50, y: 580 };
    const done = settleTurn(ctx('next'), from, true);
    expect(done.path(0)).toEqual(from);
    expect(done.path(1)).toEqual(cornerLanded(dims, 'bottom'));
    const back = settleTurn(ctx('next'), from, false);
    expect(back.path(1)).toEqual(cornerAtRest(dims, 'bottom'));
    expect(back.completes).toBe(false);
  });

  it('settles faster when less distance remains', () => {
    expect(settleDurationMs(true, 0.9, 1)).toBeLessThan(settleDurationMs(true, 0.2, 1));
    expect(settleDurationMs(true, 0.99, 1)).toBeGreaterThanOrEqual(180);
    expect(autoTurn(ctx('next', false)).duration).toBeLessThan(autoTurn(ctx('next')).duration);
  });

  it('drag moves the corner by the pointer delta from where the turn starts', () => {
    expect(dragCorner(ctx('next'), -100, -20)).toEqual({ x: 305, y: 580 });
    expect(foldProgress(dragCorner(ctx('prev'), 0, 0), dims)).toBe(1);
  });
});
