import { Injectable, signal } from '@angular/core';

/**
 * Bloco cuja barra de grifo foi revelada por toque (no desktop, o hover já revela).
 * Escopo de componente: cada leitor (Documentação, Livro) fornece a sua instância.
 */
@Injectable()
export class BlockSelection {
  readonly active = signal<string | null>(null);

  toggle(blockId: string): void {
    this.active.update((current) => (current === blockId ? null : blockId));
  }
}
