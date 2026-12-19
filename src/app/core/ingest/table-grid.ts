import { cellText, tagOf } from './dom';

export interface GridCell {
  readonly text: string;
  readonly header: boolean;
}

const span = (cell: Element, attr: 'rowspan' | 'colspan'): number =>
  Math.max(1, Number(cell.getAttribute(attr) ?? 1) || 1);

/**
 * As células da tabela numa grade retangular, cada uma com as quebras de linha do HTML. Uma
 * célula que ocupa várias linhas (rowspan) repete o texto em cada linha: a linha lida sozinha
 * continua completa ("Left-to-right" em cada operador do mesmo nível). Uma que ocupa várias
 * colunas (colspan) fica na primeira, e as outras ficam vazias, menos no cabeçalho, onde o
 * título vale para cada coluna de baixo. As colunas não se deslocam.
 */
export function tableGrid(rows: readonly (readonly Element[])[]): GridCell[][] {
  const grid: (GridCell | undefined)[][] = rows.map(() => []);
  rows.forEach((cells, r) => {
    let col = 0;
    for (const cell of cells) {
      while (grid[r][col]) col++;
      place(grid, cell, r, col);
      col += span(cell, 'colspan');
    }
  });
  const width = Math.max(0, ...grid.map((line) => line.length));
  return grid.map((line) =>
    Array.from({ length: width }, (_, c) => line[c] ?? { text: '', header: false }),
  );
}

function place(grid: (GridCell | undefined)[][], cell: Element, row: number, col: number): void {
  const header = tagOf(cell) === 'th';
  const rows = Math.min(span(cell, 'rowspan'), grid.length - row);
  const cols = span(cell, 'colspan');
  const text = cellText(cell);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      grid[row + r][col + c] = { text: c === 0 || header ? text : '', header };
    }
  }
}

/**
 * As linhas de cabeçalho do topo (só `<th>`, tirando as células vazias) numa linha só: em cada
 * coluna, os títulos de cima para baixo, sem repetir ("Value range · Exact").
 */
export function mergeHeaderRows(rows: readonly GridCell[][]): {
  headers: string[] | null;
  body: GridCell[][];
} {
  let count = 0;
  while (count < rows.length && isHeaderRow(rows[count])) count++;
  if (count === 0 || count === rows.length) return { headers: null, body: [...rows] };
  const headers = rows[0].map((_, c) => {
    const titles = rows.slice(0, count).map((row) => row[c].text);
    return [...new Set(titles.filter(Boolean))].join(' · ');
  });
  return { headers, body: rows.slice(count) };
}

const isHeaderRow = (row: readonly GridCell[]): boolean =>
  row.some((cell) => cell.header) && row.every((cell) => cell.header || !cell.text);
