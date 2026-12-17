import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { AppView } from '../../core/models';
import { Icon, IconName } from '../../shared/icon/icon';
import { HudStore } from '../../state/hud-store';
import { NavigationStore } from '../../state/navigation-store';
import { ReaderSession } from '../../state/reader-session';

const VIEW_BUTTONS: ReadonlyArray<{ view: AppView; icon: IconName; label: string }> = [
  { view: 'home', icon: 'shelf', label: 'Estante' },
  { view: 'tracks', icon: 'tracks', label: 'Trilhas' },
  { view: 'reader', icon: 'book', label: 'Leitor' },
];

/** Dock de polegar (< 1024px): telas principais, busca e grifos ao alcance do polegar. */
@Component({
  selector: 'lectio-mobile-dock',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mobile-dock.html',
  styleUrl: './mobile-dock.css',
})
export class MobileDock {
  protected readonly hud = inject(HudStore);
  protected readonly nav = inject(NavigationStore);
  protected readonly session = inject(ReaderSession);
  protected readonly views = VIEW_BUTTONS;
}
