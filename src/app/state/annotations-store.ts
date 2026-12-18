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
import { KEY_VALUE_STORAGE } from '../platform/storage';
import { NavigationStore } from './navigation-store';

export type ToneFilter = 'all' | HighlightTone;

/** De onde o caderno mostra grifos: da obra aberta, de todas, ou de uma obra escolhida. */
export type NotebookScope = 'current' | 'all' | `work:${string}`;

/** Grifos e notas do usuário, persistidos a cada mudança; consultas na obra aberta. */
@Injectable({ providedIn: 'root' })
export class AnnotationsStore {
  private readonly nav = inject(NavigationStore);
  private readonly storage = inject(KEY_VALUE_STORAGE);

  private readonly allState = signal<AnnotationRecord[]>(
    readJson(this.storage, STORAGE_KEYS.annotations, sanitizeAnnotations),
  );
  readonly all = this.allState.asReadonly();
  private readonly toneFilterState = signal<ToneFilter>('all');
  readonly toneFilter = this.toneFilterState.asReadonly();

  readonly byBlockId = computed(() => {
    const workId = this.nav.workId();
    return workId ? annotationsForWork(this.all(), workId) : new Map<string, AnnotationRecord>();
  });
  readonly currentWorkCount = computed(() => this.byBlockId().size);
  readonly totalCount = computed(() => this.all().length);
  private readonly scopeState = signal<NotebookScope>('current');
  /** Obras com algum grifo, para o filtro do caderno. */
  readonly annotatedWorkIds = computed(() => [...new Set(this.all().map((a) => a.workId))]);
  /** A obra escolhida perdeu o último grifo: o caderno passa a mostrar todas. */
  readonly scope = computed<NotebookScope>(() => {
    const scope = this.scopeState();
    const workId = scope.startsWith('work:') ? scope.slice('work:'.length) : null;
    return workId && !this.annotatedWorkIds().includes(workId) ? 'all' : scope;
  });
  readonly notebookItems = computed(() => {
    const tone = this.toneFilter();
    const list = this.scopedItems();
    return tone === 'all' ? list : list.filter((a) => a.tone === tone);
  });
  /** Da obra aberta, na ordem da lista; de várias obras, do grifo mais novo ao mais antigo. */
  private readonly scopedItems = computed(() => {
    const scope = this.scope();
    if (scope === 'current') return Array.from(this.byBlockId().values());
    const recent = [...this.all()].sort((a, b) => b.updatedAt - a.updatedAt);
    return scope === 'all' ? recent : recent.filter((a) => `work:${a.workId}` === scope);
  });

  constructor() {
    effect(() => writeJson(this.storage, STORAGE_KEYS.annotations, this.all()));
  }

  setToneFilter(tone: ToneFilter): void {
    this.toneFilterState.set(tone);
  }

  get(blockId: string): AnnotationRecord | undefined {
    return this.byBlockId().get(blockId);
  }

  highlight(sectionId: string, block: ContentBlock, tone: HighlightTone): void {
    const workId = this.nav.workId();
    if (!workId) return;
    this.allState.update((list) =>
      upsertHighlight(list, { workId, sectionId, block, tone, now: Date.now() }),
    );
  }

  /** Todos os grifos de uma vez (backup importado). */
  replaceAll(list: readonly AnnotationRecord[]): void {
    this.allState.set([...list]);
  }

  setScope(scope: NotebookScope): void {
    this.scopeState.set(scope);
  }

  /** `workId`: a obra do grifo; por padrão, a aberta. */
  setNote(blockId: string, note: string, workId = this.nav.workId()): void {
    if (!workId) return;
    this.allState.update((list) => setAnnotationNote(list, { workId, blockId }, note, Date.now()));
  }

  remove(blockId: string, workId = this.nav.workId()): void {
    if (!workId) return;
    this.allState.update((list) => removeAnnotation(list, { workId, blockId }));
  }
}
