import { TextSegment } from '../models';
import { collapseSpaces, hasClass, isBlockTag, isElement, isText, tagOf } from './dom';
import { GAP, Gaps } from './gaps';

/** Marcas de código no meio do texto: tags HTML e as classes do cppreference. */
const CODE_TAGS = new Set(['code', 'tt', 'kbd', 'samp']);
const CODE_CLASSES = ['t-c', 't-lc', 't-spar', 't-v', 't-cc', 't-dsc-see-tt', 'mw-geshi'];

/** Nada disso é texto da obra: botões, voltas de nota de rodapé e edição do wiki. */
export const SKIPPED_CLASSES = [
  't-navbar',
  't-example-live-link',
  'coliru-btn',
  'editsection',
  'mw-cite-backlink',
  'printfooter',
  'catlinks',
] as const;

const isCode = (el: Element): boolean => CODE_TAGS.has(tagOf(el)) || hasClass(el, ...CODE_CLASSES);

/**
 * Texto corrido de um trecho de HTML em segmentos: código no meio do texto vira segmento de
 * código e o resto vira texto. Negrito, itálico e links ficam só com o texto.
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
  if (!isElement(node) || hasClass(node, ...SKIPPED_CLASSES)) return;
  if (isCode(node)) {
    out.push({ text: collapseSpaces(node.textContent ?? ''), code: true });
    return;
  }
  countDropped(node, gaps);
  const gap = tagOf(node) === 'br' || isBlockTag(node) ? [{ text: ' ' }] : [];
  out.push(...gap);
  for (const child of node.childNodes) collect(child, out, gaps);
  out.push(...gap);
}

/** O texto do link e da legenda fica; o destino do link e a imagem saem, e o relatório conta. */
function countDropped(el: Element, gaps: Gaps): void {
  const tag = tagOf(el);
  if (tag === 'img') gaps.count(GAP.image);
  if (tag === 'a') gaps.count(GAP.link);
}

/**
 * Junta vizinhos do mesmo tipo, tira espaços repetidos e os das pontas. O espaço em volta de
 * um trecho de código fica no texto vizinho, para o código sair limpo.
 */
export function tidy(raw: readonly TextSegment[]): TextSegment[] {
  const out: TextSegment[] = [];
  for (const seg of raw) {
    const text = seg.code ? seg.text.trim() : seg.text;
    if (!text) continue;
    const last = out.at(-1);
    if (last && !!last.code === !!seg.code) last.text += text;
    else out.push(seg.code ? { text, code: true } : { text });
  }
  for (const seg of out) if (!seg.code) seg.text = seg.text.replace(/ {2,}/g, ' ');
  trimEdges(out);
  return out.filter((seg) => seg.text !== '');
}

function trimEdges(segments: TextSegment[]): void {
  const first = segments[0];
  const last = segments.at(-1);
  if (first && !first.code) first.text = first.text.trimStart();
  if (last && !last.code) last.text = last.text.trimEnd();
}

export const hasText = (segments: readonly TextSegment[]): boolean =>
  segments.some((s) => s.text.trim() !== '');
