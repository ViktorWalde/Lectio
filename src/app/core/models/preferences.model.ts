/** Preferências ergonômicas. Espelha `user_visual_preferences` no banco. */

export type PaletteId = 'amber_paper' | 'papyrus' | 'deep_amber' | 'night_sepia';
export type ReadingMode = 'documentation' | 'book_spread';
export type FontFamilyId = 'serif_ergonomic' | 'sans_clean' | 'mono_tech';

export interface VisualPreferences {
  palette: PaletteId;
  readingMode: ReadingMode;
  fontFamily: FontFamilyId;
  fontSizePx: number;
  lineHeight: number;
  measureCh: number;
  atmosphereEnabled: boolean;
  focusRulerEnabled: boolean;
  reducedMotion: boolean;
  gridInspectorEnabled: boolean;
  breakTimerMin: number;
}

export interface PaletteMeta {
  id: PaletteId;
  name: string;
  desc: string;
  bg: string;
  surface: string;
  text: string;
  accent: string;
}

/** Faixa fechada [min, max] com passo do controle deslizante. */
export interface NumericRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}
