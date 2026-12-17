import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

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
  /** Âncora para o fallback de cópia (seleção manual do trecho). */
  readonly codeId = input<string | null>(null);
  readonly compact = input(false);

  protected readonly lines = computed(() => (this.code() ?? '').split('\n'));
}
