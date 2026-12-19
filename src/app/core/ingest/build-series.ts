import { LearningTrack, Work } from '../models';
import { isAuthored } from './guide';
import {
  addStats,
  emptyLinkStats,
  LinkContext,
  linkProblems,
  LinkStats,
  resolveSectionLinks,
} from './links';
import {
  draftSeries,
  joinedHeadingId,
  SeriesInput,
  seriesPages,
  seriesPlaces,
  seriesTrack,
} from './series';

/** O que a ingestão sabe dos arquivos e do site para resolver os links (tools/ingest). */
export type SiteLinks = Omit<LinkContext, 'places' | 'blockIds'>;

export interface BuiltSeries {
  readonly works: Work[];
  readonly track: LearningTrack;
  /** Problemas que impedem publicar: página sem volume, cartão faltando, link quebrado. */
  readonly problems: string[];
  readonly links: LinkStats;
}

/**
 * Monta a série inteira: resolve os links de cada página (com o caminho dela, antes de juntar
 * páginas), divide em volumes com a apresentação e os exercícios, resolve os links do guia e
 * confere que todo link interno chega a um bloco que existe.
 */
export function buildSeries(input: SeriesInput, site: SiteLinks): BuiltSeries {
  const places = seriesPlaces(input);
  const pages = seriesPages(input);
  const blockIds = new Set(pages.flatMap((p) => p.section.blocks.map((b) => b.id)));
  const merged = pages.filter((p) => input.spec.merges?.[p.path]);
  for (const page of merged) blockIds.add(joinedHeadingId(page.section));
  const ctx: LinkContext = { ...site, places, blockIds };

  const links = emptyLinkStats();
  for (const { path, section } of pages) {
    const workId = places.get(path)?.workId ?? '';
    addStats(links, resolveSectionLinks(section, workId, path, ctx));
  }
  const draft = draftSeries(input);
  for (const work of draft.works) {
    for (const section of work.sections.filter(isAuthored)) {
      addStats(links, resolveSectionLinks(section, work.id, '', ctx));
    }
  }
  return {
    works: draft.works,
    track: seriesTrack(input.spec, input.guides),
    problems: [...draft.problems, ...linkProblems(draft.works)],
    links,
  };
}
