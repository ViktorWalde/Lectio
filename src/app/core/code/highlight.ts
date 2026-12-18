import { Grammar, grammarFor } from './languages';

export type TokenKind =
  'plain' | 'keyword' | 'type' | 'function' | 'string' | 'number' | 'comment' | 'meta';

export interface CodeToken {
  readonly text: string;
  readonly kind: TokenKind;
}

export type CodeLine = readonly CodeToken[];

const NUMBER = /(?:0[xX][\da-fA-F']+|0[bB][01']+|\d[\d']*(?:\.\d[\d']*)?(?:[eE][+-]?\d+)?)\w*/y;
const WORD = /[A-Za-z_]\w*/y;
const PREPROCESSOR = /#[ \t]*[a-z]+(?:[ \t]*<[^>\n]*>)?/y;
const ANNOTATION = /@[A-Za-z_][\w.]*/y;
const RAW_STRING = /R"([^(\s]{0,16})\(([\s\S]*?)\)\1"/y;

/**
 * Código → linhas de tokens coloridos. Comentários e textos de várias linhas são divididos por
 * linha, para a numeração continuar valendo. Sem gramática, cada linha é um token simples.
 */
export function highlightCode(code: string, language: string | undefined): CodeLine[] {
  const grammar = grammarFor(language);
  const tokens = grammar ? tokenize(code, grammar) : [{ text: code, kind: 'plain' as const }];
  return splitLines(tokens);
}

function tokenize(code: string, g: Grammar): CodeToken[] {
  const out: CodeToken[] = [];
  let i = 0;
  while (i < code.length) {
    const token = readToken(code, i, g);
    const last = out[out.length - 1];
    if (token.kind === 'plain' && last?.kind === 'plain') {
      out[out.length - 1] = { text: last.text + token.text, kind: 'plain' };
    } else {
      out.push(token);
    }
    i += token.text.length;
  }
  return out;
}

function readToken(code: string, i: number, g: Grammar): CodeToken {
  return (
    readComment(code, i, g) ??
    readMeta(code, i, g) ??
    readString(code, i, g) ??
    readNumber(code, i) ??
    readWord(code, i, g) ?? { text: code[i], kind: 'plain' }
  );
}

function readComment(code: string, i: number, g: Grammar): CodeToken | null {
  if (g.lineComment.some((p) => code.startsWith(p, i))) {
    const end = code.indexOf('\n', i);
    return { text: code.slice(i, end === -1 ? undefined : end), kind: 'comment' };
  }
  if (g.blockComment && code.startsWith('/*', i)) {
    const end = code.indexOf('*/', i + 2);
    return { text: code.slice(i, end === -1 ? undefined : end + 2), kind: 'comment' };
  }
  return null;
}

function readMeta(code: string, i: number, g: Grammar): CodeToken | null {
  if (g.meta === 'preprocessor' && atLineStart(code, i))
    return sticky(PREPROCESSOR, code, i, 'meta');
  return g.meta === 'annotation' ? sticky(ANNOTATION, code, i, 'meta') : null;
}

function readString(code: string, i: number, g: Grammar): CodeToken | null {
  const raw =
    g.rawStrings && code.startsWith('R"', i) ? sticky(RAW_STRING, code, i, 'string') : null;
  return raw ?? readTripleQuoted(code, i, g) ?? readQuoted(code, i);
}

/** Texto de várias linhas: vai até as aspas triplas que fecham (ou o fim do código). */
function readTripleQuoted(code: string, i: number, g: Grammar): CodeToken | null {
  const q = g.tripleQuotes ? ['"""', "'''"].find((t) => code.startsWith(t, i)) : undefined;
  if (!q) return null;
  const end = code.indexOf(q, i + q.length);
  return { text: code.slice(i, end === -1 ? undefined : end + q.length), kind: 'string' };
}

/** Texto entre aspas simples, duplas ou crases, até fechar ou acabar a linha. */
function readQuoted(code: string, i: number): CodeToken | null {
  const quote = code[i];
  if (quote !== '"' && quote !== "'" && quote !== '`') return null;
  let j = i + 1;
  while (j < code.length && code[j] !== quote && code[j] !== '\n') j += code[j] === '\\' ? 2 : 1;
  return { text: code.slice(i, Math.min(j + 1, code.length)), kind: 'string' };
}

function readNumber(code: string, i: number): CodeToken | null {
  // Número só começa fora de um nome (o 8 de uint8_t não conta).
  if (!/\d/.test(code[i]) || (i > 0 && /\w/.test(code[i - 1]))) return null;
  return sticky(NUMBER, code, i, 'number');
}

function readWord(code: string, i: number, g: Grammar): CodeToken | null {
  const word = sticky(WORD, code, i, 'plain');
  if (!word) return null;
  const w = word.text;
  if (g.keywords.has(w)) return { text: w, kind: 'keyword' };
  if (g.types.has(w) || (g.capitalizedTypes && /^[A-Z]/.test(w))) return { text: w, kind: 'type' };
  if (/^\s*\(/.test(code.slice(i + w.length, i + w.length + 8)))
    return { text: w, kind: 'function' };
  return word;
}

/** Aplica em `i` um regex com a flag `y` (só casa exatamente ali). */
function sticky(re: RegExp, code: string, i: number, kind: TokenKind): CodeToken | null {
  re.lastIndex = i;
  const m = re.exec(code);
  return m ? { text: m[0], kind } : null;
}

function atLineStart(code: string, i: number): boolean {
  const lineStart = code.lastIndexOf('\n', i - 1) + 1;
  return code.slice(lineStart, i).trim() === '';
}

/** Tokens que atravessam linhas são cortados em cada quebra. */
function splitLines(tokens: readonly CodeToken[]): CodeLine[] {
  const lines: CodeToken[][] = [[]];
  for (const token of tokens) {
    token.text.split('\n').forEach((part, n) => {
      if (n > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ text: part, kind: token.kind });
    });
  }
  return lines;
}
