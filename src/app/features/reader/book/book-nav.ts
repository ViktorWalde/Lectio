import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { BookStore } from '../../../state/book-store';
import { ViewportStore } from '../../../platform/viewport-store';

/** Até aqui as bolinhas (uma por abertura) cabem na linha dos botões, do tablet para cima. */
const MAX_DOTS = 15;

/** Controles inferiores do livro: anterior/próxima, aberturas e contador. */
@Component({
  selector: 'lectio-book-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './book-nav.html',
  styleUrl: './book-nav.css',
})
export class BookNav {
  protected readonly book = inject(BookStore);
  private readonly viewport = inject(ViewportStore);

  /** No celular, ou com aberturas demais, as bolinhas quebrariam a barra em duas linhas: fica o contador. */
  protected readonly showDots = computed(
    () => !this.viewport.isPhone() && this.book.totalSpreads() <= MAX_DOTS,
  );
}
