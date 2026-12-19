import { LearningTrack, Section, TrackTier, Work, WorkMeta } from '../models';
import { exercisesId, exercisesSection, presentationId, presentationSection } from './guide';
import { guideProblems } from './guide-checks';
import { GUIDE_TEXT } from './guide-text';
import type { GuideLanguage, VolumeGuide, VolumePage } from './guide';
import { PagePlace } from './links';
import { VolumeRules } from './volumes';

/** Como uma obra vira uma série de volumes por assunto (docs/11, § 10). */
export interface SeriesSpec extends VolumeRules {
  readonly id: string;
  /** Nome da série em cada idioma das edições. */
  readonly title: Readonly<Record<GuideLanguage, string>>;
  /** Páginas que não entram (o índice da fonte: os volumes e a trilha fazem esse papel). */
  readonly drop?: readonly string[];
  /** Página quase vazia → página onde ela entra, como uma parte no fim. */
  readonly merges?: Readonly<Record<string, string>>;
  /** Pastas de páginas que só apontam para outra (as das palavras-chave). */
  readonly aliasDirs?: readonly string[];
}

export interface SeriesInput {
  readonly spec: SeriesSpec;
  /** Idioma da edição que se monta: o do guia, da ficha e do texto fixo. */
  readonly language: GuideLanguage;
  readonly guides: readonly VolumeGuide[];
  /** A ficha comum aos volumes (autor, licença, crédito…), no idioma da edição. */
  readonly meta: WorkMeta;
  /** As páginas convertidas, na ordem de leitura. */
  readonly pages: readonly VolumePage[];
  /** Volume (key) de cada página: assignVolumes(). */
  readonly assigned: ReadonlyMap<string, string>;
  /** Linguagem do código dos exercícios. */
  readonly codeLanguage: string;
}

export const volumeWorkId = (spec: SeriesSpec, key: string): string => `${spec.id}-${key}`;

/** Id do subtítulo que abre, na página de destino, uma página juntada (`merges`). */
export const joinedHeadingId = (section: Section): string => `${section.id}.titulo.0`;

/** As páginas que entram na série: sem as de `drop`. */
export const seriesPages = (input: SeriesInput): VolumePage[] =>
  input.pages.filter((p) => !input.spec.drop?.includes(p.path));

/**
 * Onde cada página vai parar: o volume, a seção e, se foi juntada a outra, o subtítulo que a
 * abre. Página sem volume fica de fora (draftSeries reclama).
 */
export function seriesPlaces(input: SeriesInput): Map<string, PagePlace> {
  const places = new Map<string, PagePlace>();
  const sectionOf = new Map(input.pages.map((p) => [p.path, p.section]));
  for (const { path, section } of seriesPages(input)) {
    const into = input.spec.merges?.[path];
    const target = into ? sectionOf.get(into) : section;
    const key = input.assigned.get(into ?? path);
    if (!target || !key) continue;
    const place: PagePlace = { workId: volumeWorkId(input.spec, key), sectionId: target.id };
    places.set(path, into ? { ...place, blockId: joinedHeadingId(section) } : place);
  }
  return places;
}

/** Divide as páginas nos volumes e põe em cada um a apresentação e os exercícios. */
export function draftSeries(input: SeriesInput): { works: Work[]; problems: string[] } {
  const { spec, guides } = input;
  const pages = joinPages(seriesPages(input), spec.merges ?? {});
  const problems = pages
    .filter((p) => !input.assigned.has(p.path))
    .map((p) => `página sem volume: ${p.path}`);
  const works = spec.volumes.map((volume, i) => {
    const guide = guides.find((g) => g.key === volume.key);
    if (!guide) throw new Error(`volume sem guia: ${volume.key}`);
    const own = pages.filter((p) => input.assigned.get(p.path) === volume.key);
    problems.push(
      ...guideProblems(
        guide,
        own.map((p) => p.path),
      ),
    );
    const next = guides.find((g) => g.key === spec.volumes[i + 1]?.key);
    return volumeWork(input, guide, own, { index: i, next });
  });
  return { works, problems };
}

function volumeWork(
  input: SeriesInput,
  guide: VolumeGuide,
  own: readonly VolumePage[],
  at: { index: number; next?: VolumeGuide },
): Work {
  const { spec, meta } = input;
  const nextLink = at.next && {
    title: at.next.title,
    link: { workId: volumeWorkId(spec, at.next.key), sectionId: presentationId(at.next.key) },
  };
  const workId = volumeWorkId(spec, guide.key);
  const trail = { exercises: { workId, sectionId: exercisesId(guide.key) }, next: nextLink };
  const sections = [
    presentationSection(guide, own, trail, input.language),
    ...own.map((p) => p.section),
    exercisesSection(guide, input.codeLanguage, input.language),
  ].map((section, n) => ({ ...section, order: n + 1 }));
  const volumes = spec.volumes.length;
  const title = spec.title[input.language];
  return {
    ...meta,
    id: workId,
    slug: workId,
    title: guide.title,
    subtitle: GUIDE_TEXT[input.language].volume(title, at.index + 1, volumes),
    summary: guide.summary,
    series: { id: spec.id, title, volume: at.index + 1, volumes },
    sections,
  };
}

/**
 * Junta cada página de `merges` no fim da página de destino (antes das partes de referência),
 * aberta por um subtítulo com o título dela. Os ids dos blocos continuam os da página
 * original: um link para uma âncora dela continua achando o bloco.
 */
export function joinPages(
  pages: readonly VolumePage[],
  merges: Readonly<Record<string, string>>,
): VolumePage[] {
  const byPath = new Map(pages.map((p) => [p.path, { ...p, section: { ...p.section } }]));
  for (const [path, into] of Object.entries(merges)) {
    const from = byPath.get(path);
    const target = byPath.get(into);
    if (!from || !target) throw new Error(`junção impossível: ${path} → ${into}`);
    const headingId = joinedHeadingId(from.section);
    const blocks = [...target.section.blocks];
    blocks.splice(
      tailStart(blocks),
      0,
      {
        id: headingId,
        type: 'heading',
        headingLevel: 3,
        segments: [{ text: from.section.title }],
      },
      ...from.section.blocks,
    );
    const estimatedMin = target.section.estimatedMin + from.section.estimatedMin;
    target.section = { ...target.section, blocks, estimatedMin };
    byPath.delete(path);
  }
  return pages.flatMap((p) => byPath.get(p.path) ?? []);
}

/**
 * Partes do fim de uma página do cppreference, que ficam depois do texto juntado. Achadas pela
 * âncora do subtítulo (o id do bloco), que é a mesma no original e na tradução.
 */
const TAIL_ANCHOR = /\.(See_also|References|Defect_reports|External_links)(_\d+)?\.0$/;

function tailStart(blocks: Section['blocks']): number {
  const at = blocks.findIndex((b) => b.type === 'heading' && TAIL_ANCHOR.test(b.id));
  return at < 0 ? blocks.length : at;
}

/** Trilha guiada da série: um passo por volume, da apresentação de cada um. */
export function seriesTrack(spec: SeriesSpec, guides: readonly VolumeGuide[]): LearningTrack {
  const tiers: TrackTier[] = ['1x', '2x', '4x'];
  const third = Math.ceil(spec.volumes.length / 3);
  return {
    id: `trilha-${spec.id}`,
    title: spec.title['pt-BR'],
    subtitle: 'Da base da linguagem ao pré-processador, um assunto por volume',
    level: 'Iniciante → Avançado',
    accent: 'sage',
    steps: spec.volumes.map(({ key }, i) => {
      const guide = guides.find((g) => g.key === key);
      return {
        workId: volumeWorkId(spec, key),
        sectionId: presentationId(key),
        linearOrder: i + 1,
        tier: tiers[Math.min(2, Math.floor(i / third))],
        label: `Volume ${i + 1}: ${guide?.title ?? key}`,
        objective: guide?.objective ?? '',
      };
    }),
  };
}
