import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';

import { ReadingProgressRecord, Work } from '../core/models';
import { continueReadingEntries, lastReadWorkId, startOfWork } from '../core/reader/progress';
import {
  STORAGE_KEYS,
  readJson,
  sanitizeProgressMap,
  writeJson,
} from '../core/storage/local-store';
import { PageLifecycle } from '../platform/page-lifecycle';
import { KEY_VALUE_STORAGE } from '../platform/storage';
import { LibraryStore } from './library-store';
import { NavigationStore } from './navigation-store';

/** O progresso muda a cada frame de rolagem: grava após este intervalo sem novas mudanças. */
const PERSIST_DEBOUNCE_MS = 400;

/** Mede a posição atual de leitura (registrada pelo leitor montado). */
export type ProgressProbe = () => void;

/**
 * Ponto exato de leitura por obra.
 * Persistência com debounce, forçada quando a aba some (pagehide/visibilitychange):
 * antes de gravar, pede aos leitores montados uma última medição (checkpoint).
 */
@Injectable({ providedIn: 'root' })
export class ReadingProgressStore {
  private readonly library = inject(LibraryStore);
  private readonly nav = inject(NavigationStore);
  private readonly storage = inject(KEY_VALUE_STORAGE);

  private readonly recordsState = signal<Record<string, ReadingProgressRecord>>(
    readJson(this.storage, STORAGE_KEYS.progress, sanitizeProgressMap),
  );
  readonly records = this.recordsState.asReadonly();
  readonly continueReading = computed(() =>
    continueReadingEntries(this.records(), this.library.works()),
  );
  readonly lastReadWorkId = computed(() => lastReadWorkId(this.records()));
  /**
   * Obra que o botão "Leitor" e o "Continuar" abrem: a aberta nesta visita, senão a última
   * lida; sem histórico, a primeira da estante.
   */
  readonly resumeWork = computed(() => {
    const id = this.nav.workId() ?? this.lastReadWorkId();
    return (id ? this.library.findWork(id) : undefined) ?? this.library.works()[0];
  });
  readonly currentPercent = computed(() => {
    const workId = this.nav.workId();
    return workId ? this.percentOf(workId) : 0;
  });

  private readonly probes = new Set<ProgressProbe>();
  private persistTimeout: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    effect(() => {
      this.records();
      clearTimeout(this.persistTimeout);
      this.persistTimeout = setTimeout(() => this.flush(), PERSIST_DEBOUNCE_MS);
    });

    const stopWatching = inject(PageLifecycle).onHide(() => {
      this.checkpoint();
      this.flush();
    });
    inject(DestroyRef).onDestroy(() => {
      this.flush();
      stopWatching();
    });
  }

  get(workId: string): ReadingProgressRecord | undefined {
    return this.records()[workId];
  }

  percentOf(workId: string): number {
    return Math.round(this.records()[workId]?.percent ?? 0);
  }

  save(record: ReadingProgressRecord): void {
    this.recordsState.update((m) => ({ ...m, [record.workId]: record }));
  }

  /** Todo o progresso de uma vez (backup importado), gravado na hora. */
  replaceAll(records: Readonly<Record<string, ReadingProgressRecord>>): void {
    this.recordsState.set({ ...records });
    this.flush();
  }

  restart(work: Work): void {
    this.save(startOfWork(work, Date.now()));
  }

  /** Registra quem sabe medir a posição atual; devolve a função de cancelamento. */
  registerProbe(probe: ProgressProbe): () => void {
    this.probes.add(probe);
    return () => this.probes.delete(probe);
  }

  /** Pede uma medição final antes de trocar de tela, obra ou modo. */
  checkpoint(): void {
    for (const probe of this.probes) probe();
  }

  flush(): void {
    clearTimeout(this.persistTimeout);
    this.persistTimeout = undefined;
    writeJson(this.storage, STORAGE_KEYS.progress, this.records());
  }
}
