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
 * Junta um trecho ao primeiro bloco convertido a partir de `start`, no começo ou no fim, se ele
 * for um parágrafo; se não for, o trecho vira um parágrafo próprio antes dele.
 */
export function attachText(
  sink: BlockSink,
  start: number,
  piece: readonly TextSegment[],
  at: 'start' | 'end',
): void {
  const first = sink.blocks[start];
  if (first?.type === 'paragraph' && first.segments) {
    const merged =
      at === 'start' ? [...piece, SPACE, ...first.segments] : [...first.segments, SPACE, ...piece];
    first.segments = tidy(merged);
  } else {
    sink.insert(start, { type: 'paragraph', segments: [...piece] });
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
