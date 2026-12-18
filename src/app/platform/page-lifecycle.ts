import { Injectable } from '@angular/core';

/** Ciclo de vida da página no navegador. */
@Injectable({ providedIn: 'root' })
export class PageLifecycle {
  /**
   * Avisa quando a página vai sumir: fechar a aba, recarregar ou mandar o app do celular
   * para o fundo (onde ele pode ser encerrado sem outro aviso). É a última chance de gravar.
   * Devolve a função que para de avisar.
   */
  onHide(callback: () => void): () => void {
    const onVisibility = () => document.visibilityState === 'hidden' && callback();
    window.addEventListener('pagehide', callback);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', callback);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }
}
