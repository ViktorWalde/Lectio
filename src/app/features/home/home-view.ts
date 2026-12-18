import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { StatusNote } from '../../shared/status-note/status-note';
import { LibraryStore } from '../../state/library-store';
import { ShelfStore } from '../../state/shelf-store';
import { Bookshelf } from './bookshelf';
import { CatalogGrid } from './catalog-grid';
import { ContinueReading } from './continue-reading';
import { Hero } from './hero';
import { HomeFooter } from './home-footer';
import { QuickPlaces } from '../quick-access/quick-places';
import { ShelfControls } from './shelf-controls';

/**
 * Tela inicial (rota /): apresentação, acesso rápido, leituras em andamento e acervo
 * (prateleira ou grade).
 */
@Component({
  selector: 'lectio-home-view',
  imports: [
    Hero,
    QuickPlaces,
    ContinueReading,
    ShelfControls,
    Bookshelf,
    CatalogGrid,
    StatusNote,
    HomeFooter,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="home-view view-enter">
      @switch (library.status()) {
        @case ('ready') {
          <lectio-hero />
          <lectio-quick-places />
          <lectio-continue-reading />
          <lectio-shelf-controls />
          @if (shelf.layout() === 'shelf') {
            <lectio-bookshelf />
          } @else {
            <lectio-catalog-grid />
          }
          <lectio-home-footer />
        }
        @case ('error') {
          <lectio-status-note
            title="Não foi possível carregar o acervo"
            detail="Verifique a conexão e tente de novo."
          >
            <button
              type="button"
              class="action-pill action-pill-primary"
              (click)="library.reload()"
            >
              Tentar de novo
            </button>
          </lectio-status-note>
        }
        @default {
          <lectio-status-note title="Carregando o acervo…" waiting />
        }
      }
    </section>
  `,
  styles: ':host { display: contents; }',
})
export class HomeView {
  protected readonly shelf = inject(ShelfStore);
  protected readonly library = inject(LibraryStore);
}
