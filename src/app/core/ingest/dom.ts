/**
 * O pouco do DOM que a normalização usa, sem globais do navegador: o mesmo código roda no
 * script de ingestão (jsdom, no Node) e nos testes.
 */
const ELEMENT_NODE = 1;
const TEXT_NODE = 3;

export const isElement = (node: Node): node is Element => node.nodeType === ELEMENT_NODE;
export const isText = (node: Node): node is Text => node.nodeType === TEXT_NODE;
export const tagOf = (el: Element): string => el.tagName.toLowerCase();
export const hasClass = (el: Element, ...names: readonly string[]): boolean =>
  names.some((name) => el.classList.contains(name));

/** Elementos que quebram o fluxo do texto: entre eles, o texto ganha um espaço. */
const BLOCK_TAGS = new Set([
  'p',
  'div',
  'pre',
  'ul',
  'ol',
  'li',
  'dl',
  'dt',
  'dd',
  'table',
  'tbody',
  'thead',
  'tr',
  'td',
  'th',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'blockquote',
]);
export const isBlockTag = (el: Element): boolean => BLOCK_TAGS.has(tagOf(el));

/** Caracteres invisíveis do cppreference: U+FEFF antes de "(optional)" e marcas de direção. */
const INVISIBLE = /[\u200B-\u200F\u2060\uFEFF]/g;
export const stripInvisible = (text: string): string => text.replace(INVISIBLE, '');

/** Texto corrido: quebras de linha e espaços seguidos (o duro também) viram um espaço só. */
export const collapseSpaces = (text: string): string => stripInvisible(text).replace(/\s+/g, ' ');

/** Texto de um nó numa linha, com um espaço onde o HTML separa blocos (células, divs). */
export function flatText(node: Node | null | undefined): string {
  if (!node) return '';
  const parts: string[] = [];
  const visit = (n: Node): void => {
    if (isText(n)) parts.push(n.data);
    if (!isElement(n)) return;
    const gap = isBlockTag(n) || tagOf(n) === 'br' ? ' ' : '';
    parts.push(gap);
    n.childNodes.forEach(visit);
    parts.push(gap);
  };
  visit(node);
  return collapseSpaces(parts.join('')).trim();
}
