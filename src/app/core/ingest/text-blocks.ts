import { TextSegment } from '../models';
import { BlockSink } from './block-sink';
import { flatText, hasClass, isElement, stripInvisible, tagOf } from './dom';
import { GAP } from './gaps';
import { hasText, inlineSegments, tidy } from './inline';
import { Convert, listBlock } from './walk';

/** Subtítulo da página: abre uma âncora nova para os ids dos blocos que vêm depois dele. */
export function addHeading(el: Element, sink: BlockSink): void {
  const headline = el.querySelector('.mw-headline') ?? el;
  sink.startAnchor(headline.id || flatText(headline));
  const segments = inlineSegments(headline.childNodes, sink.gaps);
  if (!hasText(segments)) return;
  const level = Number(tagOf(el).slice(1)) >= 4 ? 4 : 3;
  sink.add({ type: 'heading', headingLevel: level, segments });
}

/** Bloco de código do GeSHi (`div.mw-geshi`) ou `<pre>` solto, com a linguagem da classe. */
export function addCode(el: Element, sink: BlockSink): void {
  const pre = tagOf(el) === 'pre' ? el : el.querySelector('pre');
  const code = codeText(pre ?? el);
  if (!code) return;
  sink.add({ type: 'code', language: geshiLanguage(el), codeContent: code });
}

/** O texto do código como está, com o espaço duro do GeSHi (linhas vazias) virando espaço. */
export function codeText(el: Element): string {
  return stripInvisible(el.textContent ?? '')
    .replace(/\u00A0/g, ' ')
    .replace(/[ \t]+$/gm, '')
    .replace(/^\n+|\s+$/g, '');
}

/** `<div class="c source-c">` → c; `source-text` (saída de exemplo) → text. */
function geshiLanguage(el: Element): string {
  const marked = hasClass(el, 'mw-geshi') ? el.querySelector('[class*="source-"]') : null;
  const cls = [...(marked?.classList ?? [])].find((c) => c.startsWith('source-'));
  return cls ? cls.slice('source-'.length) : 'text';
}

const isList = (el: Element): boolean => tagOf(el) === 'ul' || tagOf(el) === 'ol';
/** Código ou tabela de verdade; o `span.mw-geshi` dentro de `t-c` é código no meio do texto. */
const isHeavy = (el: Element): boolean =>
  tagOf(el) === 'pre' ||
  tagOf(el) === 'table' ||
  (tagOf(el) === 'div' && hasClass(el, 'mw-geshi', 't-example'));

/**
 * Lista. Uma lista dentro de um item é achatada, com travessão. Código ou tabela dentro de um
 * item fecha a lista ali, sai como bloco próprio e a lista continua depois.
 */
export function addList(list: Element, sink: BlockSink, convert: Convert): void {
  const ordered = tagOf(list) === 'ol';
  let items: TextSegment[][] = [];
  const flush = (): void => {
    if (items.length > 0) sink.add(listBlock(items, ordered));
    items = [];
  };
  for (const li of list.children) {
    const parts = splitItem(li);
    const segments = inlineSegments(parts.inline, sink.gaps);
    if (hasText(segments)) items.push(segments);
    for (const sub of parts.nested) items.push(...nestedItems(sub, sink, 1));
    if (parts.heavy.length === 0) continue;
    sink.gaps.count(GAP.blockInList);
    flush();
    for (const el of parts.heavy) convert(el, sink);
  }
  flush();
}

interface ItemParts {
  readonly inline: Node[];
  readonly nested: Element[];
  readonly heavy: Element[];
}

function splitItem(li: Element): ItemParts {
  const parts: ItemParts = { inline: [], nested: [], heavy: [] };
  for (const node of li.childNodes) {
    if (!isElement(node)) parts.inline.push(node);
    else if (isList(node)) parts.nested.push(node);
    else if (isHeavy(node)) parts.heavy.push(node);
    else parts.inline.push(node);
  }
  return parts;
}

function nestedItems(list: Element, sink: BlockSink, depth: number): TextSegment[][] {
  sink.gaps.count(GAP.nestedList);
  const dash = '– '.repeat(depth);
  const items: TextSegment[][] = [];
  for (const li of list.children) {
    const own = [...li.childNodes].filter((n) => !isElement(n) || !isList(n));
    const segments = inlineSegments(own, sink.gaps);
    if (hasText(segments)) items.push(tidy([{ text: dash }, ...segments]));
    const subs = [...li.children].filter(isList);
    for (const sub of subs) items.push(...nestedItems(sub, sink, depth + 1));
  }
  return items;
}
