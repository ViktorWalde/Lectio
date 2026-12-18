import { Injectable, computed, inject, signal } from '@angular/core';

import { FormatFilter, ShelfLayout, WorkSummary } from '../core/models';
import { filterCatalog } from '../core/reader/search';
import { groupBySeries } from '../core/reader/shelf-groups';
import { LibraryStore } from './library-store';
import { DESKTOP_HUD_MIN_WIDTH, PHONE_MAX_WIDTH, ViewportStore } from '../platform/viewport-store';

/** Filtros e arranjo da estante (sobrevivem à troca de tela). */
@Injectable({ providedIn: 'root' })
export class ShelfStore {
  private readonly library = inject(LibraryStore);
  private readonly viewport = inject(ViewportStore);

  private readonly queryState = signal('');
  readonly query = this.queryState.asReadonly();
  private readonly topicState = signal<string | null>(null);
  readonly topic = this.topicState.asReadonly();
  private readonly formatState = signal<FormatFilter>('all');
  readonly format = this.formatState.asReadonly();
  private readonly layoutState = signal<ShelfLayout>('shelf');
  readonly layout = this.layoutState.asReadonly();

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

  /**
   * Obras por série (os volumes da linguagem C juntos, em ordem), cada grupo em prateleiras de
   * `columns` volumes.
   */
  readonly groups = computed(() => {
    const cols = this.columns();
    return groupBySeries(this.works()).map(({ series, works }) => {
      const rows: WorkSummary[][] = [];
      for (let i = 0; i < works.length; i += cols) rows.push(works.slice(i, i + cols));
      return { series, works, rows };
    });
  });

  setQuery(query: string): void {
    this.queryState.set(query);
  }

  setFormat(format: FormatFilter): void {
    this.formatState.set(format);
  }

  setLayout(layout: ShelfLayout): void {
    this.layoutState.set(layout);
  }

  /** null mostra todos os temas. */
  setTopic(topic: string | null): void {
    this.topicState.set(topic);
  }

  /** Escolhe o tema; escolher de novo o mesmo volta a mostrar todos. */
  toggleTopic(topic: string): void {
    this.topicState.update((current) => (current === topic ? null : topic));
  }
}
