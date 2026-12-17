import { BookPage, BookPageItem, Work } from '../models';
import { extractBlockText } from './block-text';

export interface PaginationMetrics {
  fontSizePx: number;
  lineHeight: number;
  viewportWidth: number;
  viewportHeight: number;
}

/** A partir desta largura o Modo Livro Aberto mostra duas páginas lado a lado. */
export const TWO_PAGE_SPREAD_MIN_WIDTH = 960;

/** Capacidade de uma página na tipografia de referência (18px · 1.70 · viewport 820px). */
const BASE_PAGE_CAPACITY = 760;
const SECTION_HEADING_WEIGHT = 110;

/**
 * Peso estimado de um bloco em "unidades de página". Heurística sem DOM: só vale até
 * a página real ser medida (page-measure.ts), e erra conforme a tela.
 */
export function blockWeight(item: Pick<BookPageItem, 'block' | 'isSectionStart'>): number {
  const { block, isSectionStart } = item;
  const textLen = extractBlockText(block).length;
  const body =
    block.type === 'code'
      ? 240 + Math.min(360, textLen * 0.55)
      : block.type === 'table'
        ? 260
        : Math.max(100, textLen * 1.05);
  return (isSectionStart ? SECTION_HEADING_WEIGHT : 0) + body;
}

export function pageCapacity(m: PaginationMetrics): number {
  const scaleFactor = (18 / m.fontSizePx) * (1.7 / m.lineHeight);
  const heightFactor = Math.max(0.68, Math.min(1.25, m.viewportHeight / 820));
  const widthFactor = m.viewportWidth < 640 ? 0.78 : 1;
  return Math.round(BASE_PAGE_CAPACITY * scaleFactor * heightFactor * widthFactor);
}

/** A obra na ordem de leitura, sem paginar: cada bloco com a seção dele. */
export function bookItems(work: Work): BookPageItem[] {
  return work.sections.flatMap((sec) =>
    sec.blocks.map((block, idx) => ({
      sectionId: sec.id,
      sectionTitle: sec.title,
      isSectionStart: idx === 0,
      block,
    })),
  );
}

/**
 * Distribui os itens em páginas, na ordem. Um bloco nunca é partido: se não cabe na
 * página corrente, abre a próxima (maior que a página, fica sozinho nela). `sizeOf` e
 * `capacity` na mesma unidade. Sempre devolve ao menos uma página.
 */
export function packPages(
  items: readonly BookPageItem[],
  capacity: number,
  sizeOf: (item: BookPageItem) => number,
  emptyTitle: string,
): BookPage[] {
  const pages: BookPage[] = [];
  let page: BookPageItem[] = [];
  let used = 0;

  const flush = () => {
    if (page.length === 0) return;
    const sectionTitle = page[page.length - 1].sectionTitle;
    pages.push({ pageNumber: pages.length + 1, sectionTitle, items: page });
    page = [];
    used = 0;
  };

  for (const item of items) {
    const size = sizeOf(item);
    if (page.length > 0 && used + size > capacity) flush();
    page.push(item);
    used += size;
  }
  flush();

  return pages.length > 0 ? pages : [{ pageNumber: 1, sectionTitle: emptyTitle, items: [] }];
}

/** Estimativa sem layout (até a página ser medida, e nos testes): peso do texto contra a capacidade. */
export function buildBookPages(work: Work, metrics: PaginationMetrics): BookPage[] {
  return packPages(bookItems(work), pageCapacity(metrics), blockWeight, work.title);
}

export function totalSpreads(pageCount: number, twoPage: boolean): number {
  return twoPage ? Math.max(1, Math.ceil(pageCount / 2)) : Math.max(1, pageCount);
}

/** Índice da página esquerda (ou única) de um spread. */
export function firstPageOfSpread(spreadIndex: number, twoPage: boolean): number {
  return twoPage ? spreadIndex * 2 : spreadIndex;
}

/** Spread que contém o bloco; 0 se o bloco não existir. */
export function spreadForBlock(
  pages: readonly BookPage[],
  blockId: string,
  twoPage: boolean,
): number {
  const pageIdx = pages.findIndex((p) => p.items.some((i) => i.block.id === blockId));
  if (pageIdx < 0) return 0;
  return twoPage ? Math.floor(pageIdx / 2) : pageIdx;
}
