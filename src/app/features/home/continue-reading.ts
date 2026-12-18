import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ReaderSession } from '../../state/reader-session';
import { ReadingProgressStore } from '../../state/reading-progress-store';

/** Faixa "Continuar Lendo": obras iniciadas, com tempo restante estimado. */
@Component({
  selector: 'lectio-continue-reading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './continue-reading.html',
  styleUrl: './continue-reading.css',
})
export class ContinueReading {
  protected readonly entries = inject(ReadingProgressStore).continueReading;
  protected readonly session = inject(ReaderSession);
}
