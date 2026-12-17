import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { LearningTrack, TrackMode, TrackTier } from '../../core/models';
import { stepsByTier } from '../../core/tracks/track-progress';
import { ReaderSession } from '../../state/reader-session';
import { TracksStore } from '../../state/tracks-store';

const TIERS: ReadonlyArray<{ id: TrackTier; label: string }> = [
  { id: '1x', label: 'Base' },
  { id: '2x', label: 'Conexão' },
  { id: '4x', label: 'Maestria' },
];

/** Uma trilha: etapas em sequência (linear) ou agrupadas por nível (exponencial). */
@Component({
  selector: 'lectio-track-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './track-card.html',
  styleUrl: './track-card.css',
})
export class TrackCard {
  readonly track = input.required<LearningTrack>();
  readonly mode = input.required<TrackMode>();

  protected readonly store = inject(TracksStore);
  protected readonly session = inject(ReaderSession);
  protected readonly tiers = TIERS;
  protected readonly stepsByTier = stepsByTier;
}
