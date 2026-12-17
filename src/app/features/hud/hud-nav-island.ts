import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { AppView } from '../../core/models';
import { Icon } from '../../shared/icon/icon';
import { HudStore } from '../../state/hud-store';
import { NavigationStore } from '../../state/navigation-store';
import { ReaderSession } from '../../state/reader-session';

const VIEWS: ReadonlyArray<{ id: AppView; label: string }> = [
  { id: 'home', label: 'Estante' },
  { id: 'tracks', label: 'Trilhas' },
  { id: 'reader', label: 'Leitor' },
];

/** Ilha esquerda: marca, navegação segmentada entre telas e atalho do sumário. */
@Component({
  selector: 'lectio-hud-nav-island',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './hud-nav-island.html',
  styleUrl: './hud-nav-island.css',
})
export class HudNavIsland {
  protected readonly hud = inject(HudStore);
  protected readonly nav = inject(NavigationStore);
  protected readonly session = inject(ReaderSession);
  protected readonly views = VIEWS;
  protected readonly pillOffset = computed(
    () => VIEWS.findIndex((v) => v.id === this.nav.view()) * 100,
  );
}
