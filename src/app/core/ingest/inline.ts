import { SegmentLink, TextSegment } from '../models';
import {
  ENDS_WITH_MARK,
  STARTS_WITH_MARK,
  collapseSpaces,
  hasClass,
  isBlockTag,
  isElement,
  isSkipped,
  isSuperscript,
  isText,
  spaceMarks,
  superscript,
  tagOf,
} from './dom';
import { GAP, Gaps } from './gaps';

/** Marcas de código no meio do texto: tags HTML e as classes do cppreference. */
const CODE_TAGS = new Set(['code', 'tt', 'kbd', 'samp']);
const CODE_CLASSES = ['t-c', 't-lc', 't-spar', 't-v', 't-cc', 't-dsc-see-tt', 'mw-geshi'];

const isCode = (el: Element): boolean => CODE_TAGS.has(tagOf(el)) || hasClass(el, ...CODE_CLASSES);

/**
 * Texto corrido de um trecho de HTML em segmentos: código no meio do texto vira segmento de
 * código e o resto vira texto. Negrito e itálico ficam só com o texto. O link guarda o `href`
 * como está no arquivo, em `link.url`: resolveLinks() o troca pelo destino no acervo ou no site.
 */
export function inlineSegments(nodes: Iterable<Node>, gaps: Gaps): TextSegment[] {
  const raw: TextSegment[] = [];
  for (const node of nodes) collect(node, raw, gaps);
  return tidy(raw);
}

function collect(node: Node, out: TextSegment[], gaps: Gaps): void {
  if (isText(node)) {
    out.push({ text: collapseSpaces(node.data) });
    return;
  }
  if (!isElement(node) || isSkipped(node)) return;
  const leaf = leafSegment(node);
  if (leaf) {
    out.push(leaf);
    return;
  }
  if (tagOf(node) === 'img') gaps.count(GAP.image);
  const gap = tagOf(node) === 'br' || isBlockTag(node) ? [{ text: ' ' }] : [];
  out.push(...gap);
  const start = out.length;
  for (const child of node.childNodes) collect(child, out, gaps);
  linkFrom(start, out, rawLink(node));
  out.push(...gap);
}

/** Elemento que vira um segmento só: código no meio do texto ou expoente. */
function leafSegment(el: Element): TextSegment | undefined {
  if (isCode(el)) return codeSegment(el);
  if (isSuperscript(el)) return { text: superscript(el.textContent ?? '') };
  return undefined;
}

/** O link vale para o que o elemento produziu; o de dentro vale mais (código com link). */
function linkFrom(start: number, out: TextSegment[], link: SegmentLink | undefined): void {
  if (link) for (let i = start; i < out.length; i++) out[i].link ??= link;
}

/** Código no meio do texto; `<span class="t-lc"><a>printf</a></span>` leva o link junto. */
export function codeSegment(el: Element): TextSegment {
  const anchor = tagOf(el) === 'a' ? el : el.querySelector('a[href]');
  const link = anchor ? rawLink(anchor) : undefined;
  const text = collapseSpaces(el.textContent ?? '');
  return link ? { text, code: true, link } : { text, code: true };
}

/**
 * O `href` de um link do wiki, ainda relativo à página. Link para página que não existe
 * (classe `new`, o "link vermelho" do MediaWiki) não conta.
 */
export function rawLink(el: Element): SegmentLink | undefined {
  if (tagOf(el) !== 'a' || hasClass(el, 'new')) return undefined;
  const href = el.getAttribute('href');
  return href ? { url: href } : undefined;
}

/**
 * Junta vizinhos do mesmo tipo e do mesmo link, tira espaços repetidos e os das pontas. O
 * espaço em volta de um trecho de código ou de um link fica no texto vizinho, para o código e
 * o sublinhado do link saírem limpos.
 */
export function tidy(raw: readonly TextSegment[]): TextSegment[] {
  const out: TextSegment[] = [];
  for (const seg of raw.flatMap(unpadLink)) {
    const text = seg.code ? seg.text.trim() : seg.text;
    if (!text) continue;
    const last = out.at(-1);
    if (last && !!last.code === !!seg.code && sameLink(last.link, seg.link)) last.text += text;
    else out.push(plain(seg, text));
  }
  for (const seg of out) if (!seg.code) seg.text = spaceMarks(seg.text).replace(/ {2,}/g, ' ');
  spaceMarksBetween(out);
  trimEdges(out);
  return out.filter((seg) => seg.text !== '');
}

/** A marca de versão no começo ou no fim de um trecho também se separa do trecho vizinho. */
function spaceMarksBetween(segments: TextSegment[]): void {
  segments.forEach((seg, i) => {
    if (seg.code) return;
    const before = segments[i - 1];
    const after = segments[i + 1];
    if (before && STARTS_WITH_MARK.test(seg.text) && !/[\s(]$/.test(before.text)) {
      seg.text = ` ${seg.text}`;
    }
    if (after && ENDS_WITH_MARK.test(seg.text) && /^[\p{L}\p{N}_(]/u.test(after.text)) {
      seg.text = `${seg.text} `;
    }
  });
}

function plain(seg: TextSegment, text: string): TextSegment {
  const out: TextSegment = seg.code ? { text, code: true } : { text };
  if (seg.link) out.link = { ...seg.link };
  return out;
}

/** " Comments" com link vira " " sem link e "Comments" com link. */
function unpadLink(seg: TextSegment): TextSegment[] {
  if (!seg.link || seg.code) return [seg];
  const core = seg.text.trim();
  if (!core) return [{ text: seg.text }];
  const lead = seg.text.slice(0, seg.text.indexOf(core));
  const trail = seg.text.slice(lead.length + core.length);
  return [{ text: lead }, { ...seg, text: core }, { text: trail }];
}

const linkKey = (link?: SegmentLink): string =>
  link ? [link.url, link.workId, link.sectionId, link.blockId].join('|') : '';

export const sameLink = (a?: SegmentLink, b?: SegmentLink): boolean => linkKey(a) === linkKey(b);

function trimEdges(segments: TextSegment[]): void {
  const first = segments[0];
  const last = segments.at(-1);
  if (first && !first.code) first.text = first.text.trimStart();
  if (last && !last.code) last.text = last.text.trimEnd();
}

export const hasText = (segments: readonly TextSegment[]): boolean =>
  segments.some((s) => s.text.trim() !== '');
