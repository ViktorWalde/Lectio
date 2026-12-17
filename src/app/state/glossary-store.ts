import { Injectable, inject, signal } from '@angular/core';

import { GlossaryEntry } from '../core/models';
import { LibraryStore } from './library-store';

/** Verbete do glossário em destaque (único pop-up do app). */
@Injectable({ providedIn: 'root' })
export class GlossaryStore {
  private readonly library = inject(LibraryStore);

  readonly active = signal<GlossaryEntry | null>(null);

  open(term: string): void {
    const entry = this.library.glossaryEntry(term);
    if (entry) this.active.set(entry);
  }

  close(): void {
    this.active.set(null);
  }
}
