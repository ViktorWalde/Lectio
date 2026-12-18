import { LEARNING_TRACKS } from '../data/tracks';
import {
  completionPercent,
  isStepDone,
  stepsByTier,
  toggleStep,
  trackContext,
} from './track-progress';

const track = LEARNING_TRACKS[0];
const [s1, s2] = track.steps;

describe('track progress', () => {
  it('toggles a step and drops the key when unmarking', () => {
    const done = toggleStep({}, track.id, s1.linearOrder);
    expect(isStepDone(done, track.id, s1.linearOrder)).toBe(true);
    expect(toggleStep(done, track.id, s1.linearOrder)).toEqual({});
  });

  it('computes completion over all steps', () => {
    const done = toggleStep({}, track.id, s1.linearOrder);
    expect(completionPercent(track, done)).toBe(Math.round(100 / track.steps.length));
    expect(completionPercent({ ...track, steps: [] }, done)).toBe(0);
  });

  it('groups steps by tier', () => {
    const tiers = (['1x', '2x', '4x'] as const).flatMap((t) => stepsByTier(track, t));
    expect(tiers).toHaveLength(track.steps.length);
  });
});

describe('trackContext', () => {
  it('prefers the exact section and exposes the next step', () => {
    const ctx = trackContext(LEARNING_TRACKS, track.id, s1.workId, s1.sectionId);
    expect(ctx?.step).toBe(s1);
    expect(ctx?.nextStep).toBe(s2);
  });

  it('is null without an active track or when the work is not part of it', () => {
    expect(trackContext(LEARNING_TRACKS, null, s1.workId, s1.sectionId)).toBeNull();
    expect(trackContext(LEARNING_TRACKS, track.id, 'unknown', 'x')).toBeNull();
  });
});
