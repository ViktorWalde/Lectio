import { DestroyRef, Injectable, inject, signal } from '@angular/core';

import { ContentBlock } from '../core/models';
import { SystemClipboard } from '../platform/clipboard';
import { HudStore } from './hud-store';
import { ToastStore } from './toast-store';

const COPIED_FEEDBACK_MS = 1800;

/** Blocos de código: quebra de linha, cópia com fallback e expansão em largura total. */
@Injectable({ providedIn: 'root' })
export class CodeViewStore {
  private readonly hud = inject(HudStore);
  private readonly toast = inject(ToastStore);
  private readonly clipboard = inject(SystemClipboard);

  private readonly wrapState = signal(true);
  readonly wrap = this.wrapState.asReadonly();
  private readonly copiedBlockIdState = signal<string | null>(null);
  readonly copiedBlockId = this.copiedBlockIdState.asReadonly();
  private readonly expandedState = signal<ContentBlock | null>(null);
  readonly expanded = this.expandedState.asReadonly();
  private copiedTimeout: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.copiedTimeout));
  }

  toggleWrap(): void {
    this.wrapState.update((v) => !v);
  }

  expand(block: ContentBlock): void {
    this.expandedState.set(block);
    this.hud.open('code', 'center');
  }

  /**
   * Copia o código do bloco. Se o navegador recusar, `selectByHand` seleciona o trecho na
   * tela (quem mostra o código sabe onde ele está) para o usuário copiar com Ctrl+C.
   */
  async copy(block: ContentBlock, selectByHand: () => void): Promise<void> {
    const text = block.codeContent ?? '';
    if (!text) return;
    if (await this.clipboard.copy(text)) {
      this.copiedBlockIdState.set(block.id);
      this.toast.show('Código copiado para a área de transferência');
      clearTimeout(this.copiedTimeout);
      this.copiedTimeout = setTimeout(() => this.copiedBlockIdState.set(null), COPIED_FEEDBACK_MS);
      return;
    }
    selectByHand();
    this.toast.show('Trecho selecionado — pressione Ctrl+C para copiar');
  }
}
