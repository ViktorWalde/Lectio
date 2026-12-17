import { Injectable, computed, inject, resource, signal } from '@angular/core';

import { WorkNotFoundError } from '../core/content/content-source';
import { AppView } from '../core/models';
import { LibraryStore } from './library-store';

/** Pedido de rolagem para o leitor em Modo Documentação, atendido após o próximo render. */
export type ScrollRequest =
  | { readonly kind: 'restore' }
  | { readonly kind: 'section'; readonly sectionId: string; readonly smooth: boolean }
  | { readonly kind: 'block'; readonly blockId: string; readonly smooth: boolean };

/** Situação do texto da obra aberta. `missing`: o id não existe no acervo. */
export type WorkStatus = 'idle' | 'loading' | 'ready' | 'missing' | 'error';

/**
 * Onde o usuário está: tela, obra e seção abertas. A tela espelha a URL (quem a atualiza é
 * ReaderRouting); o texto da obra é carregado sob demanda a partir de `workId`.
 * Fluxos ficam em ReaderSession e ReaderPlacement.
 */
@Injectable({ providedIn: 'root' })
export class NavigationStore {
  private readonly library = inject(LibraryStore);
  private readonly viewState = signal<AppView>('home');

  readonly view = this.viewState.asReadonly();
  /**
   * Obra atual: a aberta no leitor, que continua valendo fora dele. Antes de abrir alguma,
   * a última lida (ReaderRouting); null se nada foi lido.
   */
  readonly workId = signal<string | null>(null);
  /** Seção em que o leitor está; null enquanto o texto da obra não chegou. */
  readonly sectionId = signal<string | null>(null);
  readonly scrollRequest = signal<ScrollRequest | null>(null);

  private readonly work = resource({
    params: () => this.workId() ?? undefined,
    loader: ({ params }) => this.library.loadWork(params),
  });
  /** Texto da obra aberta; undefined enquanto carrega, se falhou ou se nenhuma foi aberta. */
  readonly currentWork = computed(() => (this.work.hasValue() ? this.work.value() : undefined));
  readonly workStatus = computed<WorkStatus>(() => {
    if (this.currentWork()) return 'ready';
    const status = this.work.status();
    if (status !== 'error') return status === 'idle' ? 'idle' : 'loading';
    return this.work.error() instanceof WorkNotFoundError ? 'missing' : 'error';
  });
  /** Título disponível antes do texto chegar (vem da ficha no manifesto). */
  readonly workTitle = computed(() => {
    const id = this.workId();
    return this.currentWork()?.title ?? (id ? this.library.findWork(id)?.title : '') ?? '';
  });
  readonly inReader = computed(() => this.view() === 'reader');

  /** Chamado por ReaderRouting quando uma navegação termina. */
  showView(view: AppView): void {
    this.viewState.set(view);
  }

  retryWork(): void {
    this.work.reload();
  }
}
