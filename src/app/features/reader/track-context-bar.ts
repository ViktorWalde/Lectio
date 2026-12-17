import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ReaderSession } from '../../state/reader-session';
import { TracksStore } from '../../state/tracks-store';

/** Barra da trilha ativa: etapa atual, concluir e seguir para o próximo módulo. */
@Component({
  selector: 'lectio-track-context-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './track-context-bar.html',
  styleUrl: './track-context-bar.css',
})
export class TrackContextBar {
  protected readonly tracks = inject(TracksStore);
  protected readonly session = inject(ReaderSession);
}
