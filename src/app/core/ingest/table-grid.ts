import { flatText, tagOf } from './dom';

export interface GridCell {
  readonly text: string;
  readonly header: boolean;
}

const span = (cell: Element, attr: 'rowspan' | 'colspan'): number =>
  Math.max(1, Number(cell.getAttribute(attr) ?? 1) || 1);

/**
 * As células da tabela numa grade retangular. Uma célula mesclada (rowspan/colspan) fica na
 * primeira posição que cobre, e as outras ficam vazias: as colunas não se deslocam.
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
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      grid[row + r][col + c] = { text: r === 0 && c === 0 ? flatText(cell) : '', header };
    }
  }
}
