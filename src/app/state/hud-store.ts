import { Injectable, computed, inject, signal } from '@angular/core';

import { BubbleTab, PanelAnchor } from '../core/models';
import { ViewportStore } from '../platform/viewport-store';

export type BubbleId = Exclude<BubbleTab, null>;

const RIGHT_ISLAND: ReadonlySet<BubbleTab> = new Set([
  'ergonomics',
  'notebook',
  'timer',
  'shortcuts',
  'pause',
]);

/** O que recebe o foco de volta ao fechar a bolha: o botão que a abriu. */
interface FocusTarget {
  focus(): void;
}

/** O alvo do evento, se ele puder receber foco (um botão sim; o teclado, não). */
function focusTargetOf(ev?: Event): FocusTarget | null {
  const target = ev?.currentTarget as Partial<FocusTarget> | null | undefined;
  return typeof target?.focus === 'function' ? (target as FocusTarget) : null;
}

/**
 * Cromo da interface: qual bolha do HUD está aberta (e onde ancorada) e o Modo Foco,
 * que esconde todo o HUD. Ao fechar uma bolha, o foco volta ao botão que a abriu.
 */
@Injectable({ providedIn: 'root' })
export class HudStore {
  private readonly viewport = inject(ViewportStore);

  private readonly bubbleState = signal<BubbleTab>(null);
  readonly bubble = this.bubbleState.asReadonly();
  private readonly anchorState = signal<PanelAnchor>('center');
  readonly anchor = this.anchorState.asReadonly();
  private readonly focusModeState = signal(false);
  readonly focusMode = this.focusModeState.asReadonly();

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

  private trigger: FocusTarget | null = null;

  toggle(tab: BubbleId, anchor: PanelAnchor, ev?: Event): void {
    if (this.bubble() === tab) {
      this.close();
      return;
    }
    this.trigger = focusTargetOf(ev);
    this.open(tab, anchor);
  }

  open(tab: BubbleId, anchor: PanelAnchor = this.anchor()): void {
    this.anchorState.set(anchor);
    this.bubbleState.set(tab);
  }

  /** Troca de aba dentro da bolha já aberta (mantém âncora e gatilho). */
  switchTab(tab: BubbleId): void {
    this.bubbleState.set(tab);
  }

  close(): void {
    this.bubbleState.set(null);
    this.trigger?.focus();
    this.trigger = null;
  }

  toggleFocusMode(): void {
    this.focusModeState.update((v) => !v);
    if (this.focusMode()) this.close();
  }

  exitFocusMode(): void {
    this.focusModeState.set(false);
  }
}
