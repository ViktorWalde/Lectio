import { Provider } from '@angular/core';

import { KEY_VALUE_STORAGE } from '../platform/storage';
import { memoryStorage } from './memory-storage';

/** Cada TestBed com o seu armazenamento vazio, sem tocar o localStorage do ambiente. */
export function provideMemoryStorage(): Provider {
  return { provide: KEY_VALUE_STORAGE, useFactory: memoryStorage };
}

/**
 * Redimensiona a janela do jsdom e avisa como o navegador avisa (evento resize): o
 * ViewportStore só muda assim. Passe as duas medidas, para o teste não herdar a altura
 * deixada por outro.
 */
export function resizeWindow(width: number, height: number): void {
  Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: height, configurable: true });
  window.dispatchEvent(new Event('resize'));
}
