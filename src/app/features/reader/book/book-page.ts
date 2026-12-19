import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { BookPage } from '../../../core/models';
import { BookPagination } from '../../../state/book-pagination';
import { NavigationStore } from '../../../state/navigation-store';
import { PreferencesStore } from '../../../state/preferences-store';
import { ReaderTranslation } from '../../../state/reader-translation';
import { ContentBlockView } from '../content/content-block';

export type PageSide = 'left' | 'right' | 'single';

/**
 * Uma folha do livro: cabeçalho corrente, blocos e fólio. É a mesma peça no livro
 * e nas faces da folha que vira — por isso a virada começa e termina sem salto.
 * Conteúdo projetado (cantos dobráveis) fica por cima da página.
 */
@Component({
  selector: 'lectio-book-page',
  imports: [ContentBlockView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './book-page.html',
  styleUrl: './book-page.css',
})
export class BookPageView {
  readonly page = input<BookPage | null>(null);
  readonly side = input<PageSide>('single');

  protected readonly nav = inject(NavigationStore);
  protected readonly translation = inject(ReaderTranslation);
  protected readonly prefs = inject(PreferencesStore);
  protected readonly pagination = inject(BookPagination);
}
