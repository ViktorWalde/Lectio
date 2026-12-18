import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { GLOSSARY_VISIBLE_MS, GlossaryStore } from '../../state/glossary-store';

/**
 * Único pop-up do app: definição e curiosidade de um termo técnico. Uma barra fina mostra o
 * tempo até ele sumir; ela para junto com a contagem quando o ponteiro ou o foco está nele.
 */
@Component({
  selector: 'lectio-glossary-popup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './glossary-popup.html',
  styleUrl: './glossary-popup.css',
})
export class GlossaryPopup {
  protected readonly glossary = inject(GlossaryStore);
  protected readonly visibleMs = GLOSSARY_VISIBLE_MS;
  /** Uma entrada por abertura: abrir de novo recria o pop-up e a barra recomeça. */
  protected readonly shown = computed(() => {
    const entry = this.glossary.active();
    return entry ? [{ entry, opening: this.glossary.opening() }] : [];
  });
}
