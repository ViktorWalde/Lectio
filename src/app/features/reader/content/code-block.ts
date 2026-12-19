import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';

import { ContentBlock } from '../../../core/models';
import { canRun, compilerExplorerUrl } from '../../../core/reader/compiler-explorer';
import { CodeListing } from '../../../shared/code/code-listing';
import { CodeToolbar } from '../../../shared/code/code-toolbar';
import { CodeViewStore } from '../../../state/code-view-store';

/**
 * Bloco de código com a barra de ações: quebra de linha, copiar, expandir (modo Livro) e, se
 * o exemplo é um programa completo, executar no Compiler Explorer.
 */
@Component({
  selector: 'lectio-code-block',
  imports: [CodeToolbar, CodeListing],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './code-block.html',
  styleUrl: './code-block.css',
})
export class CodeBlock {
  readonly block = input.required<ContentBlock>();
  readonly docs = input(true);

  protected readonly code = inject(CodeViewStore);
  /** Seleciona o trecho quando a cópia falha. */
  private readonly listing = viewChild(CodeListing);

  protected readonly title = computed(() => {
    const b = this.block();
    return this.docs() ? ((b.codeTitle || b.language) ?? '') : b.language || 'code';
  });

  /** Montado só para o exemplo executável; o código só sai do app se alguém tocar no link. */
  protected readonly runUrl = computed(() => {
    const b = this.block();
    const runnable = b.runnable && b.codeContent && canRun(b.language);
    return runnable ? compilerExplorerUrl(b.codeContent ?? '', b.language ?? '', b.runWith) : null;
  });

  protected copy(): void {
    void this.code.copy(this.block(), () => this.listing()?.selectAll());
  }
}
