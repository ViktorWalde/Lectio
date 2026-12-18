import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  viewChild,
} from '@angular/core';

import { inputValue } from '../../../shared/dom/input-events';
import { QuickPlaces } from '../../quick-access/quick-places';
import { HudStore } from '../../../state/hud-store';
import { LibraryStore } from '../../../state/library-store';
import { NavigationStore } from '../../../state/navigation-store';
import { ReaderSession } from '../../../state/reader-session';
import { ReadingProgressStore } from '../../../state/reading-progress-store';
import { SearchStore } from '../../../state/search-store';

/**
 * Busca por teclado: trocar de obra ou localizar trechos na obra aberta (↑ ↓ Enter). Vazia,
 * mostra antes os fixados e os recentes.
 */
@Component({
  selector: 'lectio-search-panel',
  imports: [QuickPlaces],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './search-panel.html',
  styleUrl: './search-panel.css',
})
export class SearchPanel {
  protected readonly search = inject(SearchStore);
  protected readonly nav = inject(NavigationStore);
  protected readonly progress = inject(ReadingProgressStore);
  protected readonly workCount = computed(() => this.library.works().length);
  private readonly library = inject(LibraryStore);
  private readonly hud = inject(HudStore);
  private readonly session = inject(ReaderSession);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('queryInput');

  protected readonly valueOf = inputValue;
  protected readonly placeholder = computed(() =>
    this.search.scope() === 'works'
      ? 'Filtrar por título, autor ou tema...'
      : this.nav.currentWork()
        ? 'Localizar termo ou código em ' + this.nav.workTitle() + '...'
        : 'Abra uma obra para buscar no texto',
  );

  constructor() {
    this.search.resetSelection();
    afterNextRender(() => this.input().nativeElement.focus());
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.search.resultCount() === 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const idx = this.search.move(e.key === 'ArrowDown' ? 1 : -1);
      this.host.nativeElement.querySelector(`#sr-opt-${idx}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      this.openSelected();
    }
  }

  protected openWork(workId: string): void {
    this.session.openWork(workId);
    this.hud.close();
  }

  protected openMatch(sectionId: string, blockId: string): void {
    this.session.jumpToBlock(sectionId, blockId);
    this.hud.close();
  }

  private openSelected(): void {
    const idx = this.search.selected();
    if (this.search.scope() === 'works') {
      const work = this.search.works()[idx];
      if (work) this.openWork(work.id);
    } else {
      const hit = this.search.matches()[idx];
      if (hit) this.openMatch(hit.sectionId, hit.blockId);
    }
  }
}
