import { Injectable, computed, effect, inject, signal } from '@angular/core';

import { VisualPreferences } from '../core/models';
import {
  BALANCED_TYPOGRAPHY,
  FONT_STACKS,
  sanitizePreferences,
  typographyScore,
} from '../core/preferences/preferences';
import { STORAGE_KEYS, readJson, writeJson } from '../core/storage/local-store';
import { ViewportStore } from './viewport-store';

/** Preferências visuais do leitor, validadas e persistidas a cada mudança. */
@Injectable({ providedIn: 'root' })
export class PreferencesStore {
  private readonly viewport = inject(ViewportStore);

  readonly prefs = signal<VisualPreferences>(readJson(STORAGE_KEYS.prefs, sanitizePreferences));

  readonly readingMode = computed(() => this.prefs().readingMode);
  readonly fontStack = computed(() => FONT_STACKS[this.prefs().fontFamily]);
  readonly typographyScore = computed(() => typographyScore(this.prefs()));
  /** Ajuste do app OU preferência do sistema operacional (prefers-reduced-motion). */
  readonly motionReduced = computed(
    () => this.prefs().reducedMotion || this.viewport.prefersReducedMotion(),
  );

  constructor() {
    effect(() => writeJson(STORAGE_KEYS.prefs, this.prefs()));
  }

  set<K extends keyof VisualPreferences>(key: K, value: VisualPreferences[K]): void {
    this.prefs.update((prev) => sanitizePreferences({ ...prev, [key]: value }));
  }

  toggle(key: BooleanPreference): void {
    this.set(key, !this.prefs()[key]);
  }

  balanceTypography(): void {
    this.prefs.update((p) => ({ ...p, ...BALANCED_TYPOGRAPHY }));
  }
}

export type BooleanPreference = {
  [K in keyof VisualPreferences]: VisualPreferences[K] extends boolean ? K : never;
}[keyof VisualPreferences];
