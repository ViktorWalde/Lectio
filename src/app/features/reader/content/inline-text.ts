import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { TextSegment } from '../../../core/models';
import { GlossaryStore } from '../../../state/glossary-store';

/** Texto corrido com termos de glossário clicáveis, destaques e código inline. */
@Component({
  selector: 'lectio-inline-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inline-text.html',
  styleUrl: './inline-text.css',
})
export class InlineText {
  readonly segments = input<readonly TextSegment[] | undefined>([]);
  /** Callouts não usam <mark>: o destaque do próprio callout já cumpre esse papel. */
  readonly allowMark = input(true);

  private readonly glossary = inject(GlossaryStore);

  protected openGlossary(term: string, ev: Event): void {
    ev.stopPropagation();
    this.glossary.open(term);
  }
}
