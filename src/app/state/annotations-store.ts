import { Injectable, computed, effect, inject, signal } from '@angular/core';

import { AnnotationRecord, ContentBlock, HighlightTone } from '../core/models';
import {
  annotationsForWork,
  removeAnnotation,
  setAnnotationNote,
  upsertHighlight,
} from '../core/reader/annotations';
import {
  STORAGE_KEYS,
  readJson,
  sanitizeAnnotations,
  writeJson,
} from '../core/storage/local-store';
import { NavigationStore } from './navigation-store';

export type ToneFilter = 'all' | HighlightTone;

/** Grifos e notas do usuário, persistidos a cada mudança; consultas na obra aberta. */
@Injectable({ providedIn: 'root' })
export class AnnotationsStore {
  private readonly nav = inject(NavigationStore);

  readonly all = signal<AnnotationRecord[]>(
    readJson(STORAGE_KEYS.annotations, sanitizeAnnotations),
  );
  readonly toneFilter = signal<ToneFilter>('all');

  readonly byBlockId = computed(() => {
    const workId = this.nav.workId();
    return workId ? annotationsForWork(this.all(), workId) : new Map<string, AnnotationRecord>();
  });
  readonly currentWorkCount = computed(() => this.byBlockId().size);
  readonly totalCount = computed(() => this.all().length);
  readonly notebookItems = computed(() => {
    const tone = this.toneFilter();
    const list = Array.from(this.byBlockId().values());
    return tone === 'all' ? list : list.filter((a) => a.tone === tone);
  });

  constructor() {
    effect(() => writeJson(STORAGE_KEYS.annotations, this.all()));
  }

  get(blockId: string): AnnotationRecord | undefined {
    return this.byBlockId().get(blockId);
  }

  highlight(sectionId: string, block: ContentBlock, tone: HighlightTone): void {
    const workId = this.nav.workId();
    if (!workId) return;
    this.all.update((list) =>
      upsertHighlight(list, { workId, sectionId, block, tone, now: Date.now() }),
    );
  }

  setNote(blockId: string, note: string): void {
    const workId = this.nav.workId();
    if (!workId) return;
    this.all.update((list) => setAnnotationNote(list, { workId, blockId }, note, Date.now()));
  }

  remove(blockId: string): void {
    const workId = this.nav.workId();
    if (!workId) return;
    this.all.update((list) => removeAnnotation(list, { workId, blockId }));
  }
}
