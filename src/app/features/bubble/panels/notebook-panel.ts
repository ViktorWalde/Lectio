import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { inputValue } from '../../../shared/dom/input-events';
import { AnnotationsStore, ToneFilter } from '../../../state/annotations-store';
import { HudStore } from '../../../state/hud-store';
import { ReaderSession } from '../../../state/reader-session';
import { ToastStore } from '../../../state/toast-store';

const FILTERS: ReadonlyArray<{ id: ToneFilter; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'amber', label: 'Âmbar' },
  { id: 'sage', label: 'Sálvia' },
  { id: 'terracotta', label: 'Terracota' },
];

/** Caderno de grifos da obra aberta: filtro por cor, nota pessoal e salto ao trecho. */
@Component({
  selector: 'lectio-notebook-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notebook-panel.html',
  styleUrl: './notebook-panel.css',
})
export class NotebookPanel {
  protected readonly notes = inject(AnnotationsStore);
  private readonly hud = inject(HudStore);
  private readonly session = inject(ReaderSession);
  private readonly toast = inject(ToastStore);
  protected readonly filters = FILTERS;

  protected jump(sectionId: string, blockId: string): void {
    this.session.jumpToBlock(sectionId, blockId);
    this.hud.close();
  }

  protected remove(blockId: string): void {
    this.notes.remove(blockId);
    this.toast.show('Grifo removido');
  }

  protected setNote(blockId: string, event: Event): void {
    this.notes.setNote(blockId, inputValue(event));
  }
}
