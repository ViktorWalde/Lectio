import { DestroyRef, Signal, afterRenderEffect, inject } from '@angular/core';

/**
 * As seções longe da tela não são desenhadas (content-visibility: auto, docs-reader.css):
 * abrir uma obra de centenas de páginas fica barato, mas cada seção ocupa uma altura
 * estimada até chegar perto da tela. Quando uma seção acima da leitura é desenhada e muda de
 * altura, o texto na tela pularia. O Chrome e o Firefox compensam sozinhos (scroll
 * anchoring); onde o navegador não faz isso (o Safari), a rolagem anda a mesma diferença.
 *
 * Chame num contexto de injeção (construtor). `displayed` muda quando a obra exibida muda:
 * aí as seções no DOM são outras.
 */
export function keepReadingPlace(root: HTMLElement, displayed: Signal<unknown>): void {
  if (typeof ResizeObserver === 'undefined' || nativeAnchoring()) return;
  const heights = new WeakMap<Element, number>();
  const observer = new ResizeObserver((entries) => {
    let shift = 0;
    for (const entry of entries) {
      const height = entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height;
      const before = heights.get(entry.target);
      heights.set(entry.target, height);
      if (before === undefined || height === before) continue;
      // Já com a altura nova: a seção cresceu (ou encolheu) por baixo, e o fundo dela andou junto.
      const bottomBefore = entry.target.getBoundingClientRect().bottom - (height - before);
      if (bottomBefore <= 0) shift += height - before;
    }
    if (shift !== 0) window.scrollBy({ top: shift, behavior: 'instant' });
  });

  afterRenderEffect(() => {
    displayed();
    observer.disconnect();
    for (const section of root.querySelectorAll('.doc-section')) observer.observe(section);
  });
  inject(DestroyRef).onDestroy(() => observer.disconnect());
}

function nativeAnchoring(): boolean {
  return typeof CSS !== 'undefined' && CSS.supports('overflow-anchor', 'auto');
}
