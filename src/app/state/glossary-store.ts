import { DestroyRef, Injectable, inject, signal } from '@angular/core';

import { GlossaryEntry } from '../core/models';
import { LibraryStore } from './library-store';

/** O verbete some sozinho depois deste tempo, sem contar o tempo com o ponteiro ou o foco nele. */
export const GLOSSARY_VISIBLE_MS = 10_000;

/** O que segura o verbete na tela: o ponteiro em cima ou o foco do teclado dentro dele. */
export type GlossaryHold = 'pointer' | 'focus';

/**
 * Verbete do glossário em destaque (único pop-up do app). Fecha pelo botão, pelo Esc ou sozinho
 * depois de GLOSSARY_VISIBLE_MS; enquanto alguém lê com o ponteiro ou o foco nele, a contagem
 * para e depois continua de onde parou.
 */
@Injectable({ providedIn: 'root' })
export class GlossaryStore {
  private readonly library = inject(LibraryStore);

  private readonly activeState = signal<GlossaryEntry | null>(null);
  readonly active = this.activeState.asReadonly();
  /** Muda a cada abertura, mesmo do mesmo termo: a contagem recomeça. */
  private readonly openingState = signal(0);
  readonly opening = this.openingState.asReadonly();
  private readonly heldState = signal(false);
  readonly held = this.heldState.asReadonly();

  private readonly holds = new Set<GlossaryHold>();
  private remainingMs = GLOSSARY_VISIBLE_MS;
  private startedAt = 0;
  private timeout: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timeout));
  }

  open(term: string): void {
    const entry = this.library.glossaryEntry(term);
    if (!entry) return;
    this.activeState.set(entry);
    this.openingState.update((n) => n + 1);
    this.holds.clear();
    this.heldState.set(false);
    this.remainingMs = GLOSSARY_VISIBLE_MS;
    this.countDown();
  }

  close(): void {
    clearTimeout(this.timeout);
    this.holds.clear();
    this.heldState.set(false);
    this.activeState.set(null);
  }

  hold(reason: GlossaryHold): void {
    if (!this.active() || this.holds.has(reason)) return;
    this.holds.add(reason);
    if (this.holds.size > 1) return;
    clearTimeout(this.timeout);
    this.remainingMs -= Date.now() - this.startedAt;
    this.heldState.set(true);
  }

  release(reason: GlossaryHold): void {
    if (!this.holds.delete(reason) || this.holds.size > 0) return;
    this.heldState.set(false);
    this.countDown();
  }

  private countDown(): void {
    clearTimeout(this.timeout);
    this.startedAt = Date.now();
    this.timeout = setTimeout(() => this.close(), Math.max(0, this.remainingMs));
  }
}
