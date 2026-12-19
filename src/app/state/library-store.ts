import { Injectable, InjectionToken, computed, inject, resource } from '@angular/core';

import { combineSources } from '../core/content/combined-source';
import { ContentSource } from '../core/content/content-source';
import { publishedSource } from '../core/content/published-source';
import { DEMO_CONTENT } from '../core/data/demo-content';
import { GlossaryEntry, Work, WorkSummary } from '../core/models';
import { countTopics } from '../core/reader/search';
import { PublishedFiles } from '../platform/published-files';

/**
 * Origem do acervo: as obras geradas pelo pipeline (public/content/) e, por enquanto, o
 * acervo de demonstração, que sai do site com o lançamento (docs/11 §10).
 */
export const CONTENT_SOURCE = new InjectionToken<ContentSource>('CONTENT_SOURCE', {
  providedIn: 'root',
  factory: () => {
    const files = inject(PublishedFiles);
    return combineSources([publishedSource((path) => files.json(path)), DEMO_CONTENT]);
  },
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

  /** Texto completo da obra, na edição pedida, se houver (a NavigationStore guarda a aberta). */
  loadWork(id: string, language?: string): Promise<Work> {
    return this.source.loadWork(id, language);
  }

  reload(): void {
    this.catalog.reload();
  }
}
