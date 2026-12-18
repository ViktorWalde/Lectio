import { BookPage, TurnDirection } from '../models';
import { firstPageOfSpread } from './pagination';

export interface SpreadPages {
  readonly left: BookPage | null;
  readonly right: BookPage | null;
}

/**
 * Onde cada página fica durante uma virada.
 * `under`: páginas fixas por baixo da folha; `leafFront`/`leafBack`: as duas faces da folha.
 */
export interface TurnPlan {
  readonly direction: TurnDirection;
  readonly under: SpreadPages;
  readonly leafFront: BookPage | null;
  readonly leafBack: BookPage | null;
}

/** Uma virada de página em curso. `interactive`: o dedo/ponteiro controla o progresso. */
export interface PageTurn {
  readonly id: number;
  readonly from: number;
  readonly to: number;
  /** Bloco de destino (o pedido, ou o primeiro da abertura): o ponto de leitura ao terminar. */
  readonly toBlockId: string | null;
  readonly plan: TurnPlan;
  readonly interactive: boolean;
}

export function spreadPages(
  pages: readonly BookPage[],
  spreadIndex: number,
  twoPage: boolean,
): SpreadPages {
  const first = firstPageOfSpread(spreadIndex, twoPage);
  return { left: pages[first] ?? null, right: twoPage ? (pages[first + 1] ?? null) : null };
}

/**
 * Duas páginas: a folha dobra e passa para o outro lado da lombada levando a página da
 * direita (próxima) ou da esquerda (anterior); por baixo já aparecem as páginas de destino.
 * Página única: a folha é a página que sai (próxima) ou a que entra (anterior), com verso em branco.
 */
export function planTurn(
  pages: readonly BookPage[],
  from: number,
  to: number,
  twoPage: boolean,
): TurnPlan {
  const direction: TurnDirection = to > from ? 'next' : 'prev';
  const a = spreadPages(pages, from, twoPage);
  const b = spreadPages(pages, to, twoPage);
  if (twoPage) {
    return direction === 'next'
      ? { direction, under: { left: a.left, right: b.right }, leafFront: a.right, leafBack: b.left }
      : {
          direction,
          under: { left: b.left, right: a.right },
          leafFront: a.left,
          leafBack: b.right,
        };
  }
  return direction === 'next'
    ? { direction, under: { left: b.left, right: null }, leafFront: a.left, leafBack: null }
    : { direction, under: { left: a.left, right: null }, leafFront: b.left, leafBack: null };
}
