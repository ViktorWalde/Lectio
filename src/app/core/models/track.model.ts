import { HighlightTone } from './reading.model';

/** Trilhas guiadas. Espelha `learning_tracks` / `track_steps` no banco. */

export type TrackMode = 'linear' | 'exponential';
export type TrackTier = '1x' | '2x' | '4x';

export interface TrackStep {
  workId: string;
  sectionId: string;
  linearOrder: number;
  tier: TrackTier;
  label: string;
  objective: string;
}

export interface LearningTrack {
  id: string;
  title: string;
  subtitle: string;
  level: string;
  accent: HighlightTone;
  steps: TrackStep[];
}
