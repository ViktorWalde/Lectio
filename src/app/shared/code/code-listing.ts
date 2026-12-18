import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  viewChild,
} from '@angular/core';

import { selectContents } from '../../platform/clipboard';

/** Código com numeração de linhas; `wrap` quebra linhas longas em vez de rolar. */
@Component({
  selector: 'lectio-code-listing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './code-listing.html',
  styleUrl: './code-listing.css',
})
export class CodeListing {
  readonly code = input<string | undefined>('');
  readonly wrap = input(true);
  readonly compact = input(false);

  protected readonly lines = computed(() => (this.code() ?? '').split('\n'));
  private readonly pre = viewChild.required<ElementRef<HTMLElement>>('pre');

  /** Seleciona o código na tela: o plano C da cópia, para o usuário usar Ctrl+C. */
  selectAll(): void {
    selectContents(this.pre().nativeElement);
  }
}
