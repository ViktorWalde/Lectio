import { Injectable, computed, inject, linkedSignal } from '@angular/core';

import {
  closedAround,
  FoldState,
  foldParts,
  hiddenBlocks,
  initiallyClosed,
} from '../../../core/reader/folds';
import { ReaderTranslation } from '../../../state/reader-translation';

/**
 * Partes recolhíveis do modo Documentação (core/reader/folds.ts): quais subtítulos estão
 * fechados e que blocos isso esconde. Trocar de obra volta ao estado inicial, com as partes de
 * consulta fechadas; a tradução mantém os ids e não mexe no que a pessoa abriu.
 */
@Injectable()
export class SectionFolds {
  private readonly work = inject(ReaderTranslation).displayedWork;
  private readonly parts = computed(() => foldParts(this.work()?.sections ?? []));
  private readonly closed = linkedSignal({
    source: () => this.work()?.id,
    computation: () => initiallyClosed(this.work()?.sections ?? []),
  });

  /** Blocos fora de vista, por estarem numa parte fechada. */
  readonly hidden = computed(() => hiddenBlocks(this.parts(), this.closed()));

  state(headingId: string): FoldState {
    return this.closed().has(headingId) ? 'closed' : 'open';
  }

  toggle(headingId: string): void {
    this.closed.update((set) => {
      const next = new Set(set);
      if (!next.delete(headingId)) next.add(headingId);
      return next;
    });
  }

  /** Abre as partes que escondem o bloco. Devolve true se abriu alguma (falta desenhar). */
  reveal(blockId: string): boolean {
    const around = closedAround(this.parts(), this.closed(), blockId);
    if (around.length === 0) return false;
    this.closed.update((set) => new Set([...set].filter((id) => !around.includes(id))));
    return true;
  }
}
