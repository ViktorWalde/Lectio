import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SegmentLink, TextSegment } from '../../../core/models';
import { linkCommands } from '../../../core/navigation/reader-url';
import { GlossaryStore } from '../../../state/glossary-store';

/** Comandos do roteador de cada link, calculados uma vez (o RouterLink compara por referência). */
const ROUTES = new WeakMap<SegmentLink, string[]>();

/**
 * Texto corrido com termos de glossário clicáveis, destaques, código inline e links: os do
 * acervo abrem no leitor (com o endereço de verdade, para abrir em outra aba); os de fora, numa
 * aba nova.
 */
@Component({
  selector: 'lectio-inline-text',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inline-text.html',
  styleUrl: './inline-text.css',
})
export class InlineText {
  readonly segments = input<readonly TextSegment[] | undefined>([]);
  /** Callouts não usam <mark>: o destaque do próprio callout já cumpre esse papel. */
  readonly allowMark = input(true);

  private readonly glossary = inject(GlossaryStore);

  protected route(link: SegmentLink | undefined): string[] | null {
    if (!link?.workId) return null;
    let commands = ROUTES.get(link);
    if (!commands) ROUTES.set(link, (commands = linkCommands(link)));
    return commands;
  }

  protected openGlossary(term: string, ev: Event): void {
    ev.stopPropagation();
    this.glossary.open(term);
  }
}
