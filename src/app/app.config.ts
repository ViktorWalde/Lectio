import { ViewportScroller } from '@angular/common';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { ReaderRouting } from './state/reader-routing';

/**
 * Angular 22 é zoneless por padrão: a detecção de mudanças é guiada por Signals,
 * sem zone.js. Toda alteração de estado renderizado deve passar por um signal.
 * A rolagem é do app — o leitor restaura a posição salva descontando o HUD, as outras telas
 * abrem no topo —, então nem o roteador nem o navegador rolam a página sozinhos.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideAppInitializer(() => {
      // Com 'auto', o Voltar do navegador rola a página para a posição da entrada de destino
      // antes de o leitor medir onde o usuário parou, e o ponto de leitura vira o topo da obra.
      inject(ViewportScroller).setHistoryScrollRestoration('manual');
      inject(ReaderRouting);
    }),
  ],
};
