import { Injectable, computed, inject, signal } from '@angular/core';

import { BookPage } from '../core/models';
import { PageMeasure, measuredPages, sameMeasure } from '../core/reader/page-measure';
import { bookItems, buildBookPages } from '../core/reader/pagination';
import { PreferencesStore } from './preferences-store';
import { ReaderTranslation } from './reader-translation';
import { ViewportStore } from '../platform/viewport-store';

/** A obra inteira numa página só, sem paginar: o molde mede cada bloco nela. */
export interface Galley {
  readonly workId: string;
  readonly page: BookPage;
}

/**
 * Paginação do Livro Aberto. As páginas saem da medida real: o molde do leitor desenha a
 * obra numa coluna corrida, com a fonte e a largura da página, e mede cada bloco. Até a
 * primeira medida (e sem layout, nos testes), vale uma estimativa pelo tamanho do texto.
 */
@Injectable({ providedIn: 'root' })
export class BookPagination {
  private readonly prefs = inject(PreferencesStore);
  private readonly viewport = inject(ViewportStore);
  /** A obra como o leitor a desenha: traduzida, quando o tradutor do navegador está ligado. */
  private readonly work = inject(ReaderTranslation).displayedWork;

  /** Página de livro é mais estreita que a coluna de documentação: limita a fonte. */
  readonly fontSizePx = computed(() =>
    Math.min(this.prefs.prefs().fontSizePx, this.viewport.isPhone() ? 17 : 19),
  );

  readonly galley = computed<Galley | null>(() => {
    const work = this.work();
    if (!work) return null;
    const page = { pageNumber: 0, sectionTitle: work.title, items: bookItems(work) };
    return { workId: work.id, page };
  });

  private readonly measure = signal<PageMeasure | null>(null);

  readonly pages = computed<BookPage[]>(() => {
    const work = this.work();
    const items = this.galley()?.page.items;
    if (!work || !items) return [];
    return (
      measuredPages(work.id, items, work.title, this.measure()) ??
      buildBookPages(work, {
        fontSizePx: this.fontSizePx(), // a fonte desenhada na página, não a da preferência
        lineHeight: this.prefs.prefs().lineHeight,
        viewportWidth: this.viewport.width(),
        viewportHeight: this.viewport.height(),
      })
    );
  });

  /** O molde mediu de novo. Medida igual à anterior não repagina. */
  measured(measure: PageMeasure): void {
    if (!sameMeasure(this.measure(), measure)) this.measure.set(measure);
  }
}
