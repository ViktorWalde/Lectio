/** Medições e rolagens do Modo Documentação, restritas ao elemento do leitor. */
export class DocsPosition {
  constructor(private readonly root: HTMLElement) {}

  /**
   * O bloco sendo lido: o primeiro que ainda não terminou acima da linha `offsetPx`. Quando a
   * linha cai num título de seção, é o primeiro bloco da seção nova, não o fim da anterior.
   */
  blockAtTop(offsetPx: number): { blockId: string; sectionId: string } | null {
    const blocks = Array.from(this.root.querySelectorAll<HTMLElement>('.doc-block[data-block-id]'));
    const reading =
      blocks.find((el) => el.getBoundingClientRect().bottom > offsetPx) ?? blocks.at(-1);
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

  /** Rola até o elemento `id`, deixando `gapPx` livres acima. Devolve false se não existe. */
  scrollTo(id: string, gapPx: number, behavior: ScrollBehavior): boolean {
    const el = this.root.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
    if (!el) return false;
    const top = el.getBoundingClientRect().top + window.scrollY - gapPx;
    window.scrollTo({ top: Math.max(0, top), behavior });
    return true;
  }

  scrollToRatio(ratio: number): void {
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: Math.round(maxScroll * ratio), behavior: 'instant' });
  }
}
