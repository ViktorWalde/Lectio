import { LearningTrack, Work, WorkSummary } from '../models';
import { summarizeWork } from './static-source';

/** Uma obra no manifesto do acervo publicado: a ficha e o arquivo com o texto. */
export interface ManifestEntry extends WorkSummary {
  /** Caminho do arquivo da obra, relativo à pasta do manifesto (public/content/). */
  readonly file: string;
}

/** public/content/manifest.json: as fichas das obras geradas pelo pipeline (docs/09). */
export interface ContentManifest {
  readonly works: readonly ManifestEntry[];
  /** Trilhas guiadas das obras geradas (a da série da linguagem C). */
  readonly tracks?: readonly LearningTrack[];
}

/** Pasta do acervo publicado, relativa ao <base href> do app. */
export const CONTENT_DIR = 'content/';
export const MANIFEST_FILE = 'manifest.json';

/** O que uma ingestão grava no manifesto. */
export interface ManifestUpdate {
  readonly works: readonly { readonly work: Work; readonly file: string }[];
  readonly tracks?: readonly LearningTrack[];
  /** Fichas que saem antes: os volumes de uma série refeita, ids que deixaram de existir. */
  readonly replaces?: (entry: ManifestEntry) => boolean;
}

/**
 * Põe as fichas no manifesto, trocando as de mesmo id (e as que `replaces` aponta), e as
 * trilhas, trocando as de mesmo id. Fichas em ordem de série e volume, depois de id: rodar a
 * ingestão de novo grava o mesmo arquivo.
 */
export function updateManifest(
  manifest: ContentManifest | undefined,
  update: ManifestUpdate,
): ContentManifest {
  const ids = new Set(update.works.map(({ work }) => work.id));
  const stale = (w: ManifestEntry) => ids.has(w.id) || !!update.replaces?.(w);
  const others = (manifest?.works ?? []).filter((w) => !stale(w));
  const fresh = update.works.map(({ work, file }) => ({ ...summarizeWork(work), file }));
  const works = [...others, ...fresh].sort(byShelfOrder);
  const trackIds = new Set((update.tracks ?? []).map((t) => t.id));
  const tracks = [
    ...(manifest?.tracks ?? []).filter((t) => !trackIds.has(t.id)),
    ...(update.tracks ?? []),
  ];
  return tracks.length > 0 ? { works, tracks } : { works };
}

const shelfKey = (w: ManifestEntry): string =>
  w.series ? `${w.series.id}\u0000${String(w.series.volume).padStart(4, '0')}` : w.id;

const byShelfOrder = (a: ManifestEntry, b: ManifestEntry): number =>
  shelfKey(a).localeCompare(shelfKey(b)) || a.id.localeCompare(b.id);

/** Confere a forma do manifesto baixado; o texto de cada obra é conferido ao abrir. */
export function parseManifest(value: unknown): ContentManifest {
  const { works, tracks } = (value ?? {}) as Partial<ContentManifest>;
  const tracksOk = tracks === undefined || (Array.isArray(tracks) && tracks.every(isTrack));
  if (!Array.isArray(works) || !works.every(isEntry) || !tracksOk) {
    throw new Error('Manifesto do acervo inválido');
  }
  return tracks ? { works, tracks } : { works };
}

function isEntry(value: unknown): value is ManifestEntry {
  const entry = value as Partial<ManifestEntry> | null;
  return typeof entry?.id === 'string' && typeof entry.file === 'string';
}

function isTrack(value: unknown): value is LearningTrack {
  const track = value as Partial<LearningTrack> | null;
  return typeof track?.id === 'string' && Array.isArray(track.steps);
}
