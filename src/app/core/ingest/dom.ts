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

/** Nada disso é texto da obra: botões, voltas de nota de rodapé e edição do wiki. */
export const SKIPPED_CLASSES = [
  't-navbar',
  't-example-live-link',
  'coliru-btn',
  'editsection',
  'mw-cite-backlink',
  'printfooter',
  'catlinks',
  // O LaTeX do MathJax, escondido na página: ela mostra a cópia em texto que vem logo depois.
  'mjax',
] as const;

export const isSkipped = (el: Element): boolean => hasClass(el, ...SKIPPED_CLASSES);

/** Expoente: `<sup>` (menos a chamada de nota, `sup.reference`) e o `t-su` do cppreference. */
export const isSuperscript = (el: Element): boolean =>
  (tagOf(el) === 'sup' && !hasClass(el, 'reference')) || hasClass(el, 't-su');

const SUPERSCRIPT: Readonly<Record<string, string>> = {
  '0': '\u2070',
  '1': '\u00B9',
  '2': '\u00B2',
  '3': '\u00B3',
  '4': '\u2074',
  '5': '\u2075',
  '6': '\u2076',
  '7': '\u2077',
  '8': '\u2078',
  '9': '\u2079',
  '+': '\u207A',
  '-': '\u207B',
  '\u2212': '\u207B',
  '=': '\u207C',
  '(': '\u207D',
  ')': '\u207E',
  n: '\u207F',
  i: '\u2071',
};

/**
 * O texto de um expoente, para ler numa linha só: algarismos e sinais viram os caracteres
 * sobrescritos (10⁴, 10⁻³⁸, 2ⁿ); o resto, a notação com circunflexo (2^RHS, 2^(N-1)).
 */
export function superscript(raw: string): string {
  const text = collapseSpaces(raw).trim();
  if (!text) return '';
  const chars = [...text];
  if (chars.every((c) => c in SUPERSCRIPT)) return chars.map((c) => SUPERSCRIPT[c]).join('');
  return /^[\p{L}\p{N}]+$/u.test(text) ? `^${text}` : `^(${text})`;
}

/**
 * Marca de versão da norma ("(since C99)", "(C23)"). O cppreference a cola no texto vizinho;
 * aqui ela ganha um espaço de cada lado, menos antes de pontuação.
 */
const VERSION_MARK = String.raw`\((?:(?:since|until|deprecated in|removed in) )?C\d\d\)|\(deprecated\)`;
const GLUED_BEFORE = new RegExp(String.raw`([^\s(])(${VERSION_MARK})`, 'g');
const GLUED_AFTER = new RegExp(String.raw`(${VERSION_MARK})(?=[\p{L}\p{N}_(\[])`, 'gu');
export const STARTS_WITH_MARK = new RegExp(`^(?:${VERSION_MARK})`);
export const ENDS_WITH_MARK = new RegExp(`(?:${VERSION_MARK})$`);

export const spaceMarks = (text: string): string =>
  text.replace(GLUED_BEFORE, '$1 $2').replace(GLUED_AFTER, '$1 ');

/** O texto de um nó, com o separador `gap` onde o HTML quebra o fluxo (blocos e `<br>`). */
function nodeText(node: Node, gap: string): string {
  const parts: string[] = [];
  const visit = (n: Node): void => {
    if (isText(n)) parts.push(collapseSpaces(n.data));
    if (!isElement(n) || isSkipped(n)) return;
    if (isSuperscript(n)) {
      parts.push(superscript(n.textContent ?? ''));
      return;
    }
    const sep = isBlockTag(n) || tagOf(n) === 'br' ? gap : '';
    parts.push(sep);
    n.childNodes.forEach(visit);
    parts.push(sep);
  };
  visit(node);
  return parts.join('');
}

/** Texto de um nó numa linha, com um espaço onde o HTML separa blocos (células, divs). */
export function flatText(node: Node | null | undefined): string {
  if (!node) return '';
  return spaceMarks(collapseSpaces(nodeText(node, ' ')).trim());
}

/**
 * Texto de uma célula de tabela, com as quebras de linha do HTML (`<br>`, itens, parágrafos):
 * "int / long int / unsigned long int" continuam em linhas separadas, e não numa só.
 */
export function cellText(node: Node): string {
  const lines: string[] = [];
  for (const raw of nodeText(node, '\n').split('\n')) {
    const line = spaceMarks(collapseSpaces(raw).trim());
    // A marca de versão numa linha própria ("_Alignof", "(since C11)") volta para a de cima.
    if (line && ONLY_MARKS.test(line) && lines.length > 0) lines[lines.length - 1] += ` ${line}`;
    else if (line) lines.push(line);
  }
  return lines.join('\n');
}

const ONLY_MARKS = new RegExp(`^(?:(?:${VERSION_MARK})\\s*)+$`);
