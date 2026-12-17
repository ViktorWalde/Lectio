import { Injectable, InjectionToken, computed, inject, resource } from '@angular/core';

import { ContentSource } from '../core/content/content-source';
import { DEMO_CONTENT } from '../core/data/demo-content';
import { GlossaryEntry, Work, WorkSummary } from '../core/models';
import { countTopics } from '../core/reader/search';

/** Troque o provider deste token para servir a documentação oficial indexada. */
export const CONTENT_SOURCE = new InjectionToken<ContentSource>('CONTENT_SOURCE', {
  providedIn: 'root',
  factory: () => DEMO_CONTENT,
});

export type CatalogStatus = 'loading' | 'ready' | 'error';

/**
 * Acervo somente leitura: o manifesto (fichas das obras, trilhas e glossário) carregado na
 * partida. Enquanto ele não chega, as listas ficam vazias e `status` diz por quê.
 */
@Injectable({ providedIn: 'root' })
export class LibraryStore {
  private readonly source = inject(CONTENT_SOURCE);
  private readonly catalog = resource({ loader: () => this.source.loadCatalog() });
  private readonly value = computed(() =>
    this.catalog.hasValue() ? this.catalog.value() : undefined,
  );

  readonly status = computed<CatalogStatus>(() => {
    if (this.value()) return 'ready';
    return this.catalog.status() === 'error' ? 'error' : 'loading';
  });
  readonly works = computed<readonly WorkSummary[]>(() => this.value()?.works ?? []);
  readonly tracks = computed(() => this.value()?.tracks ?? []);
  readonly topicCounts = computed(() => countTopics(this.works()));

  findWork(id: string): WorkSummary | undefined {
    return this.works().find((w) => w.id === id);
  }

  glossaryEntry(term: string): GlossaryEntry | undefined {
    return this.value()?.glossary[term];
  }

  /** Texto completo da obra (a NavigationStore guarda a que está aberta). */
  loadWork(id: string): Promise<Work> {
    return this.source.loadWork(id);
  }

  reload(): void {
    this.catalog.reload();
  }
}
