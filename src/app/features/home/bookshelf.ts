import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ReaderSession } from '../../state/reader-session';
import { ReadingProgressStore } from '../../state/reading-progress-store';
import { ShelfStore } from '../../state/shelf-store';

/** Estante 3D: volumes em prateleiras com entrada escalonada. */
@Component({
  selector: 'lectio-bookshelf',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bookshelf.html',
  styleUrl: './bookshelf.css',
})
export class Bookshelf {
  protected readonly shelf = inject(ShelfStore);
  protected readonly progress = inject(ReadingProgressStore);
  protected readonly session = inject(ReaderSession);
}
