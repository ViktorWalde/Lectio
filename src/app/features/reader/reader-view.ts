import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { PreferencesStore } from '../../state/preferences-store';
import { BookReader } from './book/book-reader';
import { DocsReader } from './docs/docs-reader';
import { TrackContextBar } from './track-context-bar';

/** Tela do leitor: contexto da trilha ativa e o modo de leitura escolhido. */
@Component({
  selector: 'lectio-reader-view',
  imports: [TrackContextBar, DocsReader, BookReader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="reader-view view-enter">
      <lectio-track-context-bar />
      @if (prefs.readingMode() === 'book_spread') {
        <lectio-book-reader />
      } @else {
        <lectio-docs-reader />
      }
    </section>
  `,
  styles: ':host { display: contents; }',
})
export class ReaderView {
  protected readonly prefs = inject(PreferencesStore);
}
