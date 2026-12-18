import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ContentCard } from '../../../core/models';
import { linkCommands } from '../../../core/navigation/reader-url';
import { InlineText } from './inline-text';

/** Cartões de uma página de apresentação: cada um leva a uma página do volume. */
@Component({
  selector: 'lectio-cards-block',
  imports: [RouterLink, InlineText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="cards" [class.book]="!docs()">
      @for (card of cards(); track $index) {
        <li>
          <a class="card" [routerLink]="commands()[$index]" [fragment]="card.link.blockId">
            <!-- &ngsp;: o espaço entre as partes (que o flex ignora) separa o nome do link. -->
            <span class="card-number" aria-hidden="true">{{ $index + 1 }}</span>&ngsp;
            <span class="card-body">
              <strong class="card-title">{{ card.title }}</strong>&ngsp;
              <span class="card-text"><lectio-inline-text [segments]="card.text" /></span>
            </span>
          </a>
        </li>
      }
    </ol>
  `,
  styleUrl: './cards-block.css',
})
export class CardsBlock {
  readonly cards = input.required<readonly ContentCard[]>();
  readonly docs = input(true);

  protected readonly commands = computed(() => this.cards().map((card) => linkCommands(card.link)));
}
