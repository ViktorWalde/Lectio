import { TestBed } from '@angular/core/testing';

import { ContentBlock } from '../core/models';
import { SystemClipboard } from '../platform/clipboard';
import { CodeViewStore } from './code-view-store';
import { ToastStore } from './toast-store';

const block = { id: 'b1', type: 'code', codeContent: 'int main() {}' } as ContentBlock;

/** A área de transferência do sistema, trocada por uma que aceita ou recusa a cópia. */
function setup(copies: boolean): { copy: ReturnType<typeof vi.fn> } {
  const clipboard = { copy: vi.fn(async () => copies) };
  TestBed.configureTestingModule({
    providers: [{ provide: SystemClipboard, useValue: clipboard }],
  });
  return clipboard;
}

describe('CodeViewStore.copy', () => {
  afterEach(() => vi.useRealTimers());

  it('copia o código e marca o bloco como copiado por um instante', async () => {
    vi.useFakeTimers();
    const clipboard = setup(true);
    const store = TestBed.inject(CodeViewStore);
    const selectByHand = vi.fn();

    await store.copy(block, selectByHand);
    expect(clipboard.copy).toHaveBeenCalledWith('int main() {}');
    expect(store.copiedBlockId()).toBe('b1');
    expect(selectByHand).not.toHaveBeenCalled();

    vi.advanceTimersByTime(2000);
    expect(store.copiedBlockId()).toBeNull();
  });

  it('se o navegador recusa, seleciona o trecho na tela e explica o Ctrl+C', async () => {
    setup(false);
    const store = TestBed.inject(CodeViewStore);
    const selectByHand = vi.fn();

    await store.copy(block, selectByHand);
    expect(selectByHand).toHaveBeenCalledTimes(1);
    expect(store.copiedBlockId()).toBeNull();
    expect(TestBed.inject(ToastStore).message()).toContain('Ctrl+C');
  });

  it('bloco sem código não tenta copiar', async () => {
    const clipboard = setup(true);
    await TestBed.inject(CodeViewStore).copy({ ...block, codeContent: '' }, vi.fn());
    expect(clipboard.copy).not.toHaveBeenCalled();
  });
});
