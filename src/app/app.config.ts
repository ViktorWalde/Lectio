import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

/**
 * Angular 22 é zoneless por padrão: a detecção de mudanças é guiada por Signals,
 * sem zone.js. Toda alteração de estado renderizado deve passar por um signal.
 */
export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners()],
};
