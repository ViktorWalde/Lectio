import { Work } from '../models';
import { ContentSource, WorkNotFoundError } from './content-source';
import { CONTENT_DIR, ContentManifest, MANIFEST_FILE, parseManifest } from './manifest';

/** Lê um JSON publicado junto do app; o caminho é relativo ao <base href>. */
export type FetchJson = (path: string) => Promise<unknown>;

/**
 * Acervo gerado pelo pipeline (public/content/): o manifesto na partida e cada obra num
 * arquivo, baixado só quando ela é aberta; uma obra com edições tem um arquivo por idioma.
 * Um download que falha é tentado de novo na próxima consulta.
 */
export function publishedSource(fetchJson: FetchJson): ContentSource {
  const manifest = retrying(async () =>
    parseManifest(await fetchJson(CONTENT_DIR + MANIFEST_FILE)),
  );
  const works = new Map<string, () => Promise<Work>>();

  const workLoader = (entry: ContentManifest['works'][number], file: string) =>
    retrying(async () => {
      const work = (await fetchJson(CONTENT_DIR + file)) as Work | null;
      if (work?.id !== entry.id || !Array.isArray(work.sections)) {
        throw new Error(`Arquivo da obra ${entry.id} inválido`);
      }
      return work;
    });

  return {
    async loadCatalog() {
      const { works: entries, tracks = [] } = await manifest();
      return {
        works: entries.map(({ file: _file, ...summary }) => summary),
        glossary: {},
        tracks: [...tracks],
      };
    },
    async loadWork(workId, language) {
      const entry = (await manifest()).works.find((w) => w.id === workId);
      if (!entry) throw new WorkNotFoundError(workId);
      const edition = language ? entry.editions?.find((e) => e.language === language) : undefined;
      const file = edition?.file ?? entry.file;
      let load = works.get(file);
      if (!load) works.set(file, (load = workLoader(entry, file)));
      return load();
    },
  };
}

/** Promessa guardada depois da primeira chamada; se ela falhar, a próxima chamada busca de novo. */
function retrying<T>(load: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return () =>
    (pending ??= load().catch((err: unknown) => {
      pending = undefined;
      throw err;
    }));
}
