import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { AnnotationRecord } from '../../../core/models';
import { inputValue } from '../../../shared/dom/input-events';
import { AnnotationsStore, NotebookScope, ToneFilter } from '../../../state/annotations-store';
import { HudStore } from '../../../state/hud-store';
import { LibraryStore } from '../../../state/library-store';
import { ReaderSession } from '../../../state/reader-session';
import { ToastStore } from '../../../state/toast-store';

const FILTERS: readonly { id: ToneFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'amber', label: 'Âmbar' },
  { id: 'sage', label: 'Sálvia' },
  { id: 'terracotta', label: 'Terracota' },
];

/**
 * Caderno de grifos: da obra aberta, de todas ou de uma escolhida; filtro por cor, nota
 * pessoal e salto ao trecho, em qualquer obra.
 */
@Component({
  selector: 'lectio-notebook-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notebook-panel.html',
  styleUrl: './notebook-panel.css',
})
export class NotebookPanel {
  protected readonly notes = inject(AnnotationsStore);
  private readonly library = inject(LibraryStore);
  private readonly hud = inject(HudStore);
  private readonly session = inject(ReaderSession);
  private readonly toast = inject(ToastStore);
  protected readonly filters = FILTERS;

  /** Obras com grifos, para o seletor (na ordem do acervo). */
  protected readonly annotatedWorks = computed(() => {
    const ids = new Set(this.notes.annotatedWorkIds());
    return this.library.works().filter((w) => ids.has(w.id));
  });
  protected readonly showWorkTitle = computed(() => this.notes.scope() === 'all');

  protected titleOf(workId: string): string {
    return this.library.findWork(workId)?.title ?? '';
  }

  protected setScope(event: Event): void {
    this.notes.setScope(inputValue(event) as NotebookScope);
  }

  protected jump(ann: AnnotationRecord): void {
    this.session.openBlock(ann.workId, ann.sectionId, ann.blockId);
    this.hud.close();
  }

  protected remove(ann: AnnotationRecord): void {
    this.notes.remove(ann.blockId, ann.workId);
    this.toast.show('Grifo removido');
  }

  protected setNote(ann: AnnotationRecord, event: Event): void {
    this.notes.setNote(ann.blockId, inputValue(event), ann.workId);
  }
}
