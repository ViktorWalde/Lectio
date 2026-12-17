import { GlossaryEntry, LearningTrack, Work } from '../models';

/**
 * Origem de todo o conteúdo exibido pelo Lectio.
 *
 * Hoje é o acervo de demonstração estático (core/data). O destino é a documentação técnica
 * oficial indexada por um pipeline de ingestão: basta outra implementação desta interface,
 * registrada no token CONTENT_SOURCE (state/library-store.ts) — nenhum componente muda.
 */
export interface ContentSource {
  readonly works: readonly Work[];
  readonly glossary: Readonly<Record<string, GlossaryEntry>>;
  readonly tracks: readonly LearningTrack[];
}
