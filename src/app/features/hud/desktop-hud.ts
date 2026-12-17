import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { HudStore } from '../../state/hud-store';
import { HudNavIsland } from './hud-nav-island';
import { HudReadingIsland } from './hud-reading-island';
import { HudTrayIsland } from './hud-tray-island';

/** HUD desktop (≥ 1024px): três ilhas flutuantes; a ilha da bolha aberta fica em destaque. */
@Component({
  selector: 'lectio-desktop-hud',
  imports: [HudNavIsland, HudReadingIsland, HudTrayIsland],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './desktop-hud.html',
  styleUrl: './desktop-hud.css',
})
export class DesktopHud {
  protected readonly hud = inject(HudStore);
}
