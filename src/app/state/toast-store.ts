import { DestroyRef, Injectable, inject, signal } from '@angular/core';

const TOAST_VISIBLE_MS = 2400;

/** Mensagem curta de confirmação (uma por vez; a nova substitui a anterior). */
@Injectable({ providedIn: 'root' })
export class ToastStore {
  private readonly messageState = signal<string | null>(null);
  readonly message = this.messageState.asReadonly();
  private timeout: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timeout));
  }

  show(message: string): void {
    this.messageState.set(message);
    clearTimeout(this.timeout);
    this.timeout = setTimeout(() => this.messageState.set(null), TOAST_VISIBLE_MS);
  }
}
