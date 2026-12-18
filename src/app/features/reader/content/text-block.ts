import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { ContentBlock } from '../../../core/models';
import { InlineText } from './inline-text';

/** Subtítulo ou lista de uma seção, nos dois modos de leitura. */
@Component({
  selector: 'lectio-text-block',
  imports: [InlineText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './text-block.html',
  styleUrl: './text-block.css',
})
export class TextBlock {
  readonly block = input.required<ContentBlock>();
  readonly docs = input(true);
}
