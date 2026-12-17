import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ShelfStore } from '../../state/shelf-store';
import { Bookshelf } from './bookshelf';
import { CatalogGrid } from './catalog-grid';
import { ContinueReading } from './continue-reading';
import { Hero } from './hero';
import { ShelfControls } from './shelf-controls';

/** Tela inicial: apresentação, leituras em andamento e acervo (prateleira ou grade). */
@Component({
  selector: 'lectio-home-view',
  imports: [Hero, ContinueReading, ShelfControls, Bookshelf, CatalogGrid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="home-view view-enter">
      <lectio-hero />
      <lectio-continue-reading />
      <lectio-shelf-controls />
      @if (shelf.layout() === 'shelf') {
        <lectio-bookshelf />
      } @else {
        <lectio-catalog-grid />
      }
    </section>
  `,
  styles: ':host { display: contents; }',
})
export class HomeView {
  protected readonly shelf = inject(ShelfStore);
}
