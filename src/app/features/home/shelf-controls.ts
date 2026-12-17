import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { FormatFilter, ShelfLayout } from '../../core/models';
import { Icon } from '../../shared/icon/icon';
import { inputValue } from '../../shared/dom/input-events';
import { LibraryStore } from '../../state/library-store';
import { ShelfStore } from '../../state/shelf-store';

const FORMATS: readonly { id: FormatFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'documentation', label: 'Docs' },
  { id: 'book', label: 'Livros' },
];

const LAYOUTS: readonly { id: ShelfLayout; label: string }[] = [
  { id: 'shelf', label: 'Prateleira' },
  { id: 'grid', label: 'Grade' },
];

/** Busca, filtro de formato, arranjo e temas da estante. */
@Component({
  selector: 'lectio-shelf-controls',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './shelf-controls.html',
  styleUrl: './shelf-controls.css',
})
export class ShelfControls {
  protected readonly shelf = inject(ShelfStore);
  private readonly library = inject(LibraryStore);
  protected readonly workCount = computed(() => this.library.works().length);
  protected readonly topics = this.library.topicCounts;
  protected readonly formats = FORMATS;
  protected readonly layouts = LAYOUTS;
  protected readonly valueOf = inputValue;
  protected readonly formatPillOffset = computed(
    () => FORMATS.findIndex((f) => f.id === this.shelf.format()) * 100,
  );

  protected toggleTopic(name: string): void {
    this.shelf.topic.update((current) => (current === name ? null : name));
  }
}
