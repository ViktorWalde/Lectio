import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { Icon } from '../../shared/icon/icon';
import { HudStore } from '../../state/hud-store';
import { NavigationStore } from '../../state/navigation-store';
import { PreferencesStore } from '../../state/preferences-store';
import { ReaderSession } from '../../state/reader-session';
import { ReaderTranslation } from '../../state/reader-translation';
import { ReadingProgressStore } from '../../state/reading-progress-store';

/** Pílula superior (< 1024px): menu/sumário, título com busca, modo e atalhos rápidos. */
@Component({
  selector: 'lectio-mobile-hud',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mobile-hud.html',
  styleUrl: './mobile-hud.css',
})
export class MobileHud {
  protected readonly hud = inject(HudStore);
  protected readonly nav = inject(NavigationStore);
  protected readonly session = inject(ReaderSession);
  protected readonly translation = inject(ReaderTranslation);
  protected readonly percent = inject(ReadingProgressStore).currentPercent;
  private readonly prefs = inject(PreferencesStore);
  protected readonly bookMode = computed(() => this.prefs.readingMode() === 'book_spread');

  /** No leitor o botão da marca abre o sumário; fora dele, volta à estante. */
  protected onBrand(ev: Event): void {
    if (this.nav.inReader()) this.hud.toggle('toc', 'left', ev);
    else this.session.setView('home');
  }
}
