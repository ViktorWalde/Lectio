import { GlossaryEntry, LearningTrack, Work, WorkSummary } from '../models';
import { ContentSource, WorkNotFoundError } from './content-source';

/** Conteúdo completo de uma vez: acervo de demonstração, testes ou um JSON gerado pelo pipeline. */
export interface StaticContent {
  readonly works: readonly Work[];
  readonly glossary: Readonly<Record<string, GlossaryEntry>>;
  readonly tracks: readonly LearningTrack[];
}

/** Ficha da obra para o manifesto: tudo menos o texto, mais o tempo total de leitura. */
export function summarizeWork({ sections, ...meta }: Work): WorkSummary {
  return { ...meta, estimatedMin: sections.reduce((acc, s) => acc + s.estimatedMin, 0) };
}

/**
 * ContentSource sobre um conteúdo completo, buscado uma vez só e só quando pedido: `load` pode
 * ser um `import()` preguiçoso, que tira o acervo do bundle inicial. Se a busca falhar, a
 * próxima consulta tenta de novo.
 */
export function staticContentSource(
  load: () => StaticContent | Promise<StaticContent>,
): ContentSource {
  let content: Promise<StaticContent> | undefined;
  const get = () =>
    (content ??= Promise.resolve()
      .then(load)
      .catch((err: unknown) => {
        content = undefined;
        throw err;
      }));

  return {
    async loadCatalog() {
      const { works, glossary, tracks } = await get();
      return { works: works.map(summarizeWork), glossary, tracks };
    },
    async loadWork(workId) {
      const work = (await get()).works.find((w) => w.id === workId);
      if (!work) throw new WorkNotFoundError(workId);
      return work;
    },
  };
}
