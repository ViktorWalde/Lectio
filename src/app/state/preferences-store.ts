import { Injectable, computed, effect, inject, signal } from '@angular/core';

import { VisualPreferences } from '../core/models';
import {
  BALANCED_TYPOGRAPHY,
  FONT_STACKS,
  sanitizePreferences,
  typographyScore,
} from '../core/preferences/preferences';
import { STORAGE_KEYS, readJson, writeJson } from '../core/storage/local-store';
import { KEY_VALUE_STORAGE } from '../platform/storage';
import { ViewportStore } from '../platform/viewport-store';

/** Preferências visuais do leitor, validadas e persistidas a cada mudança. */
@Injectable({ providedIn: 'root' })
export class PreferencesStore {
  private readonly viewport = inject(ViewportStore);
  private readonly storage = inject(KEY_VALUE_STORAGE);

  private readonly prefsState = signal<VisualPreferences>(
    readJson(this.storage, STORAGE_KEYS.prefs, sanitizePreferences),
  );
  readonly prefs = this.prefsState.asReadonly();

  readonly readingMode = computed(() => this.prefs().readingMode);
  readonly fontStack = computed(() => FONT_STACKS[this.prefs().fontFamily]);
  readonly typographyScore = computed(() => typographyScore(this.prefs()));
  /** Ajuste do app OU preferência do sistema operacional (prefers-reduced-motion). */
  readonly motionReduced = computed(
    () => this.prefs().reducedMotion || this.viewport.prefersReducedMotion(),
  );

  constructor() {
    effect(() => writeJson(this.storage, STORAGE_KEYS.prefs, this.prefs()));
  }

  set<K extends keyof VisualPreferences>(key: K, value: VisualPreferences[K]): void {
    this.prefsState.update((prev) => sanitizePreferences({ ...prev, [key]: value }));
  }

  /** Todas de uma vez (backup importado). */
  replaceAll(prefs: VisualPreferences): void {
    this.prefsState.set(sanitizePreferences(prefs));
  }

  toggle(key: BooleanPreference): void {
    this.set(key, !this.prefs()[key]);
  }

  balanceTypography(): void {
    this.prefsState.update((p) => ({ ...p, ...BALANCED_TYPOGRAPHY }));
  }
}

export type BooleanPreference = {
  [K in keyof VisualPreferences]: VisualPreferences[K] extends boolean ? K : never;
}[keyof VisualPreferences];
