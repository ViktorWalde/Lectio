import { PageDragTracker } from './page-drag';

describe('PageDragTracker', () => {
  it('ignores small or mostly vertical movement (scrolling stays native)', () => {
    const t = new PageDragTracker(500, 300, 400);
    expect(t.move(505, 300, 10)).toBeNull();
    expect(t.move(480, 360, 20)).toBeNull();
    expect(t.started).toBe(false);
  });

  it('dragging left turns forward, dragging right turns back', () => {
    expect(new PageDragTracker(500, 300, 400).move(470, 300, 10)?.startedDirection).toBe('next');
    expect(new PageDragTracker(500, 300, 400).move(530, 300, 10)?.startedDirection).toBe('prev');
  });

  it('completes past 40% and cancels below it when released slowly', () => {
    const far = new PageDragTracker(500, 300, 400);
    far.move(480, 300, 0);
    far.move(320, 300, 1000);
    expect(far.release(1200)).toEqual({ progress: 0.45, complete: true });

    const near = new PageDragTracker(500, 300, 400);
    near.move(480, 300, 0);
    near.move(420, 300, 1000);
    expect(near.release(1200).complete).toBe(false);
  });

  it('a fast fling decides regardless of distance', () => {
    const fling = new PageDragTracker(500, 300, 400);
    fling.move(488, 300, 0);
    fling.move(440, 300, 40); // 0.12 de progresso em 40ms = 3/s
    expect(fling.release(45).complete).toBe(true);

    const back = new PageDragTracker(500, 300, 400);
    back.move(470, 300, 0);
    back.move(300, 300, 500);
    back.move(360, 300, 540); // volta rápido no fim
    expect(back.release(545).complete).toBe(false);
  });
});
