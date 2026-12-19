import { TextSegment } from '../models';
import { BlockSink } from './block-sink';
import { flatText, hasClass } from './dom';
import { GAP } from './gaps';
import { codeSegment, hasText, inlineSegments, tidy } from './inline';
import { GridCell, mergeHeaderRows, tableGrid } from './table-grid';
import { attachText, Convert, listBlock, walkChildren } from './walk';

/** As tabelas do cppreference (sintaxe, parâmetros, "veja também", revisões) e as comuns. */

const rowsOf = (table: Element): Element[] => [...(table as HTMLTableElement).rows];
const cellsOf = (row: Element): Element[] => [...(row as HTMLTableRowElement).cells];
const DASH: TextSegment = { text: ' – ' };

/**
 * Quadro de sintaxe (`t-sdsc`): um bloco de código, uma forma por linha, com o número e a
 * versão no fim. Sem alinhar em colunas: na coluna estreita do leitor a linha quebraria.
 */
export function addSyntax(table: Element, sink: BlockSink): void {
  const lines = rowsOf(table)
    .map(syntaxLine)
    .filter((line) => line.text)
    .map((line) => (line.note ? `${line.text}   ${line.note}` : line.text));
  if (lines.length === 0) return;
  // Sintaxe não é programa, mesmo quando mostra `int main (void) { body }`.
  const codeContent = lines.join('\n');
  sink.add({ type: 'code', language: sink.codeLanguage, codeContent, runnable: false });
}

function syntaxLine(row: Element): { text: string; note: string } {
  if (!hasClass(row, 't-sdsc')) return { text: flatText(row), note: '' };
  const [syntax = '', ...notes] = cellsOf(row).map(flatText);
  return { text: syntax, note: notes.filter(Boolean).join(' ') };
}

/** Parâmetros (`t-par`): lista "nome – descrição"; o nome (`t-spar`) já sai como código. */
export function addParams(table: Element, sink: BlockSink): void {
  const items = rowsOf(table)
    .map((row) => paramItem(row, sink))
    .filter(hasText);
  if (items.length > 0) sink.add(listBlock(items, false));
}

function paramItem(row: Element, sink: BlockSink): TextSegment[] {
  const cells = cellsOf(row);
  if (cells.length < 3) return inlineSegments(row.childNodes, sink.gaps);
  const name = inlineSegments(cells[0].childNodes, sink.gaps);
  const desc = inlineSegments(cells[2].childNodes, sink.gaps);
  return hasText(desc) ? tidy([...name, DASH, ...desc]) : name;
}

/** Listas de descrição (`t-dsc`, como "Veja também"): "nome – descrição". */
export function addDescriptions(table: Element, sink: BlockSink): void {
  const items = rowsOf(table)
    .map((row) => describedItem(row, sink))
    .filter(hasText);
  if (items.length > 0) sink.add(listBlock(items, false));
}

function describedItem(row: Element, sink: BlockSink): TextSegment[] {
  const [what, desc] = cellsOf(row);
  if (!what) return [];
  const head = memberSegments(what, sink);
  const tail = desc ? inlineSegments(desc.childNodes, sink.gaps) : [];
  return hasText(tail) ? tidy([...head, DASH, ...tail]) : head;
}

/** Nome de um membro (`t-dsc-member-div`): a primeira linha é o identificador, em código. */
function memberSegments(cell: Element, sink: BlockSink): TextSegment[] {
  const member = cell.querySelector('.t-dsc-member-div');
  if (!member) return inlineSegments(cell.childNodes, sink.gaps);
  const [name, ...rest] = [...member.children];
  const code: TextSegment[] = name ? [{ ...codeSegment(name), text: flatText(name) }] : [];
  return tidy([...code, { text: ' ' }, ...inlineSegments(rest, sink.gaps)]);
}

/**
 * Texto que vale a partir de (ou até) uma versão da norma (`t-rev`): o conteúdo segue como
 * blocos comuns, e a marca da versão ("(since C23)") vai no fim do primeiro parágrafo.
 */
export function addRevisions(table: Element, sink: BlockSink, convert: Convert): void {
  for (const row of rowsOf(table)) {
    const [body, mark] = cellsOf(row);
    if (!body) continue;
    const start = sink.blocks.length;
    walkChildren(body, sink, convert);
    markRevision(sink, start, flatText(mark));
  }
}

function markRevision(sink: BlockSink, start: number, mark: string): void {
  if (mark && sink.blocks.length > start) attachText(sink, start, [{ text: mark }], 'end');
}

/**
 * Tabela comum, numa grade retangular (as células mescladas não deslocam as colunas). As
 * linhas de cabeçalho do topo, só com `<th>`, viram o cabeçalho; a legenda (`<caption>`) vai
 * junto.
 */
export function addTable(table: Element, sink: BlockSink): void {
  const cells = rowsOf(table).map(cellsOf);
  if (cells.flat().some(isMerged)) sink.gaps.count(GAP.mergedCells);
  let rows = tableGrid(cells).filter((row) => row.some((cell) => cell.text));
  let caption = flatText(table.querySelector(':scope > caption'));
  // Linha de título que ocupa a largura toda ("Common operators"): é a legenda.
  if (!caption && rows.length > 1 && isTitleRow(rows[0])) {
    caption = rows[0][0].text;
    rows = rows.slice(1);
  }
  if (rows.length === 0) return;
  const { headers, body } = mergeHeaderRows(rows);
  if (body.length === 0) return;
  sink.add({
    type: 'table',
    ...(caption ? { tableCaption: caption } : {}),
    ...(headers ? { tableHeaders: headers } : {}),
    tableRows: body.map((row) => row.map((cell) => cell.text)),
  });
}

const isTitleRow = (row: readonly GridCell[]): boolean =>
  row.length > 1 && row.every((cell) => cell.header && cell.text === row[0].text);

const isMerged = (cell: Element): boolean =>
  Number(cell.getAttribute('rowspan') ?? 1) > 1 || Number(cell.getAttribute('colspan') ?? 1) > 1;

/** Tabela de diagramação (o índice da linguagem): o conteúdo de cada célula, na ordem. */
export function addLayoutTable(table: Element, sink: BlockSink, convert: Convert): void {
  for (const row of rowsOf(table)) {
    for (const cell of cellsOf(row)) walkChildren(cell, sink, convert);
  }
}

/**
 * Tabela que só diagrama uma lista em colunas: uma linha, e em cada célula um parágrafo de
 * linhas separadas por `<br>` (a das palavras-chave). Vira uma lista só, com os links.
 */
export function isLineTable(table: Element): boolean {
  const rows = rowsOf(table);
  return (
    rows.length === 1 &&
    cellsOf(rows[0]).every((cell) => !flatText(cell) || cell.querySelector('p br') !== null)
  );
}

/** Linhas separadas por `<br>` (as listas do índice, `mainpagediv`): uma lista, linha a linha. */
export function addLineList(el: Element, sink: BlockSink): void {
  const items: TextSegment[][] = [];
  let line: Node[] = [];
  const flush = (): void => {
    const segments = inlineSegments(line, sink.gaps);
    if (hasText(segments)) items.push(segments);
    line = [];
  };
  for (const p of el.querySelectorAll('p')) {
    for (const node of p.childNodes) {
      if (node.nodeName.toLowerCase() === 'br') flush();
      else line.push(node);
    }
    flush();
  }
  if (items.length > 0) sink.add(listBlock(items, false));
}
