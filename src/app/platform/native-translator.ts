import { InjectionToken } from '@angular/core';

/** Situação do tradutor do navegador para um par de idiomas (Translator API). */
export type TranslatorAvailability = 'unavailable' | 'downloadable' | 'downloading' | 'available';

/** Um tradutor pronto para um par de idiomas. */
export interface TextTranslator {
  translate(text: string): Promise<string>;
  destroy(): void;
}

/** O tradutor embutido no navegador, que roda no próprio aparelho. */
export interface NativeTranslator {
  availability(source: string, target: string): Promise<TranslatorAvailability>;
  /**
   * Prepara o tradutor, baixando o modelo se preciso (`onProgress` recebe de 0 a 1). Chame
   * direto do clique: baixar o modelo exige um gesto de quem usa.
   */
  create(
    source: string,
    target: string,
    onProgress: (loaded: number) => void,
  ): Promise<TextTranslator>;
}

/** Sem resposta neste tempo, o tradutor conta como indisponível (há navegadores que nunca respondem). */
const AVAILABILITY_TIMEOUT_MS = 3000;

/** A parte da Translator API que o app usa (Chrome 138+ e Edge 148+ no computador). */
interface TranslatorApi {
  availability(options: LanguagePair): Promise<TranslatorAvailability>;
  create(options: LanguagePair & { monitor?(monitor: EventTarget): void }): Promise<TextTranslator>;
}

interface LanguagePair {
  sourceLanguage: string;
  targetLanguage: string;
}

/**
 * Tradutor nativo do navegador; null onde não existe (Safari, Firefox, iPhone) ou fora de
 * contexto seguro. Em teste, troque por um falso.
 */
export const NATIVE_TRANSLATOR = new InjectionToken<NativeTranslator | null>('NATIVE_TRANSLATOR', {
  providedIn: 'root',
  factory: () => {
    const api = (globalThis as { Translator?: TranslatorApi }).Translator;
    return api && globalThis.isSecureContext ? browserTranslator(api) : null;
  },
});

function browserTranslator(api: TranslatorApi): NativeTranslator {
  return {
    availability: (source, target) =>
      settleWithin(
        api.availability({ sourceLanguage: source, targetLanguage: target }),
        AVAILABILITY_TIMEOUT_MS,
        'unavailable',
      ),
    create: (source, target, onProgress) =>
      api.create({
        sourceLanguage: source,
        targetLanguage: target,
        monitor: (monitor) =>
          monitor.addEventListener('downloadprogress', (event) =>
            onProgress((event as ProgressEvent).loaded),
          ),
      }),
  };
}

/** A resposta da promessa, ou `fallback` se ela falhar ou demorar mais que `ms`. */
function settleWithin<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}
