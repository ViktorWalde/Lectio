import { Injectable, computed, inject, signal } from '@angular/core';

import { FormatFilter, ShelfLayout, WorkSummary } from '../core/models';
import { filterCatalog } from '../core/reader/search';
import { LibraryStore } from './library-store';
import { DESKTOP_HUD_MIN_WIDTH, PHONE_MAX_WIDTH, ViewportStore } from './viewport-store';

/** Filtros e arranjo da estante (sobrevivem à troca de tela). */
@Injectable({ providedIn: 'root' })
export class ShelfStore {
  private readonly library = inject(LibraryStore);
  private readonly viewport = inject(ViewportStore);

  readonly query = signal('');
  readonly topic = signal<string | null>(null);
  readonly format = signal<FormatFilter>('all');
  readonly layout = signal<ShelfLayout>('shelf');

  readonly works = computed(() =>
    filterCatalog(this.library.works(), {
      query: this.query(),
      topic: this.topic(),
      format: this.format(),
    }),
  );

  readonly columns = computed(() => {
    const vw = this.viewport.width();
    if (vw <= PHONE_MAX_WIDTH) return 1;
    return vw < DESKTOP_HUD_MIN_WIDTH ? 2 : 3;
  });

  /** Obras agrupadas em prateleiras de `columns` volumes. */
  readonly rows = computed(() => {
    const cols = this.columns();
    const list = this.works();
    const rows: WorkSummary[][] = [];
    for (let i = 0; i < list.length; i += cols) rows.push(list.slice(i, i + cols));
    return rows;
  });
}
