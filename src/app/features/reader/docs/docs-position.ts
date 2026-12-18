/** Medições e rolagens do Modo Documentação, restritas ao elemento do leitor. */
export class DocsPosition {
  constructor(private readonly root: HTMLElement) {}

  /**
   * O bloco sendo lido: o primeiro que ainda não terminou acima da linha `offsetPx`. Quando a
   * linha cai num título de seção, é o primeiro bloco da seção nova, não o fim da anterior.
   */
  blockAtTop(offsetPx: number): { blockId: string; sectionId: string } | null {
    // Primeiro a seção, depois os blocos só dela: medir um bloco de uma seção que não está
    // desenhada (content-visibility) obrigaria o navegador a desenhá-la.
    const section = firstBelow(this.root.querySelectorAll<HTMLElement>('.doc-section'), offsetPx);
    const blocks = (section ?? this.root).querySelectorAll<HTMLElement>(
      '.doc-block[data-block-id]',
    );
    const reading = firstBelow(blocks, offsetPx);
    const blockId = reading?.dataset['blockId'];
    const sectionId = reading?.dataset['sectionId'];
    return blockId && sectionId ? { blockId, sectionId } : null;
  }

  /**
   * Resolve quando as fontes da web chegaram. Antes disso o texto ainda muda de altura, e um
   * destino calculado agora sai do lugar (a seção pedida acabava sob o HUD).
   */
  fontsReady(): Promise<unknown> {
    return document.fonts?.ready ?? Promise.resolve();
  }

  /** Alguma fonte usada no layout ainda está baixando: o texto vai mudar de altura. */
  fontsLoading(): boolean {
    return document.fonts?.status === 'loading';
  }

  /**
   * Rola até o elemento `id`, deixando `gapPx` livres acima. Devolve false se não existe.
   * Salto longo vai direto, mesmo se pedido suave: no caminho, as seções que entram na tela
   * assumem a altura real (content-visibility) e o destino, já calculado, ficaria fora do lugar.
   */
  scrollTo(id: string, gapPx: number, behavior: ScrollBehavior): boolean {
    const el = this.root.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (!el) return false;
    drawAbove(el);
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - gapPx);
    const far = Math.abs(top - window.scrollY) > window.innerHeight * SMOOTH_MAX_SCREENS;
    window.scrollTo({ top, behavior: far ? 'instant' : behavior });
    return true;
  }

  scrollToRatio(ratio: number): void {
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: Math.round(maxScroll * ratio), behavior: 'instant' });
  }
}

/** Até quantas telas de distância o salto pode ser suave. */
const SMOOTH_MAX_SCREENS = 2;

/** O primeiro elemento que ainda não terminou acima da linha; se todos terminaram, o último. */
function firstBelow(list: NodeListOf<HTMLElement>, lineY: number): HTMLElement | undefined {
  const items = Array.from(list);
  return items.find((el) => el.getBoundingClientRect().bottom > lineY) ?? items.at(-1);
}

/**
 * Seções longe da tela ficam sem desenhar, com uma altura estimada (content-visibility,
 * docs-reader.css). Depois de rolar, as que ficam logo acima do destino entram na margem de
 * desenho e assumem a altura real, e o trecho sairia do lugar. Por isso a seção do destino e
 * as de cima, até uma tela e meia, são desenhadas antes da medida, e continuam assim.
 */
function drawAbove(target: HTMLElement): void {
  let section = target.closest<HTMLElement>('.doc-section');
  if (!section) return;
  section.style.contentVisibility = 'visible';
  let covered = target.getBoundingClientRect().top - section.getBoundingClientRect().top;
  while (covered < window.innerHeight * 1.5) {
    const previous: Element | null = section.previousElementSibling;
    if (!(previous instanceof HTMLElement) || !previous.classList.contains('doc-section')) return;
    section = previous;
    section.style.contentVisibility = 'visible';
    covered += section.getBoundingClientRect().height;
  }
}
