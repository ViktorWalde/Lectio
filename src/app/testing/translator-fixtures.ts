import { NativeTranslator, TranslatorAvailability } from '../platform/native-translator';

/** Tradutor do navegador falso: o modelo "baixa" quando o teste manda, e a tradução marca o texto. */
export function fakeEngine(availability: TranslatorAvailability = 'downloadable') {
  const calls: string[] = [];
  let finishDownload: () => void = () => undefined;
  let progress: (loaded: number) => void = () => undefined;
  const engine: NativeTranslator = {
    availability: async () => availability,
    create: (_source, _target, onProgress) => {
      progress = onProgress;
      return new Promise((resolve) => {
        finishDownload = () =>
          resolve({
            translate: async (text) => {
              calls.push(text);
              return `EN[${text}]`;
            },
            destroy: () => undefined,
          });
      });
    },
  };
  return {
    engine,
    calls,
    download: (loaded: number) => progress(loaded),
    finish: () => finishDownload(),
  };
}
