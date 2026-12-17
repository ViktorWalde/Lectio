import { Injectable, InjectionToken, inject } from '@angular/core';

import { ContentSource } from '../core/content/content-source';
import { DEMO_CONTENT } from '../core/data/demo-content';
import { GlossaryEntry, Work } from '../core/models';
import { countTopics } from '../core/reader/search';

/** Troque o provider deste token para servir a documentação oficial indexada. */
export const CONTENT_SOURCE = new InjectionToken<ContentSource>('CONTENT_SOURCE', {
  providedIn: 'root',
  factory: () => DEMO_CONTENT,
});

/** Acervo somente leitura: obras, trilhas e glossário vindos da origem de conteúdo. */
@Injectable({ providedIn: 'root' })
export class LibraryStore {
  private readonly source = inject(CONTENT_SOURCE);

  readonly works = this.source.works;
  readonly tracks = this.source.tracks;
  readonly topicCounts = countTopics(this.source.works);

  findWork(id: string): Work | undefined {
    return this.works.find((w) => w.id === id);
  }

  glossaryEntry(term: string): GlossaryEntry | undefined {
    return this.source.glossary[term];
  }
}
