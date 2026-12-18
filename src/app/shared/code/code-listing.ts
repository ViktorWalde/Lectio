import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  viewChild,
} from '@angular/core';

import { highlightCode } from '../../core/code/highlight';
import { selectContents } from '../../platform/clipboard';

/**
 * Código com numeração de linhas e cores por tipo de token (palavra-chave, tipo, texto...);
 * `wrap` quebra linhas longas em vez de rolar. Linguagem desconhecida fica sem cor.
 */
@Component({
  selector: 'lectio-code-listing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './code-listing.html',
  styleUrl: './code-listing.css',
})
export class CodeListing {
  readonly code = input<string | undefined>('');
  readonly language = input<string | undefined>(undefined);
  readonly wrap = input(true);
  readonly compact = input(false);

  protected readonly lines = computed(() => highlightCode(this.code() ?? '', this.language()));
  private readonly pre = viewChild.required<ElementRef<HTMLElement>>('pre');

  /** Seleciona o código na tela: o plano C da cópia, para o usuário usar Ctrl+C. */
  selectAll(): void {
    selectContents(this.pre().nativeElement);
  }
}
