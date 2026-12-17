import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { AnnotationsStore } from '../../state/annotations-store';
import { LibraryStore } from '../../state/library-store';
import { NavigationStore } from '../../state/navigation-store';
import { ReaderSession } from '../../state/reader-session';
import { ReadingProgressStore } from '../../state/reading-progress-store';

/** Abertura editorial com chamadas para continuar e telemetria do acervo. */
@Component({
  selector: 'lectio-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero {
  protected readonly nav = inject(NavigationStore);
  protected readonly session = inject(ReaderSession);
  protected readonly workCount = inject(LibraryStore).works.length;
  protected readonly inProgress = inject(ReadingProgressStore).continueReading;
  protected readonly highlights = inject(AnnotationsStore).totalCount;
}
