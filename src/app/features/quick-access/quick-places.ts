import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { QuickEntry } from '../../core/quick-access/quick-access';
import { HudStore } from '../../state/hud-store';
import { QuickAccessStore } from '../../state/quick-access-store';
import { ReaderSession } from '../../state/reader-session';
import { ToastStore } from '../../state/toast-store';

export type QuickPlacesVariant = 'shelf' | 'panel';

/**
 * Fixados (com a tecla de cada um) e recentes: na estante e na busca vazia. Some quando não há
 * nenhum dos dois. Fixar fica no Sumário da obra.
 */
@Component({
  selector: 'lectio-quick-places',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './quick-places.html',
  styleUrl: './quick-places.css',
})
export class QuickPlaces {
  readonly variant = input<QuickPlacesVariant>('shelf');

  protected readonly quick = inject(QuickAccessStore);
  private readonly session = inject(ReaderSession);
  private readonly hud = inject(HudStore);
  private readonly toast = inject(ToastStore);

  protected readonly recents = computed(() =>
    this.quick.recents().slice(0, this.variant() === 'panel' ? 5 : 6),
  );

  protected key(entry: QuickEntry): string {
    return `${entry.workId}/${entry.sectionId ?? ''}`;
  }

  protected open(entry: QuickEntry): void {
    this.hud.close();
    this.session.openPlace(entry);
  }

  protected unpin(entry: QuickEntry): void {
    this.quick.togglePin(entry);
    this.toast.show('Removido do acesso rápido');
  }
}
