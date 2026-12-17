import { Injectable, computed, inject, signal } from '@angular/core';

import { AppView } from '../core/models';
import { LibraryStore } from './library-store';

/** Pedido de rolagem para o leitor em Modo Documentação, atendido após o próximo render. */
export type ScrollRequest =
  | { readonly kind: 'restore' }
  | { readonly kind: 'section'; readonly sectionId: string }
  | { readonly kind: 'block'; readonly blockId: string };

/** Onde o usuário está: tela, obra e seção abertas. Fluxos ficam em ReaderSession. */
@Injectable({ providedIn: 'root' })
export class NavigationStore {
  private readonly library = inject(LibraryStore);

  readonly view = signal<AppView>('home');
  readonly workId = signal(this.library.works[0].id);
  readonly sectionId = signal(this.library.works[0].sections[0].id);
  readonly scrollRequest = signal<ScrollRequest | null>(null);

  readonly currentWork = computed(
    () => this.library.findWork(this.workId()) ?? this.library.works[0],
  );
  readonly inReader = computed(() => this.view() === 'reader');
}
