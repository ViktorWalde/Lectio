import { BookPage, BookPageItem } from '../models';
import { packPages } from './pagination';

/**
 * Medida real da página do Livro, em px, feita no navegador com a fonte, a entrelinha e a
 * largura da página (molde em features/reader/book/book-measure). Com ela, cada página
 * leva todo o texto que cabe e nada transborda, em qualquer tela.
 */
export interface PageMeasure {
  readonly workId: string;
  /** Altura útil do texto numa página vazia (sem cabeçalho e fólio). */
  readonly capacity: number;
  /** Altura de cada bloco na coluna corrida: do topo dele ao topo do seguinte, título da seção incluído. */
  readonly heights: ReadonlyMap<string, number>;
}

/** Diferença abaixo disto é arredondamento do layout, não mudança de tamanho. */
const SAME_PX = 0.5;

/** Páginas pela medida real; null se não há medida desta obra cobrindo todos os blocos. */
export function measuredPages(
  workId: string,
  items: readonly BookPageItem[],
  title: string,
  measure: PageMeasure | null,
): BookPage[] | null {
  if (!measure || measure.workId !== workId || measure.capacity <= 0) return null;
  const { heights, capacity } = measure;
  if (!items.every((item) => heights.has(item.block.id))) return null;
  return packPages(items, capacity, (item) => heights.get(item.block.id) ?? Infinity, title);
}

/** Mesma obra e mesmos tamanhos: a medida nova não muda a paginação. */
export function sameMeasure(a: PageMeasure | null, b: PageMeasure): boolean {
  if (!a || a.workId !== b.workId || a.heights.size !== b.heights.size) return false;
  if (Math.abs(a.capacity - b.capacity) >= SAME_PX) return false;
  for (const [id, h] of b.heights) {
    const prev = a.heights.get(id);
    if (prev === undefined || Math.abs(prev - h) >= SAME_PX) return false;
  }
  return true;
}
