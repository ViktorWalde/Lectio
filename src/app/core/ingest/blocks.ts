import { BlockSink } from './block-sink';
import {
  addDescriptions,
  addLayoutTable,
  addLineList,
  addParams,
  addRevisions,
  addSyntax,
  addTable,
  isLineTable,
} from './cppreference-tables';
import { hasClass, isSkipped, tagOf } from './dom';
import { GAP } from './gaps';
import { addCode, addHeading, addList } from './text-blocks';
import { Convert, walkChildren } from './walk';

type Handler = readonly [
  matches: (el: Element) => boolean,
  handle: (el: Element, sink: BlockSink, convert: Convert) => void,
];

const ignore = (): void => undefined;

/** O primeiro que casar converte o elemento; o último entra no conteúdo (div, dl, dd, p…). */
const HANDLERS: readonly Handler[] = [
  [isSkipped, ignore],
  [(el) => hasClass(el, 'ambox'), (_, sink) => sink.gaps.count(GAP.notice)],
  [(el) => /^h[1-6]$/.test(tagOf(el)), addHeading],
  [(el) => tagOf(el) === 'pre' || hasClass(el, 'mw-geshi'), addCode],
  [(el) => tagOf(el) === 'ul' || tagOf(el) === 'ol', addList],
  [(el) => hasClass(el, 't-sdsc-begin'), addSyntax],
  [(el) => hasClass(el, 't-par-begin'), addParams],
  [(el) => hasClass(el, 't-dsc-begin'), addDescriptions],
  [(el) => hasClass(el, 't-rev-begin'), addRevisions],
  [(el) => hasClass(el, 'mainpagediv'), addLineList],
  [(el) => tagOf(el) === 'table' && !!el.querySelector('.mainpagediv'), addLayoutTable],
  [(el) => tagOf(el) === 'table' && isLineTable(el), addLineList],
  [(el) => tagOf(el) === 'table', addTable],
  [(el) => tagOf(el) === 'hr', ignore],
  [
    (el) => tagOf(el) === 'dd',
    (el, sink, convert) => sink.indented(() => walkChildren(el, sink, convert)),
  ],
  [() => true, walkChildren],
];

/** Converte um elemento de bloco do HTML do cppreference em blocos da obra. */
export const convertElement: Convert = (el, sink) => {
  const handler = HANDLERS.find(([matches]) => matches(el));
  handler?.[1](el, sink, convertElement);
};

/** Converte o conteúdo inteiro de um contêiner (a página, uma célula, um item). */
export const walkBlocks = (container: Element, sink: BlockSink): void =>
  walkChildren(container, sink, convertElement);
