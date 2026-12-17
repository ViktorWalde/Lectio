import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { Icon } from '../../shared/icon/icon';
import { AnnotationsStore } from '../../state/annotations-store';
import { HudStore } from '../../state/hud-store';
import { NavigationStore } from '../../state/navigation-store';

/** Ilha direita (bandeja): caderno de grifos, ergonomia, Modo Foco e atalhos. */
@Component({
  selector: 'lectio-hud-tray-island',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hud-tray-island.html',
  styleUrl: './hud-tray-island.css',
})
export class HudTrayIsland {
  protected readonly hud = inject(HudStore);
  protected readonly nav = inject(NavigationStore);
  protected readonly highlights = inject(AnnotationsStore).currentWorkCount;
}
