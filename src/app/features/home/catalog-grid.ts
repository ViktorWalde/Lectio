import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ReaderSession } from '../../state/reader-session';
import { ReadingProgressStore } from '../../state/reading-progress-store';
import { ShelfStore } from '../../state/shelf-store';

/** Acervo em grade de cartões com resumo e temas. */
@Component({
  selector: 'lectio-catalog-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './catalog-grid.html',
  styleUrl: './catalog-grid.css',
})
export class CatalogGrid {
  protected readonly shelf = inject(ShelfStore);
  protected readonly progress = inject(ReadingProgressStore);
  protected readonly session = inject(ReaderSession);
}
