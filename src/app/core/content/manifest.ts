import { Work, WorkSummary } from '../models';
import { summarizeWork } from './static-source';

/** Uma obra no manifesto do acervo publicado: a ficha e o arquivo com o texto. */
export interface ManifestEntry extends WorkSummary {
  /** Caminho do arquivo da obra, relativo à pasta do manifesto (public/content/). */
  readonly file: string;
}

/** public/content/manifest.json: as fichas das obras geradas pelo pipeline (docs/09). */
export interface ContentManifest {
  readonly works: readonly ManifestEntry[];
}

/** Pasta do acervo publicado, relativa ao <base href> do app. */
export const CONTENT_DIR = 'content/';
export const MANIFEST_FILE = 'manifest.json';

/**
 * Põe a ficha da obra no manifesto, trocando a anterior de mesmo id. As fichas ficam em
 * ordem de id: rodar a ingestão de novo grava o mesmo arquivo.
 */
export function upsertManifest(
  manifest: ContentManifest | undefined,
  work: Work,
  file: string,
): ContentManifest {
  const others = (manifest?.works ?? []).filter((w) => w.id !== work.id);
  const works = [...others, { ...summarizeWork(work), file }];
  return { works: works.sort((a, b) => a.id.localeCompare(b.id)) };
}

/** Confere a forma do manifesto baixado; o texto de cada obra é conferido ao abrir. */
export function parseManifest(value: unknown): ContentManifest {
  const works = (value as Partial<ContentManifest> | null)?.works;
  if (!Array.isArray(works) || !works.every(isEntry)) {
    throw new Error('Manifesto do acervo inválido');
  }
  return { works };
}

function isEntry(value: unknown): value is ManifestEntry {
  const entry = value as Partial<ManifestEntry> | null;
  return typeof entry?.id === 'string' && typeof entry.file === 'string';
}
