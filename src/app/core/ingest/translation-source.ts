import { ContentBlock, SegmentLink } from '../models';
import { textHash, toMarkup } from './translation-markup';

// ---------------------------------------------------------------- o original de cada bloco

/** O que o tradutor vê de um bloco: o texto em marcação, os links e as linhas que traduz. */
export interface BlockSource {
  readonly kind: 'text' | 'list' | 'table';
  /** Texto (um), itens (lista) ou as linhas das células que pedem tradução (tabela). */
  readonly lines: readonly string[];
  readonly links: readonly SegmentLink[];
  readonly hash: string;
}

/** O original de um bloco que se traduz; null para código e blocos sem texto a traduzir. */
export function blockSource(block: ContentBlock): BlockSource | null {
  const links: SegmentLink[] = [];
  if (block.type === 'code' || block.type === 'cards' || block.type === 'quiz') return null;
  if (block.type === 'list') {
    const lines = (block.listItems ?? []).map((item) => toMarkup(item, links));
    return { kind: 'list', lines, links, hash: textHash(lines.join('\n')) };
  }
  if (block.type === 'table') {
    const lines = tableLines(block);
    return { kind: 'table', lines, links, hash: textHash(lines.join('\n')) };
  }
  const text = toMarkup(block.segments ?? [], links);
  return { kind: 'text', lines: [text], links, hash: textHash(text) };
}

/** As linhas de texto da tabela, sem repetir: legenda, cabeçalho e cada linha de cada célula. */
function tableLines(block: ContentBlock): string[] {
  const cells = [
    block.tableCaption ?? '',
    ...(block.tableHeaders ?? []),
    ...(block.tableRows ?? []).flat(),
  ];
  return [...new Set(cells.flatMap((cell) => cell.split('\n')).filter(Boolean))];
}

// ---------------------------------------------------------------- o que não se traduz

/**
 * Palavras que não pedem tradução: as do C (as com `_` ou algarismo já ficam de fora). `and`,
 * `or` e `not` ficam de fora: são palavras do texto em inglês ("u or U"), e as grafias do
 * `<iso646.h>` vêm marcadas como código.
 */
const C_WORDS = new Set(
  (
    'auto bool break case char const constexpr continue default do double else enum extern ' +
    'false float for goto if inline int long nullptr register restrict return short signed ' +
    'sizeof static struct switch true typedef typeof union unsigned void volatile while ' +
    'alignas alignof xor bitand bitor compl'
  ).split(' '),
);

/**
 * Linha que fica como está: sem palavra a traduzir (código, números, nomes do C, siglas,
 * letras soltas como `a` em `a + b`), ou a citação de uma cláusula da norma ("6.7.9/12-39
 * Initialization (p: 101-105)"), que é o título dela no documento em inglês.
 */
export function keepsAsIs(line: string): boolean {
  const text = line
    .replace(/\[((?:[^\]\\]|\\.)*)\]\(\d+\)/g, '$1')
    .replace(/``.+?``|`[^`]*`/g, ' ')
    .replace(VERSION_MARKS, ' ')
    .trim();
  if (CLAUSE.test(text)) return true;
  const words = text.match(/[\p{L}_][\p{L}\p{N}_]*/gu) ?? [];
  return words.every(
    (w) => w.length < 2 || C_WORDS.has(w) || /[\d_]/.test(w) || w === w.toUpperCase(),
  );
}

/** "6.7.9/12-39 Initialization", "J.2 Undefined behavior", "4 Conformance (p: 8)", "Annex L … (p: 652)". */
const CLAUSE =
  /^(?:(?:[A-Z]|\d+)(?:\.\d+)+(?:\/[\d,\s-]+)?\s+\S|(?:\d+(?:\/[\d,\s-]+)?|Annex [A-Z](?:\.\d+)*)\s+\S.*\(p: [\d,\s-]+\)$)/;

/** Marcas de versão do cppreference e como ficam em português. */
const MARKS_PT: Readonly<Record<string, string>> = {
  since: 'desde',
  until: 'até',
  'deprecated in': 'obsoleto no',
  'removed in': 'removido no',
};
const VERSION_MARKS =
  /\((since|until|deprecated in|removed in) (C\d\d)\)|\((optional|deprecated)\)/g;

/** As marcas de versão em português: "(since C99)" → "(desde C99)", "(optional)" → "(opcional)". */
export function translateMarks(text: string): string {
  return text.replace(VERSION_MARKS, (_, kind?: string, version?: string, word?: string) => {
    if (word) return word === 'optional' ? '(opcional)' : '(obsoleto)';
    return `(${MARKS_PT[kind ?? '']} ${version})`;
  });
}

// ---------------------------------------------------------------- arquivos de tradução

/** A tradução de um bloco: o hash do original que ela traduziu e as linhas do texto. */
export interface BlockTranslation {
  readonly hash: string;
  /** Revisada por uma pessoa (sem o rótulo "tradução automática", docs/11 §5). */
  readonly reviewed: boolean;
  readonly lines: readonly string[];
}

const HEADER = /^\[([^\]\s]+)\]\s+([0-9a-f]{10})(\s+revisada)?\s*$/;

/**
 * Lê o arquivo de tradução de uma seção: blocos que começam por `[id] hash` (ou `[title] hash`,
 * o título da seção), seguidos das linhas do texto. Linhas com `#` no começo, antes do primeiro
 * bloco, são comentário.
 */
export function parseTranslationFile(text: string): Map<string, BlockTranslation> {
  const blocks = new Map<string, BlockTranslation>();
  let current: { id: string; hash: string; reviewed: boolean; lines: string[] } | null = null;
  const close = (): void => {
    if (!current) return;
    while (current.lines.at(-1) === '') current.lines.pop();
    if (blocks.has(current.id)) throw new Error(`bloco repetido na tradução: ${current.id}`);
    blocks.set(current.id, {
      hash: current.hash,
      reviewed: current.reviewed,
      lines: current.lines,
    });
  };
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    const header = HEADER.exec(line);
    if (header) {
      close();
      current = { id: header[1], hash: header[2], reviewed: !!header[3], lines: [] };
    } else if (current) {
      if (line || current.lines.length > 0) current.lines.push(line);
    } else if (line && !line.startsWith('#')) {
      throw new Error(`texto fora de um bloco na tradução: ${line.slice(0, 60)}`);
    }
  }
  close();
  return blocks;
}

/** Dicionário de trechos repetidos ("See also => Veja também"), um por linha. */
export function parseDictionary(text: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of text.split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [from, to] = splitPair(line);
    out.set(from, to);
  }
  return out;
}

export function splitPair(line: string): [string, string] {
  const at = line.indexOf(' => ');
  if (at < 0) throw new Error(`linha sem " => ": ${line.slice(0, 60)}`);
  return [line.slice(0, at).trim(), line.slice(at + 4).trim()];
}
