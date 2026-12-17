import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { AnnotationsStore } from '../../state/annotations-store';
import { BubbleId, HudStore } from '../../state/hud-store';
import { NavigationStore } from '../../state/navigation-store';
import { CodePanel } from './panels/code-panel';
import { ErgonomicsPanel } from './panels/ergonomics-panel';
import { NotebookPanel } from './panels/notebook-panel';
import { PausePanel } from './panels/pause-panel';
import { SearchPanel } from './panels/search-panel';
import { ShortcutsPanel } from './panels/shortcuts-panel';
import { TimerPanel } from './panels/timer-panel';
import { TocPanel } from './panels/toc-panel';

/**
 * Bolha expansível ancorada ao HUD (padrão iNiR): uma única casca animada
 * (grid-template-rows 0fr → 1fr) que hospeda o painel da aba ativa.
 */
@Component({
  selector: 'lectio-bubble-host',
  imports: [
    SearchPanel,
    TocPanel,
    ErgonomicsPanel,
    NotebookPanel,
    TimerPanel,
    PausePanel,
    CodePanel,
    ShortcutsPanel,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bubble-host.html',
  styleUrl: './bubble-host.css',
})
export class BubbleHost {
  protected readonly hud = inject(HudStore);
  protected readonly nav = inject(NavigationStore);
  private readonly highlights = inject(AnnotationsStore).currentWorkCount;

  /** Abas da bandeja direita, navegáveis entre si dentro da bolha. */
  protected readonly trayTabs = computed<ReadonlyArray<{ id: BubbleId; label: string }>>(() => [
    { id: 'ergonomics', label: 'Ergonomia' },
    { id: 'notebook', label: `Grifos (${this.highlights()})` },
    { id: 'timer', label: '20-20-20' },
    { id: 'shortcuts', label: 'Atalhos' },
  ]);
}
