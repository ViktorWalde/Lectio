import { ContentBlock, SegmentLink, Section, Work } from '../models';
import { anchorId } from './block-sink';
import { resolveLink, sectionIdFor } from './scope';

/** Onde uma página do arquivo foi parar no acervo. */
export interface PagePlace {
  readonly workId: string;
  readonly sectionId: string;
  /** Página juntada a outra: o subtítulo que a abre. */
  readonly blockId?: string;
}

export interface LinkContext {
  /** Páginas publicadas, pelo caminho oficial. */
  readonly places: ReadonlyMap<string, PagePlace>;
  /** Caminho oficial (um redirecionamento vira o destino). */
  readonly canonical: (path: string) => string;
  /** Página que só aponta para outra (a de uma palavra-chave): a página de destino. */
  readonly alias: (path: string) => string | null;
  /** Ids de todos os blocos publicados, para conferir a âncora do link. */
  readonly blockIds: ReadonlySet<string>;
  /** Endereço do site que corresponde à raiz do arquivo. */
  readonly siteBase: string;
}

export interface LinkStats {
  internal: number;
  external: number;
  dropped: number;
}

export const emptyLinkStats = (): LinkStats => ({ internal: 0, external: 0, dropped: 0 });

/**
 * Destino de um `href` do arquivo, visto da página `from`: um trecho do acervo, se a página foi
 * publicada (com o bloco da âncora, se ele existe); senão, a página no site da fonte. null para
 * o que não é página (imagem, `javascript:`).
 */
export function linkTarget(href: string, from: string, ctx: LinkContext): SegmentLink | null {
  if (/^https?:\/\//i.test(href)) return { url: href };
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) return null;
  const [pathPart, fragment] = splitHash(href);
  const path = pathPart ? resolveLink(from, pathPart) : from;
  if (!path?.endsWith('.html')) return null;
  return placeOf(path, fragment, ctx) ?? { url: siteUrl(ctx.siteBase, path, fragment) };
}

function placeOf(path: string, fragment: string, ctx: LinkContext): SegmentLink | null {
  const direct = ctx.canonical(path);
  const page = ctx.places.has(direct) ? direct : ctx.alias(direct);
  const place = page ? ctx.places.get(page) : undefined;
  if (!page || !place) return null;
  const anchored = fragment ? `${sectionIdFor(page)}.${anchorId(fragment)}.0` : null;
  const blockId = anchored && ctx.blockIds.has(anchored) ? anchored : place.blockId;
  const link: SegmentLink = { workId: place.workId, sectionId: place.sectionId };
  if (blockId) link.blockId = blockId;
  return link;
}

function splitHash(href: string): [string, string] {
  const at = href.indexOf('#');
  if (at < 0) return [href.split('?')[0], ''];
  return [href.slice(0, at).split('?')[0], safeDecode(href.slice(at + 1))];
}

function safeDecode(fragment: string): string {
  try {
    return decodeURIComponent(fragment);
  } catch {
    return fragment;
  }
}

const siteUrl = (base: string, path: string, fragment: string): string =>
  base + path.replace(/\.html$/, '') + (fragment ? `#${fragment}` : '');

/** O que leva um link: um segmento de texto, um cartão, o "rever o assunto" de um exercício. */
type LinkHolder = { link?: SegmentLink };

/** Tudo num bloco que pode levar link. */
export function linkHolders(block: ContentBlock): LinkHolder[] {
  const quiz = block.quiz;
  const quizParts = quiz
    ? [
        ...quiz.prompt,
        ...quiz.options.flat(),
        ...quiz.explanation,
        ...(quiz.review ? [quiz.review] : []),
      ]
    : [];
  return [
    ...(block.segments ?? []),
    ...(block.listItems ?? []).flat(),
    ...(block.cards ?? []),
    ...quizParts,
  ];
}

/**
 * Troca o `href` guardado na conversão (inlineSegments, authoredSegments) pelo destino final,
 * em todos os blocos da seção. Link para a própria seção, sem âncora, sai: não leva a lugar
 * nenhum. `from` é o caminho da página de origem ('' no texto do guia).
 */
export function resolveSectionLinks(
  section: Section,
  workId: string,
  from: string,
  ctx: LinkContext,
): LinkStats {
  const stats = emptyLinkStats();
  const pointless = (target: SegmentLink): boolean =>
    target.workId === workId && target.sectionId === section.id && !target.blockId;
  const fix = (holder: LinkHolder): void => {
    const href = holder.link?.url;
    if (href === undefined || holder.link?.workId) return;
    const target = linkTarget(href, from, ctx);
    if (!target || pointless(target)) {
      delete holder.link;
      stats.dropped++;
      return;
    }
    holder.link = target;
    stats[target.workId ? 'internal' : 'external']++;
  };
  for (const block of section.blocks) linkHolders(block).forEach(fix);
  return stats;
}

/** Links da série que não levam a lugar nenhum: obra, seção ou bloco que não existe. */
export function linkProblems(works: readonly Work[]): string[] {
  const sections = new Map(works.flatMap((w) => w.sections.map((s) => [`${w.id}/${s.id}`, s])));
  const blocks = works.flatMap((w) => w.sections.flatMap((s) => s.blocks));
  return blocks.flatMap((block) => blockLinkProblems(block, sections));
}

function blockLinkProblems(block: ContentBlock, sections: ReadonlyMap<string, Section>): string[] {
  const problems = linkHolders(block).map((h) => h.link && brokenLink(h.link, sections));
  const loose = (block.cards ?? []).filter((card) => !card.link).map(() => 'cartão sem destino');
  return [...problems, ...loose].filter((p): p is string => !!p).map((p) => `${block.id}: ${p}`);
}

function brokenLink(link: SegmentLink, sections: ReadonlyMap<string, Section>): string | null {
  if (!link.workId) return link.url ? null : 'link vazio';
  const section = sections.get(`${link.workId}/${link.sectionId}`);
  if (!section) return `link para seção inexistente: ${link.workId}/${link.sectionId}`;
  if (link.blockId && !section.blocks.some((b) => b.id === link.blockId)) {
    return `link para bloco inexistente: ${link.blockId}`;
  }
  return null;
}

export function addStats(into: LinkStats, more: LinkStats): void {
  into.internal += more.internal;
  into.external += more.external;
  into.dropped += more.dropped;
}
