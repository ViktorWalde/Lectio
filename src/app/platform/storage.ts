import { InjectionToken } from '@angular/core';

import { KeyValueStorage } from '../core/storage/local-store';

/**
 * Armazenamento do navegador (`localStorage`); null quando o navegador o bloqueia (modo
 * privado restrito, iframe sandbox): o app segue só em memória. Em teste, troque por um
 * armazenamento em memória.
 */
export const KEY_VALUE_STORAGE = new InjectionToken<KeyValueStorage | null>('KEY_VALUE_STORAGE', {
  providedIn: 'root',
  factory: () => {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null; // acessar o localStorage lança SecurityError quando ele está bloqueado
    }
  },
});
