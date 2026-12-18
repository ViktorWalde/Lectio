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
  return (item.isSectionStart ? SECTION_HEADING_WEIGHT : 0) + bodyWeight(item.block);
}

type Block = BookPageItem['block'];

/** Peso por tipo de bloco, a partir do tamanho do texto; o que não está aqui é texto corrido. */
const WEIGHTS: Partial<Record<Block['type'], (block: Block, textLen: number) => number>> = {
  code: (_, len) => 240 + Math.min(360, len * 0.55),
  table: () => 260,
  heading: () => 80,
  // Cada item começa numa linha nova: conta a linha que sobra no fim de cada um.
  list: (b, len) => Math.max(100, len * 1.05 + (b.listItems?.length ?? 0) * 40),
  // Um cartão por linha no modo Livro: título e uma linha de texto.
  cards: (b) => 60 + (b.cards?.length ?? 0) * 90,
  // Alternativas em botões e a explicação, que já ocupa o espaço antes da resposta.
  quiz: (b, len) => 220 + len * 1.2 + (b.quiz?.options.length ?? 0) * 40,
};

function bodyWeight(block: Block): number {
  const textLen = extractBlockText(block).length;
  return WEIGHTS[block.type]?.(block, textLen) ?? Math.max(100, textLen * 1.05);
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
 * página corrente, abre a próxima (maior que a página, fica sozinho nela). Um subtítulo não
 * fica sozinho no pé da página: desce com o bloco que ele abre, se os dois cabem juntos.
 * `sizeOf` e `capacity` na mesma unidade. Sempre devolve ao menos uma página.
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
    if (page.length > 0 && used + size > capacity) {
      const last = page[page.length - 1];
      const lastSize = sizeOf(last);
      const carry = page.length > 1 && last.block.type === 'heading' && lastSize + size <= capacity;
      if (carry) page.pop();
      flush();
      if (carry) {
        page.push(last);
        used = lastSize;
      }
    }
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
