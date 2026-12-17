import {
  FontFamilyId,
  NumericRange,
  PaletteId,
  ReadingMode,
  VisualPreferences,
} from '../models';

/**
 * Fonte única de verdade para os limites tipográficos.
 * Os sliders do Centro de Ergonomia, a sanitização do localStorage e os
 * CHECKs de `user_visual_preferences` (database/01-schema.sql) seguem estes valores.
 */
export const PREF_LIMITS = {
  fontSizePx: { min: 14, max: 26, step: 1 },
  lineHeight: { min: 1.35, max: 2.1, step: 0.05 },
  measureCh: { min: 52, max: 82, step: 2 },
  breakTimerMin: { min: 1, max: 60, step: 1 },
} as const satisfies Record<string, NumericRange>;

/** Faixas de conforto usadas pelo Índice de Ergonomia Tipográfica. */
export const COMFORT_BANDS = {
  fontSizePx: { min: 16, max: 21 },
  lineHeight: { min: 1.55, max: 1.85 },
  measureCh: { min: 58, max: 74 },
} as const;

/** Valores restaurados por "Auto-Equilibrar". */
export const BALANCED_TYPOGRAPHY = { fontSizePx: 18, lineHeight: 1.7, measureCh: 66 } as const;

export const DEFAULT_PREFS: Readonly<VisualPreferences> = {
  palette: 'amber_paper',
  readingMode: 'documentation',
  fontFamily: 'serif_ergonomic',
  ...BALANCED_TYPOGRAPHY,
  atmosphereEnabled: true,
  focusRulerEnabled: false,
  reducedMotion: false,
  gridInspectorEnabled: false,
  breakTimerMin: 20,
};

export const FONT_STACKS: Readonly<Record<FontFamilyId, string>> = {
  serif_ergonomic: `'Newsreader', Georgia, serif`,
  sans_clean: `'Plus Jakarta Sans', system-ui, sans-serif`,
  mono_tech: `'JetBrains Mono', monospace`,
};

const PALETTE_IDS: readonly PaletteId[] = ['amber_paper', 'papyrus', 'deep_amber', 'night_sepia'];
const READING_MODES: readonly ReadingMode[] = ['documentation', 'book_spread'];
const FONT_FAMILIES = Object.keys(FONT_STACKS) as FontFamilyId[];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clampToRange(value: unknown, range: NumericRange, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? clamp(n, range.min, range.max) : fallback;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/**
 * Converte qualquer valor vindo do storage (ou da API) em preferências válidas:
 * enums desconhecidos voltam ao padrão e números são limitados a PREF_LIMITS.
 */
export function sanitizePreferences(raw: unknown): VisualPreferences {
  const p = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_PREFS;
  return {
    palette: oneOf(p['palette'], PALETTE_IDS, d.palette),
    readingMode: oneOf(p['readingMode'], READING_MODES, d.readingMode),
    fontFamily: oneOf(p['fontFamily'], FONT_FAMILIES, d.fontFamily),
    fontSizePx: clampToRange(p['fontSizePx'], PREF_LIMITS.fontSizePx, d.fontSizePx),
    lineHeight: clampToRange(p['lineHeight'], PREF_LIMITS.lineHeight, d.lineHeight),
    measureCh: clampToRange(p['measureCh'], PREF_LIMITS.measureCh, d.measureCh),
    atmosphereEnabled: bool(p['atmosphereEnabled'], d.atmosphereEnabled),
    focusRulerEnabled: bool(p['focusRulerEnabled'], d.focusRulerEnabled),
    reducedMotion: bool(p['reducedMotion'], d.reducedMotion),
    gridInspectorEnabled: bool(p['gridInspectorEnabled'], d.gridInspectorEnabled),
    breakTimerMin: Math.round(
      clampToRange(p['breakTimerMin'], PREF_LIMITS.breakTimerMin, d.breakTimerMin)
    ),
  };
}

/**
 * Índice de Ergonomia Tipográfica (60–100).
 * Cada variável fora da faixa de conforto desconta pontos; o piso é 60.
 */
export function typographyScore(
  p: Pick<VisualPreferences, 'fontSizePx' | 'lineHeight' | 'measureCh'>
): number {
  const outside = (v: number, band: { min: number; max: number }) => v < band.min || v > band.max;
  let score = 100;
  if (outside(p.fontSizePx, COMFORT_BANDS.fontSizePx)) score -= 12;
  if (outside(p.lineHeight, COMFORT_BANDS.lineHeight)) score -= 14;
  if (outside(p.measureCh, COMFORT_BANDS.measureCh)) score -= 14;
  return Math.max(60, score);
}
