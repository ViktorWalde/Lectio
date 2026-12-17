/** Medições e rolagens do Modo Documentação, restritas ao elemento do leitor. */
export class DocsPosition {
  constructor(private readonly root: HTMLElement) {}

  /** Último bloco cujo topo já passou da linha `offsetPx` (o bloco sendo lido). */
  blockAtTop(offsetPx: number): { blockId: string; sectionId: string } | null {
    const blocks = this.root.querySelectorAll<HTMLElement>('.doc-block[data-block-id]');
    let best: HTMLElement | undefined = blocks[0];
    for (const el of blocks) {
      if (el.getBoundingClientRect().top > offsetPx) break;
      best = el;
    }
    const blockId = best?.dataset['blockId'];
    const sectionId = best?.dataset['sectionId'];
    return blockId && sectionId ? { blockId, sectionId } : null;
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
