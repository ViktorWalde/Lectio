import { ContentSource, WorkNotFoundError } from './content-source';

/**
 * Várias fontes como uma só: o manifesto junta as obras, trilhas e verbetes de todas, na
 * ordem dada, e cada obra vem da primeira fonte que a tem. Se uma fonte falha, a consulta
 * falha (a estante mostra o erro e "tentar de novo").
 */
export function combineSources(sources: readonly ContentSource[]): ContentSource {
  return {
    async loadCatalog() {
      const parts = await Promise.all(sources.map((s) => s.loadCatalog()));
      return {
        works: parts.flatMap((p) => p.works),
        glossary: Object.assign({}, ...parts.map((p) => p.glossary)),
        tracks: parts.flatMap((p) => p.tracks),
      };
    },
    async loadWork(workId, language) {
      for (const source of sources) {
        try {
          return await source.loadWork(workId, language);
        } catch (err) {
          if (!(err instanceof WorkNotFoundError)) throw err;
        }
      }
      throw new WorkNotFoundError(workId);
    },
  };
}
