import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { BookStore } from '../../../state/book-store';

/** Controles inferiores do livro: anterior/próxima, aberturas e contador. */
@Component({
  selector: 'lectio-book-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './book-nav.html',
  styleUrl: './book-nav.css',
})
export class BookNav {
  protected readonly book = inject(BookStore);
}
