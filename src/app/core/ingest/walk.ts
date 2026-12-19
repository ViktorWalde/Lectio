import { TextSegment } from '../models';
import { BlockSink, NewBlock } from './block-sink';
import { isBlockTag, isElement } from './dom';
import { hasText, inlineSegments, tidy } from './inline';

/** Converte um elemento de bloco do HTML em blocos da obra. */
export type Convert = (el: Element, sink: BlockSink) => void;

/** Rótulo de item numerado do cppreference ("3)") que veio sozinho, sem o texto do item. */
const ITEM_LABEL = /^\d+\)$/;
const SPACE: TextSegment = { text: ' ' };

/**
 * Converte os filhos de um contêiner, na ordem: cada elemento de bloco passa por `convert`, e o
 * texto solto entre eles vira parágrafo. Um rótulo de item sozinho ("3)") entra no começo do
 * bloco seguinte (o texto do item às vezes vem numa tabela de revisão).
 */
export function walkChildren(container: Element, sink: BlockSink, convert: Convert): void {
  let run: Node[] = [];
  let label: TextSegment[] | null = null;
  for (const node of container.childNodes) {
    if (!isElement(node) || !isBlockTag(node)) {
      run.push(node);
      continue;
    }
    label = flushRun(run, label, sink);
    run = [];
    const start = sink.blocks.length;
    convert(node, sink);
    if (label && sink.blocks.length > start) {
      attachText(sink, start, label, 'start');
      label = null;
    }
  }
  label = flushRun(run, label, sink);
  if (label) sink.add({ type: 'paragraph', segments: label });
}

/** Texto solto vira parágrafo; devolve o rótulo que ficou esperando o próximo bloco. */
function flushRun(
  run: readonly Node[],
  label: TextSegment[] | null,
  sink: BlockSink,
): TextSegment[] | null {
  const segments = inlineSegments(run, sink.gaps);
  if (!hasText(segments)) return label;
  if (ITEM_LABEL.test(segments.map((s) => s.text).join(''))) {
    if (label) sink.add({ type: 'paragraph', segments: label });
    return segments;
  }
  const text = label ? tidy([...label, SPACE, ...segments]) : segments;
  sink.add({ type: 'paragraph', segments: text });
  return null;
}

/**
 * Junta um trecho ao primeiro bloco convertido a partir de `start`, no começo ou no fim: num
 * parágrafo, ao texto; numa lista, a cada item (a marca de versão vale para todos); em outro
 * bloco, o trecho vira um parágrafo próprio antes dele, com o mesmo recuo.
 */
export function attachText(
  sink: BlockSink,
  start: number,
  piece: readonly TextSegment[],
  at: 'start' | 'end',
): void {
  const first = sink.blocks[start];
  const join = (segments: readonly TextSegment[]): TextSegment[] =>
    tidy(at === 'start' ? [...piece, SPACE, ...segments] : [...segments, SPACE, ...piece]);
  if (first?.type === 'paragraph' && first.segments) {
    first.segments = join(first.segments);
  } else if (first?.type === 'list' && first.listItems && at === 'end') {
    first.listItems = first.listItems.map(join);
  } else {
    const indent = first?.indent ? { indent: first.indent } : {};
    sink.insert(start, { type: 'paragraph', segments: [...piece], ...indent });
  }
}

export function addParagraph(nodes: Iterable<Node>, sink: BlockSink): void {
  const segments = inlineSegments(nodes, sink.gaps);
  if (hasText(segments)) sink.add({ type: 'paragraph', segments });
}

export const listBlock = (items: TextSegment[][], ordered: boolean): NewBlock =>
  ordered
    ? { type: 'list', listOrdered: true, listItems: items }
    : { type: 'list', listItems: items };
