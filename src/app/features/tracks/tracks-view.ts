import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { TrackMode } from '../../core/models';
import { StatusNote } from '../../shared/status-note/status-note';
import { LibraryStore } from '../../state/library-store';
import { TracksStore } from '../../state/tracks-store';
import { TrackCard } from './track-card';

const MODES: readonly { id: TrackMode; label: string }[] = [
  { id: 'linear', label: 'Modo Linear' },
  { id: 'exponential', label: 'Modo Exponencial' },
];

/** Tela de trilhas (rota /trilhas): visão linear ou exponencial e lista de trilhas. */
@Component({
  selector: 'lectio-tracks-view',
  imports: [TrackCard, StatusNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tracks-view.html',
  styleUrl: './tracks-view.css',
})
export class TracksView {
  protected readonly tracks = inject(TracksStore);
  protected readonly library = inject(LibraryStore);
  protected readonly modes = MODES;
}
