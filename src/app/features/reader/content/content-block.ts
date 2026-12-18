import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { ContentBlock, HighlightTone } from '../../../core/models';
import { FoldState } from '../../../core/reader/folds';
import { AnnotationsStore } from '../../../state/annotations-store';
import { ToastStore } from '../../../state/toast-store';
import { BlockSelection } from './block-selection';
import { CardsBlock } from './cards-block';
import { CodeBlock } from './code-block';
import { InlineText } from './inline-text';
import { QuizBlock } from './quiz-block';
import { TextBlock } from './text-block';

export type BlockVariant = 'docs' | 'book';

const TONES: readonly { id: HighlightTone; label: string }[] = [
  { id: 'amber', label: 'Grifar em Âmbar' },
  { id: 'sage', label: 'Grifar em Sálvia' },
  { id: 'terracotta', label: 'Grifar em Terracota' },
];

/**
 * Um bloco da obra (parágrafo, subtítulo, lista, destaque, código, tabela, cartões ou
 * exercício) com a barra rápida de grifos.
 * O mesmo componente atende os dois modos; `variant` só ajusta classes e controles.
 */
@Component({
  selector: 'lectio-content-block',
  imports: [InlineText, TextBlock, CodeBlock, CardsBlock, QuizBlock],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './content-block.html',
  styleUrl: './content-block.css',
})
export class ContentBlockView {
  readonly block = input.required<ContentBlock>();
  readonly sectionId = input.required<string>();
  readonly variant = input<BlockVariant>('docs');
  /** Destaque temporário ao retomar a leitura neste bloco. */
  readonly pulse = input(false);
  /** Subtítulo de parte recolhível (modo Documentação). */
  readonly fold = input<FoldState | null>(null);
  readonly foldToggle = output<void>();

  protected readonly selection = inject(BlockSelection);
  private readonly annotations = inject(AnnotationsStore);
  private readonly toast = inject(ToastStore);

  protected readonly tones = TONES;
  protected readonly docs = computed(() => this.variant() === 'docs');
  protected readonly annotation = computed(() => this.annotations.get(this.block().id));
  protected readonly highlightable = computed(() => {
    const type = this.block().type;
    return type === 'paragraph' || type === 'list' || type === 'callout';
  });

  protected onTap(e: Event): void {
    if ((e.target as HTMLElement | null)?.closest('button, a, pre')) return;
    this.selection.toggle(this.block().id);
  }

  protected highlight(tone: HighlightTone): void {
    this.annotations.highlight(this.sectionId(), this.block(), tone);
    this.toast.show('Grifo salvo no caderno');
  }

  protected clear(): void {
    this.annotations.remove(this.block().id);
    this.toast.show('Grifo removido');
  }
}
