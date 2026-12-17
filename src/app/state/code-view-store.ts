import { DestroyRef, Injectable, inject, signal } from '@angular/core';

import { ContentBlock } from '../core/models';
import { copyText, selectContents } from '../core/platform/clipboard';
import { HudStore } from './hud-store';
import { ToastStore } from './toast-store';

const COPIED_FEEDBACK_MS = 1800;

/** Blocos de código: quebra de linha, cópia com fallback e expansão em largura total. */
@Injectable({ providedIn: 'root' })
export class CodeViewStore {
  private readonly hud = inject(HudStore);
  private readonly toast = inject(ToastStore);

  readonly wrap = signal(true);
  readonly copiedBlockId = signal<string | null>(null);
  readonly expanded = signal<ContentBlock | null>(null);
  private copiedTimeout: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.copiedTimeout));
  }

  toggleWrap(): void {
    this.wrap.update((v) => !v);
  }

  expand(block: ContentBlock): void {
    this.expanded.set(block);
    this.hud.open('code', 'center');
  }

  async copy(block: ContentBlock): Promise<void> {
    const text = block.codeContent ?? '';
    if (!text) return;
    if (await copyText(text)) {
      this.copiedBlockId.set(block.id);
      this.toast.show('Código copiado para a área de transferência');
      clearTimeout(this.copiedTimeout);
      this.copiedTimeout = setTimeout(() => this.copiedBlockId.set(null), COPIED_FEEDBACK_MS);
      return;
    }
    const pre = document.querySelector(`pre[data-code-id="${CSS.escape(block.id)}"]`);
    if (pre) selectContents(pre);
    this.toast.show('Trecho selecionado — pressione Ctrl+C para copiar');
  }
}
