import { Injectable, computed, inject, linkedSignal, resource, signal } from '@angular/core';

import { WorkNotFoundError } from '../core/content/content-source';
import { AppView, Work } from '../core/models';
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
  private readonly workIdState = signal<string | null>(null);
  readonly workId = this.workIdState.asReadonly();
  /** Seção em que o leitor está; null enquanto o texto da obra não chegou. */
  private readonly sectionIdState = signal<string | null>(null);
  readonly sectionId = this.sectionIdState.asReadonly();
  /** Rolagem pedida ao leitor em Documentação; ele a atende e a apaga (clearScrollRequest). */
  private readonly scrollRequestState = signal<ScrollRequest | null>(null);
  readonly scrollRequest = this.scrollRequestState.asReadonly();

  /**
   * Idioma escolhido para as obras com edições (a tradução e o original), enquanto o app está
   * aberto: vale para o volume seguinte da série também. null: a edição padrão de cada obra.
   */
  private readonly editionState = signal<string | null>(null);
  readonly edition = this.editionState.asReadonly();

  /** O que carregar: a obra atual e, se ela tem uma edição no idioma escolhido, esse idioma. */
  private readonly workRequest = computed(
    () => {
      const id = this.workId();
      if (!id) return undefined;
      const language = this.editionState();
      const editions = this.library.findWork(id)?.editions ?? [];
      return language && editions.some((e) => e.language === language) ? { id, language } : { id };
    },
    { equal: (a, b) => a?.id === b?.id && a?.language === b?.language },
  );
  private readonly work = resource({
    params: () => this.workRequest(),
    loader: ({ params }) => this.library.loadWork(params.id, params.language),
  });
  /**
   * Ao trocar de edição, a anterior fica na tela até a nova chegar, e fica também se a nova
   * não chegar: o leitor não some nem perde a rolagem. Trocar de obra não guarda nada.
   */
  private readonly shownWork = linkedSignal<
    { readonly id: string | null; readonly waiting: boolean; readonly work: Work | undefined },
    Work | undefined
  >({
    source: () => ({
      id: this.workId(),
      waiting: this.work.isLoading() || this.work.status() === 'error',
      work: this.work.hasValue() ? this.work.value() : undefined,
    }),
    computation: ({ id, waiting, work }, previous) =>
      work ?? (waiting && previous?.value?.id === id ? previous.value : undefined),
  });
  /** Texto da obra aberta; undefined enquanto carrega, se falhou ou se nenhuma foi aberta. */
  readonly currentWork = this.shownWork.asReadonly();
  /** Uma edição nova está a caminho; a tela mostra a anterior. */
  readonly editionLoading = computed(() => this.work.isLoading() && !!this.currentWork());
  /**
   * A edição pedida não chegou (rede, arquivo): a tela segue com a anterior, e o idioma pedido
   * fica aqui até ReaderTranslation avisar e voltar a escolha para a edição da tela.
   */
  readonly editionFailed = computed(() => {
    const shown = this.currentWork();
    const asked = this.workRequest()?.language;
    return this.work.status() === 'error' && shown && asked && asked !== shown.language
      ? asked
      : null;
  });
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

  /** Troca a obra atual. Trocar de obra zera a seção até o texto novo chegar. */
  selectWork(workId: string | null): void {
    if (workId === this.workId()) return;
    this.workIdState.set(workId);
    this.sectionIdState.set(null);
  }

  /** Escolhe o idioma das obras com edições; null volta à edição padrão. */
  chooseEdition(language: string | null): void {
    this.editionState.set(language);
  }

  /** O leitor chegou a esta seção (rolando, virando a página ou indo a um destino). */
  setSection(sectionId: string | null): void {
    this.sectionIdState.set(sectionId);
  }

  requestScroll(request: ScrollRequest): void {
    this.scrollRequestState.set(request);
  }

  clearScrollRequest(): void {
    this.scrollRequestState.set(null);
  }

  retryWork(): void {
    this.work.reload();
  }
}
