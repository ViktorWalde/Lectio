import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { TrackMode } from '../../core/models';
import { TracksStore } from '../../state/tracks-store';
import { TrackCard } from './track-card';

const MODES: ReadonlyArray<{ id: TrackMode; label: string }> = [
  { id: 'linear', label: 'Modo Linear' },
  { id: 'exponential', label: 'Modo Exponencial' },
];

/** Tela de trilhas: escolha entre visão linear e exponencial e lista de trilhas. */
@Component({
  selector: 'lectio-tracks-view',
  imports: [TrackCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tracks-view.html',
  styleUrl: './tracks-view.css',
})
export class TracksView {
  protected readonly tracks = inject(TracksStore);
  protected readonly modes = MODES;
}
