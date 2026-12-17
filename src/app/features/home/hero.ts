import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { AnnotationsStore } from '../../state/annotations-store';
import { LibraryStore } from '../../state/library-store';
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
  protected readonly session = inject(ReaderSession);
  private readonly library = inject(LibraryStore);
  protected readonly workCount = computed(() => this.library.works().length);
  private readonly progress = inject(ReadingProgressStore);
  protected readonly resumeWork = this.progress.resumeWork;
  protected readonly inProgress = this.progress.continueReading;
  protected readonly highlights = inject(AnnotationsStore).totalCount;
}
