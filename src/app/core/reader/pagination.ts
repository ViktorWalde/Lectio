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
 * Peso estimado de um bloco em "unidades de página".
 * Heurística: não mede o DOM, então é estável entre renders e barata (O(n) por obra).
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

/**
 * Distribui os blocos da obra em páginas. Um bloco nunca é partido: se não cabe
 * na página corrente, abre a próxima. Sempre devolve ao menos uma página.
 */
export function buildBookPages(work: Work, metrics: PaginationMetrics): BookPage[] {
  const capacity = pageCapacity(metrics);
  const pages: BookPage[] = [];
  let items: BookPageItem[] = [];
  let weight = 0;
  let sectionTitle = work.sections[0]?.title ?? work.title;

  const flush = () => {
    if (items.length === 0) return;
    pages.push({ pageNumber: pages.length + 1, sectionTitle, items });
    items = [];
    weight = 0;
  };

  for (const sec of work.sections) {
    sec.blocks.forEach((block, idx) => {
      const item: BookPageItem = {
        sectionId: sec.id,
        sectionTitle: sec.title,
        isSectionStart: idx === 0,
        block,
      };
      const w = blockWeight(item);
      if (items.length > 0 && weight + w > capacity) flush();
      sectionTitle = sec.title;
      items.push(item);
      weight += w;
    });
  }
  flush();

  if (pages.length === 0) pages.push({ pageNumber: 1, sectionTitle: work.title, items: [] });
  return pages;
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
