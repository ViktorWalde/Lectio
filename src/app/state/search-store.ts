import { Injectable, computed, inject, signal } from '@angular/core';

import { SearchScope } from '../core/models';
import { searchInWork, searchWorks } from '../core/reader/search';
import { LibraryStore } from './library-store';
import { NavigationStore } from './navigation-store';

/** Busca da bolha (Ctrl+K): consulta, escopo e item selecionado pelo teclado. */
@Injectable({ providedIn: 'root' })
export class SearchStore {
  private readonly library = inject(LibraryStore);
  private readonly nav = inject(NavigationStore);

  readonly query = signal('');
  readonly scope = signal<SearchScope>('works');
  readonly selected = signal(0);

  readonly works = computed(() => searchWorks(this.library.works(), this.query()));
  readonly matches = computed(() => {
    const work = this.nav.currentWork();
    return work ? searchInWork(work, this.query()) : [];
  });
  readonly resultCount = computed(() =>
    this.scope() === 'works' ? this.works().length : this.matches().length,
  );

  setQuery(query: string): void {
    this.query.set(query);
    this.selected.set(0);
  }

  setScope(scope: SearchScope): void {
    this.scope.set(scope);
    this.selected.set(0);
  }

  resetSelection(): void {
    this.selected.set(0);
  }

  /** Move a seleção com rotação nas pontas; devolve o novo índice. */
  move(delta: 1 | -1): number {
    const len = this.resultCount();
    if (len === 0) return 0;
    const next = (this.selected() + delta + len) % len;
    this.selected.set(next);
    return next;
  }
}
