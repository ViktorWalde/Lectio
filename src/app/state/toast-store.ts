import { DestroyRef, Injectable, inject, signal } from '@angular/core';

const TOAST_VISIBLE_MS = 2400;

/** Mensagem curta de confirmação (uma por vez; a nova substitui a anterior). */
@Injectable({ providedIn: 'root' })
export class ToastStore {
  readonly message = signal<string | null>(null);
  private timeout: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timeout));
  }

  show(message: string): void {
    this.message.set(message);
    clearTimeout(this.timeout);
    this.timeout = setTimeout(() => this.message.set(null), TOAST_VISIBLE_MS);
  }
}
