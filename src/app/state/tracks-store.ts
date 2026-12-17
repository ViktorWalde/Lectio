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
import { LibraryStore } from './library-store';
import { NavigationStore } from './navigation-store';

/** Trilhas guiadas: modo de exibição, trilha ativa e etapas concluídas (persistidas). */
@Injectable({ providedIn: 'root' })
export class TracksStore {
  private readonly nav = inject(NavigationStore);

  readonly tracks = inject(LibraryStore).tracks;
  readonly mode = signal<TrackMode>('linear');
  readonly activeTrackId = signal<string | null>(null);
  readonly completed = signal<CompletedSteps>(
    readJson(STORAGE_KEYS.completedSteps, sanitizeCompletedSteps),
  );

  /** Etapa da trilha ativa que corresponde ao trecho aberto no leitor. */
  readonly activeContext = computed(() =>
    trackContext(this.tracks(), this.activeTrackId(), this.nav.workId(), this.nav.sectionId()),
  );

  constructor() {
    effect(() => writeJson(STORAGE_KEYS.completedSteps, this.completed()));
  }

  isDone(trackId: string, order: number): boolean {
    return isStepDone(this.completed(), trackId, order);
  }

  toggleDone(trackId: string, order: number): void {
    this.completed.update((done) => toggleStep(done, trackId, order));
  }

  completion(track: LearningTrack): number {
    return completionPercent(track, this.completed());
  }
}
