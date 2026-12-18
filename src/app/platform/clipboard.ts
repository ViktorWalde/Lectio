import { Injectable } from '@angular/core';

/** Área de transferência do sistema. */
@Injectable({ providedIn: 'root' })
export class SystemClipboard {
  /**
   * Copia texto com degradação em camadas:
   * 1. Clipboard API (exige contexto seguro);
   * 2. textarea oculta + execCommand('copy') (navegadores antigos, http local).
   * Devolve false quando nenhuma funcionou: o chamador decide o plano C (ex.: selecionar o trecho).
   */
  async copy(text: string): Promise<boolean> {
    if (!text) return false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // segue para o fallback
    }
    return copyWithTextarea(text);
  }
}

function copyWithTextarea(text: string): boolean {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.top = '-9999px';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  try {
    ta.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    ta.remove();
  }
}

/** Seleciona o conteúdo de um elemento para o usuário copiar manualmente (Ctrl+C). */
export function selectContents(el: Element): void {
  const range = document.createRange();
  range.selectNodeContents(el);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
}
