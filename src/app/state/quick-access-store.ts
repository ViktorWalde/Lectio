import { Injectable, computed, effect, inject, signal } from '@angular/core';

import {
  MAX_PINS,
  MAX_RECENTS,
  PinResult,
  QuickEntry,
  QuickTarget,
  inCatalog,
  sameTarget,
  sanitizeQuickEntries,
  togglePin,
  visit,
} from '../core/quick-access/quick-access';
import { STORAGE_KEYS, readJson, writeJson } from '../core/storage/local-store';
import { KEY_VALUE_STORAGE } from '../platform/storage';
import { LibraryStore } from './library-store';

/**
 * Acesso rápido: lugares fixados (teclas 1 a 9) e seções visitadas há pouco, persistidos a cada
 * mudança. ReaderPlacement registra as visitas; as telas fixam e abrem.
 */
@Injectable({ providedIn: 'root' })
export class QuickAccessStore {
  private readonly library = inject(LibraryStore);
  private readonly storage = inject(KEY_VALUE_STORAGE);

  private readonly pinsState = signal<QuickEntry[]>(
    readJson(this.storage, STORAGE_KEYS.pins, (raw) => sanitizeQuickEntries(raw, MAX_PINS)),
  );
  private readonly recentsState = signal<QuickEntry[]>(
    readJson(this.storage, STORAGE_KEYS.recents, (raw) => sanitizeQuickEntries(raw, MAX_RECENTS)),
  );
  private readonly workIds = computed(() => new Set(this.library.works().map((w) => w.id)));

  /** Na ordem das teclas 1 a 9; só os de obras que ainda estão no acervo. */
  readonly pins = computed(() => inCatalog(this.pinsState(), this.workIds()));
  /** Da mais nova para a mais antiga. */
  readonly recents = computed(() => inCatalog(this.recentsState(), this.workIds()));
  readonly isEmpty = computed(() => this.pins().length === 0 && this.recents().length === 0);

  constructor() {
    effect(() => writeJson(this.storage, STORAGE_KEYS.pins, this.pinsState()));
    effect(() => writeJson(this.storage, STORAGE_KEYS.recents, this.recentsState()));
  }

  isPinned(target: QuickTarget): boolean {
    return this.pinsState().some((p) => sameTarget(p, target));
  }

  /** O fixado da tecla `n` (1 a 9). */
  pinAt(n: number): QuickEntry | undefined {
    return this.pins()[n - 1];
  }

  /** Tudo o que está gravado, inclusive lugares de obras fora do acervo atual (backup). */
  snapshot(): { pins: QuickEntry[]; recents: QuickEntry[] } {
    return { pins: this.pinsState(), recents: this.recentsState() };
  }

  replaceAll(pins: readonly QuickEntry[], recents: readonly QuickEntry[]): void {
    this.pinsState.set(sanitizeQuickEntries(pins, MAX_PINS));
    this.recentsState.set(sanitizeQuickEntries(recents, MAX_RECENTS));
  }

  togglePin(entry: Omit<QuickEntry, 'at'>): PinResult {
    const { pins, result } = togglePin(this.pinsState(), { ...entry, at: Date.now() });
    if (result !== 'full') this.pinsState.set(pins);
    return result;
  }

  visit(entry: Omit<QuickEntry, 'at'>): void {
    this.recentsState.update((list) => visit(list, { ...entry, at: Date.now() }));
  }
}
