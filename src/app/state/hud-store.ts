import { Injectable, computed, inject, signal } from '@angular/core';

import { BubbleTab, PanelAnchor } from '../core/models';
import { ViewportStore } from './viewport-store';

export type BubbleId = Exclude<BubbleTab, null>;

const RIGHT_ISLAND: ReadonlySet<BubbleTab> = new Set([
  'ergonomics',
  'notebook',
  'timer',
  'shortcuts',
  'pause',
]);

/**
 * Cromo da interface: qual bolha do HUD está aberta (e onde ancorada) e o Modo Foco,
 * que esconde todo o HUD. Ao fechar uma bolha, o foco volta ao botão que a abriu.
 */
@Injectable({ providedIn: 'root' })
export class HudStore {
  private readonly viewport = inject(ViewportStore);

  readonly bubble = signal<BubbleTab>(null);
  readonly anchor = signal<PanelAnchor>('center');
  readonly focusMode = signal(false);

  readonly leftIslandActive = computed(() => this.bubble() === 'toc');
  readonly centerIslandActive = computed(
    () => this.bubble() === 'search' || this.bubble() === 'code',
  );
  readonly rightIslandActive = computed(() => RIGHT_ISLAND.has(this.bubble()));
  /** Altura ocupada pelo HUD no topo: margem para rolar até um trecho sem escondê-lo. */
  readonly offsetPx = computed(() => {
    if (this.focusMode()) return 24;
    return this.viewport.isDesktopHud() ? 80 : 72;
  });

  private trigger: HTMLElement | null = null;

  toggle(tab: BubbleId, anchor: PanelAnchor, ev?: Event): void {
    if (this.bubble() === tab) {
      this.close();
      return;
    }
    this.trigger = ev?.currentTarget instanceof HTMLElement ? ev.currentTarget : null;
    this.open(tab, anchor);
  }

  open(tab: BubbleId, anchor: PanelAnchor = this.anchor()): void {
    this.anchor.set(anchor);
    this.bubble.set(tab);
  }

  /** Troca de aba dentro da bolha já aberta (mantém âncora e gatilho). */
  switchTab(tab: BubbleId): void {
    this.bubble.set(tab);
  }

  close(): void {
    this.bubble.set(null);
    this.trigger?.focus();
    this.trigger = null;
  }

  toggleFocusMode(): void {
    this.focusMode.update((v) => !v);
    if (this.focusMode()) this.close();
  }
}
