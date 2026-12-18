import { Injectable, computed, effect, inject, signal } from '@angular/core';

import { LearningTrack, TrackMode } from '../core/models';
import {
  STORAGE_KEYS,
  readJson,
  sanitizeCompletedSteps,
  writeJson,
} from '../core/storage/local-store';
import {
  CompletedSteps,
  completionPercent,
  isStepDone,
  toggleStep,
  trackContext,
} from '../core/tracks/track-progress';
import { KEY_VALUE_STORAGE } from '../platform/storage';
import { LibraryStore } from './library-store';
import { NavigationStore } from './navigation-store';

/** Trilhas guiadas: modo de exibição, trilha ativa e etapas concluídas (persistidas). */
@Injectable({ providedIn: 'root' })
export class TracksStore {
  private readonly nav = inject(NavigationStore);
  private readonly storage = inject(KEY_VALUE_STORAGE);

  readonly tracks = inject(LibraryStore).tracks;
  private readonly modeState = signal<TrackMode>('linear');
  readonly mode = this.modeState.asReadonly();
  private readonly activeTrackIdState = signal<string | null>(null);
  readonly activeTrackId = this.activeTrackIdState.asReadonly();
  private readonly completedState = signal<CompletedSteps>(
    readJson(this.storage, STORAGE_KEYS.completedSteps, sanitizeCompletedSteps),
  );
  readonly completed = this.completedState.asReadonly();

  /** Etapa da trilha ativa que corresponde ao trecho aberto no leitor. */
  readonly activeContext = computed(() =>
    trackContext(this.tracks(), this.activeTrackId(), this.nav.workId(), this.nav.sectionId()),
  );

  constructor() {
    effect(() => writeJson(this.storage, STORAGE_KEYS.completedSteps, this.completed()));
  }

  setMode(mode: TrackMode): void {
    this.modeState.set(mode);
  }

  /** Trilha que o leitor está seguindo (null: leitura livre). */
  activate(trackId: string | null): void {
    this.activeTrackIdState.set(trackId);
  }

  isDone(trackId: string, order: number): boolean {
    return isStepDone(this.completed(), trackId, order);
  }

  toggleDone(trackId: string, order: number): void {
    this.completedState.update((done) => toggleStep(done, trackId, order));
  }

  /** Etapas concluídas de uma vez (backup importado). */
  replaceCompleted(steps: Readonly<CompletedSteps>): void {
    this.completedState.set({ ...steps });
  }

  completion(track: LearningTrack): number {
    return completionPercent(track, this.completed());
  }
}
