import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';

import { StatusNote } from '../../shared/status-note/status-note';
import { NavigationStore } from '../../state/navigation-store';
import { PreferencesStore } from '../../state/preferences-store';
import { ReaderSession } from '../../state/reader-session';
import { BookReader } from './book/book-reader';
import { DocsReader } from './docs/docs-reader';
import { TrackContextBar } from './track-context-bar';

/**
 * Tela do leitor (rota /ler/...): contexto da trilha ativa e o modo de leitura escolhido,
 * ou a situação do texto enquanto ele não está pronto. O título da aba é o da obra.
 */
@Component({
  selector: 'lectio-reader-view',
  imports: [TrackContextBar, DocsReader, BookReader, StatusNote],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reader-view.html',
  styles: ':host { display: contents; }',
})
export class ReaderView {
  protected readonly nav = inject(NavigationStore);
  protected readonly session = inject(ReaderSession);
  private readonly prefs = inject(PreferencesStore);
  protected readonly bookMode = computed(() => this.prefs.readingMode() === 'book_spread');

  constructor() {
    const title = inject(Title);
    effect(() => {
      const work = this.nav.workTitle();
      title.setTitle(work ? `${work} · Lectiolume` : 'Lectiolume');
    });
  }
}
