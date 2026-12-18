import { LearningTrack, TrackStep, TrackTier } from '../models';

export type CompletedSteps = Readonly<Record<string, boolean>>;

export interface TrackContext {
  readonly track: LearningTrack;
  readonly step: TrackStep;
  readonly nextStep: TrackStep | null;
}

export const stepKey = (trackId: string, order: number): string => `${trackId}:${order}`;

export function isStepDone(done: CompletedSteps, trackId: string, order: number): boolean {
  return Boolean(done[stepKey(trackId, order)]);
}

/** Alterna a etapa; desmarcar remove a chave em vez de gravar false. */
export function toggleStep(done: CompletedSteps, trackId: string, order: number): CompletedSteps {
  const key = stepKey(trackId, order);
  const next = { ...done };
  if (next[key]) delete next[key];
  else next[key] = true;
  return next;
}

export function completionPercent(track: LearningTrack, done: CompletedSteps): number {
  if (track.steps.length === 0) return 0;
  const count = track.steps.filter((s) => isStepDone(done, track.id, s.linearOrder)).length;
  return Math.round((count / track.steps.length) * 100);
}

export function stepsByTier(track: LearningTrack, tier: TrackTier): TrackStep[] {
  return track.steps.filter((s) => s.tier === tier);
}

/** Etapa da trilha ativa correspondente ao trecho aberto no leitor (seção exata ou a obra). */
export function trackContext(
  tracks: readonly LearningTrack[],
  trackId: string | null,
  workId: string | null,
  sectionId: string | null,
): TrackContext | null {
  const track = trackId ? tracks.find((t) => t.id === trackId) : undefined;
  if (!track || !workId) return null;
  const exact = track.steps.findIndex((s) => s.workId === workId && s.sectionId === sectionId);
  const idx = exact >= 0 ? exact : track.steps.findIndex((s) => s.workId === workId);
  if (idx < 0) return null;
  return { track, step: track.steps[idx], nextStep: track.steps[idx + 1] ?? null };
}
