import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { GlossaryStore } from '../../state/glossary-store';

/** Único pop-up do app: definição e curiosidade de um termo técnico. */
@Component({
  selector: 'lectio-glossary-popup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './glossary-popup.html',
  styleUrl: './glossary-popup.css',
})
export class GlossaryPopup {
  protected readonly glossary = inject(GlossaryStore);
}
