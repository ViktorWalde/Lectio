import { Signal, afterRenderEffect } from '@angular/core';

/**
 * Trava a altura do livro enquanto uma página vira. As páginas têm alturas diferentes:
 * sem a trava, o livro mudaria de tamanho no primeiro quadro (quando as páginas de baixo
 * trocam) e a folha dobraria sobre um livro que encolhe ou cresce. Durante a virada as
 * quatro páginas estão no DOM (duas embaixo, duas nas faces da folha), então a maior
 * delas dá a altura. Ao terminar, a trava sai e o livro assume a altura da nova abertura.
 *
 * Fases globais do afterRender: a trava é escrita antes de a virada medir o palco.
 * Chame num contexto de injeção (construtor).
 */
export function lockHeightWhileTurning(
  /** A virada em curso; cada nova virada (mesmo encadeada) mede de novo. */
  turn: Signal<object | null>,
  stage: () => HTMLElement,
  grid: () => HTMLElement,
): void {
  afterRenderEffect({
    // Para cima, no pixel: a trava nunca encolhe o livro (o layout encaixa em 1/64 px).
    earlyRead: () => (turn() ? Math.ceil(tallestSheet(stage())) : null),
    write: (height) => {
      const h = height();
      grid().style.minHeight = h === null ? '' : `${h}px`;
    },
  });
}

/**
 * Altura natural de cada página: a atual mais o que o conteúdo transborda. (O
 * `scrollHeight` da folha não serve: transbordar só até o padding de baixo não conta.)
 * As faces da folha já têm a largura da página (container units no palco da virada).
 * Tudo pela altura calculada: tem fração (offsetHeight e scrollHeight arredondam, e a
 * trava encolheria o livro em até meio pixel) e ignora a rotação das faces da folha.
 */
function tallestSheet(stage: HTMLElement): number {
  const sheets = stage.querySelectorAll<HTMLElement>('.book-sheet');
  return Math.max(
    0,
    ...Array.from(sheets, (sheet) => {
      const inner = sheet.querySelector<HTMLElement>('.book-page-inner');
      const overflow = inner ? Math.max(0, contentHeight(inner) - heightOf(inner)) : 0;
      return heightOf(sheet) + overflow;
    }),
  );
}

/** Altura dos filhos empilhados, com margens: o que a página precisa para não cortar nada. */
function contentHeight(inner: HTMLElement): number {
  return Array.from(inner.children).reduce((sum, child) => {
    const style = getComputedStyle(child);
    return (
      sum + parseFloat(style.height) + parseFloat(style.marginTop) + parseFloat(style.marginBottom)
    );
  }, 0);
}

function heightOf(el: Element): number {
  return parseFloat(getComputedStyle(el).height);
}
