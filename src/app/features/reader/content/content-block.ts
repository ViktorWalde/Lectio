import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';

import { ContentBlock, HighlightTone } from '../../../core/models';
import { CodeListing } from '../../../shared/code/code-listing';
import { CodeToolbar } from '../../../shared/code/code-toolbar';
import { AnnotationsStore } from '../../../state/annotations-store';
import { CodeViewStore } from '../../../state/code-view-store';
import { ToastStore } from '../../../state/toast-store';
import { BlockSelection } from './block-selection';
import { InlineText } from './inline-text';
import { TextBlock } from './text-block';

export type BlockVariant = 'docs' | 'book';

const TONES: readonly { id: HighlightTone; label: string }[] = [
  { id: 'amber', label: 'Grifar em Âmbar' },
  { id: 'sage', label: 'Grifar em Sálvia' },
  { id: 'terracotta', label: 'Grifar em Terracota' },
];

/**
 * Um bloco da obra (parágrafo, subtítulo, lista, destaque, código ou tabela) com a barra rápida de grifos.
 * O mesmo componente atende os dois modos; `variant` só ajusta classes e controles.
 */
@Component({
  selector: 'lectio-content-block',
  imports: [InlineText, TextBlock, CodeToolbar, CodeListing],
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

  protected readonly selection = inject(BlockSelection);
  protected readonly code = inject(CodeViewStore);
  private readonly annotations = inject(AnnotationsStore);
  private readonly toast = inject(ToastStore);
  /** Só existe em blocos de código; seleciona o trecho quando a cópia falha. */
  private readonly listing = viewChild(CodeListing);

  protected readonly tones = TONES;
  protected readonly docs = computed(() => this.variant() === 'docs');
  protected readonly annotation = computed(() => this.annotations.get(this.block().id));
  protected readonly highlightable = computed(() => {
    const type = this.block().type;
    return type === 'paragraph' || type === 'list' || type === 'callout';
  });
  protected readonly codeTitle = computed(() => {
    const b = this.block();
    return this.docs() ? ((b.codeTitle || b.language) ?? '') : b.language || 'code';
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

  protected toggleWrap(e: Event): void {
    e.stopPropagation();
    this.code.toggleWrap();
  }

  protected copy(e: Event): void {
    e.stopPropagation();
    void this.code.copy(this.block(), () => this.listing()?.selectAll());
  }

  protected expand(e: Event): void {
    e.stopPropagation();
    this.code.expand(this.block());
  }
}
