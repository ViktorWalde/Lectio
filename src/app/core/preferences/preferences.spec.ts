import {
  BALANCED_TYPOGRAPHY,
  DEFAULT_PREFS,
  PREF_LIMITS,
  sanitizePreferences,
  typographyScore,
} from './preferences';

describe('sanitizePreferences', () => {
  it('returns defaults for missing or non-object input', () => {
    for (const raw of [undefined, null, 42, 'x', []]) {
      expect(sanitizePreferences(raw)).toEqual(DEFAULT_PREFS);
    }
  });

  it('keeps valid values untouched', () => {
    const valid = {
      ...DEFAULT_PREFS,
      palette: 'night_sepia',
      readingMode: 'book_spread',
      fontFamily: 'mono_tech',
      fontSizePx: 20,
      lineHeight: 1.8,
      measureCh: 70,
      reducedMotion: true,
    };
    expect(sanitizePreferences(valid)).toEqual(valid);
  });

  it('replaces unknown enum values with defaults', () => {
    const out = sanitizePreferences({
      palette: 'neon',
      readingMode: 'scroll',
      fontFamily: 'comic',
    });
    expect(out.palette).toBe(DEFAULT_PREFS.palette);
    expect(out.readingMode).toBe(DEFAULT_PREFS.readingMode);
    expect(out.fontFamily).toBe(DEFAULT_PREFS.fontFamily);
  });

  it('clamps numbers to PREF_LIMITS and rejects non-finite values', () => {
    const out = sanitizePreferences({ fontSizePx: 99, lineHeight: 0.2, measureCh: 'NaN' });
    expect(out.fontSizePx).toBe(PREF_LIMITS.fontSizePx.max);
    expect(out.lineHeight).toBe(PREF_LIMITS.lineHeight.min);
    expect(out.measureCh).toBe(DEFAULT_PREFS.measureCh);
  });

  it('never yields a zero-minute break timer (would fire the pause in a loop)', () => {
    expect(sanitizePreferences({ breakTimerMin: 0 }).breakTimerMin).toBe(1);
  });

  it('ignores non-boolean flags', () => {
    expect(sanitizePreferences({ reducedMotion: 'yes' }).reducedMotion).toBe(false);
  });
});

describe('typographyScore', () => {
  it('scores the balanced preset at 100', () => {
    expect(typographyScore(BALANCED_TYPOGRAPHY)).toBe(100);
  });

  it('discounts each variable outside its comfort band', () => {
    expect(typographyScore({ ...BALANCED_TYPOGRAPHY, fontSizePx: 14 })).toBe(88);
    expect(typographyScore({ ...BALANCED_TYPOGRAPHY, lineHeight: 2.1 })).toBe(86);
    expect(typographyScore({ ...BALANCED_TYPOGRAPHY, measureCh: 82 })).toBe(86);
  });

  it('never drops below 60', () => {
    expect(typographyScore({ fontSizePx: 14, lineHeight: 1.35, measureCh: 52 })).toBe(60);
  });
});

describe('PREF_LIMITS', () => {
  it('contains the balanced preset and the defaults', () => {
    for (const key of ['fontSizePx', 'lineHeight', 'measureCh'] as const) {
      const { min, max } = PREF_LIMITS[key];
      expect(BALANCED_TYPOGRAPHY[key]).toBeGreaterThanOrEqual(min);
      expect(BALANCED_TYPOGRAPHY[key]).toBeLessThanOrEqual(max);
    }
  });
});
