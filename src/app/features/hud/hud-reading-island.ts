import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { Icon } from '../../shared/icon/icon';
import { BreakTimerStore } from '../../state/break-timer-store';
import { HudStore } from '../../state/hud-store';
import { NavigationStore } from '../../state/navigation-store';
import { PreferencesStore } from '../../state/preferences-store';
import { ReaderSession } from '../../state/reader-session';
import { ReadingProgressStore } from '../../state/reading-progress-store';

/** Circunferência do anel de progresso (r = 11). */
const RING_LENGTH = 69.11;

/** Ilha central: busca (Ctrl+K) e, no leitor, modo Docs/Livro, progresso e timer 20-20-20. */
@Component({
  selector: 'lectio-hud-reading-island',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hud-reading-island.html',
  styleUrl: './hud-reading-island.css',
})
export class HudReadingIsland {
  protected readonly hud = inject(HudStore);
  protected readonly nav = inject(NavigationStore);
  protected readonly session = inject(ReaderSession);
  protected readonly timer = inject(BreakTimerStore);
  private readonly prefs = inject(PreferencesStore);
  private readonly progress = inject(ReadingProgressStore);

  protected readonly ringLength = RING_LENGTH;
  protected readonly percent = this.progress.currentPercent;
  protected readonly bookMode = computed(() => this.prefs.readingMode() === 'book_spread');
  protected readonly ringOffset = computed(
    () => RING_LENGTH - (RING_LENGTH * this.percent()) / 100,
  );
}
