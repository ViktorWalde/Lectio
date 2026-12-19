import { GlossaryEntry, LearningTrack, Work, WorkSummary } from '../models';

/** Manifesto do acervo: pequeno, carregado na partida. Traz as fichas das obras, sem o texto. */
export interface ContentCatalog {
  readonly works: readonly WorkSummary[];
  readonly glossary: Readonly<Record<string, GlossaryEntry>>;
  readonly tracks: readonly LearningTrack[];
}

/**
 * Origem de todo o conteúdo exibido pelo Lectiolume. É assíncrona: o manifesto chega na partida e
 * cada obra só quando é aberta, então o bundle não cresce com o acervo.
 *
 * Hoje é o acervo de demonstração (core/data). O destino é a documentação técnica oficial
 * indexada por um pipeline de ingestão: basta outra implementação desta interface, registrada
 * no token CONTENT_SOURCE (state/library-store.ts) — nenhum componente muda.
 */
export interface ContentSource {
  loadCatalog(): Promise<ContentCatalog>;
  /**
   * Obra completa. Com `language`, a edição nesse idioma, se a obra tiver uma; senão, a edição
   * padrão. Rejeita com WorkNotFoundError se o id não existe no acervo.
   */
  loadWork(workId: string, language?: string): Promise<Work>;
}

/** A obra pedida não existe: o leitor mostra "não encontrada" em vez de abrir outra no lugar. */
export class WorkNotFoundError extends Error {
  constructor(readonly workId: string) {
    super(`Obra não encontrada: ${workId}`);
    this.name = 'WorkNotFoundError';
  }
}
