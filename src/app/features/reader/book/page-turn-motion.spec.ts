import {
  autoTurn,
  leafAngle,
  sampleKeyframes,
  settleDurationMs,
  settleTurn,
  turnFrame,
} from './page-turn-motion';

const NEXT2 = { direction: 'next', twoPage: true } as const;
const PREV2 = { direction: 'prev', twoPage: true } as const;
const NEXT1 = { direction: 'next', twoPage: false } as const;
const PREV1 = { direction: 'prev', twoPage: false } as const;

describe('page-turn motion', () => {
  it('rotates around the spine in the turning direction', () => {
    expect([leafAngle(0, NEXT2), leafAngle(1, NEXT2)]).toEqual([-0, -180]);
    expect([leafAngle(0, PREV2), leafAngle(1, PREV2)]).toEqual([0, 180]);
    expect([leafAngle(0, PREV1), leafAngle(1, PREV1)]).toEqual([-180, -0]);
  });

  it('starts and ends flat: visible face unshaded and no cast shadow (seamless)', () => {
    for (const g of [NEXT2, PREV2]) {
      const start = turnFrame(0, g);
      const end = turnFrame(1, g);
      for (const f of [start, end]) {
        expect(f.fade.opacity).toBe(1);
        expect(f.revealShade.opacity).toBeCloseTo(0, 6);
        expect(f.landShade.opacity).toBeCloseTo(0, 6);
      }
      expect(start.frontShade.opacity).toBeCloseTo(0, 6);
      expect(start.frontGloss.opacity).toBeCloseTo(0, 6);
      expect(end.backShade.opacity).toBeCloseTo(0, 6);
      expect(end.backGloss.opacity).toBeCloseTo(0, 6);
    }
  });

  it('fades the single-page leaf as it leaves (next) or arrives (prev)', () => {
    expect(turnFrame(1, NEXT1).fade.opacity).toBe(0);
    expect(turnFrame(0, PREV1).fade.opacity).toBe(0);
    expect(turnFrame(1, PREV1).fade.opacity).toBe(1);
  });

  it('never animates opacity on the 3D leaf (it would flatten preserve-3d)', () => {
    for (const g of [NEXT2, PREV2, NEXT1, PREV1]) {
      for (const p of [0, 0.25, 0.5, 0.75, 1])
        expect(turnFrame(p, g).leaf).not.toHaveProperty('opacity');
    }
  });

  it('samples keyframes from the exact release point', () => {
    const frames = sampleKeyframes(0.3, 1, NEXT2);
    expect(frames.leaf[0].transform).toBe(turnFrame(0.3, NEXT2).leaf.transform);
    expect(frames.leaf.at(-1)?.offset).toBe(1);
  });

  it('settles faster when less distance remains', () => {
    expect(settleDurationMs(true, 0.9, 1)).toBeLessThan(settleDurationMs(true, 0.2, 1));
    expect(settleDurationMs(true, 0.99, 1)).toBeGreaterThanOrEqual(180);
  });

  it('a released drag continues from where the pointer left the leaf', () => {
    expect(settleTurn(true, 0.55, true)).toMatchObject({ from: 0.55, to: 1, completes: true });
    expect(settleTurn(true, 0.3, false)).toMatchObject({ from: 0.3, to: 0, completes: false });
    expect(autoTurn(false).duration).toBeLessThan(autoTurn(true).duration);
  });
});
