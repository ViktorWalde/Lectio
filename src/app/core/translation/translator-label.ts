import { TranslationPair } from './translate-work';

/** off: texto original · downloading: o navegador baixa o modelo · translating · on: tudo traduzido. */
export type TranslationPhase = 'off' | 'downloading' | 'translating' | 'on';

const LANGUAGE_NAMES: Readonly<Record<string, string>> = { pt: 'português', en: 'inglês' };

/** Nome do idioma para quem lê ("inglês"); vazio para um código desconhecido. */
export function languageName(code: string | undefined): string {
  return LANGUAGE_NAMES[code ?? ''] ?? '';
}

/** Título e rótulo acessível do ícone do tradutor em cada fase. */
export function translatorLabel(
  phase: TranslationPhase,
  pair: TranslationPair | null,
  downloadPercent: number,
): string {
  const target = languageName(pair?.target);
  switch (phase) {
    case 'downloading':
      return `Baixando o tradutor do navegador (${downloadPercent}%)`;
    case 'translating':
      return `Traduzindo para o ${target}…`;
    case 'on':
      return `Ver o original em ${languageName(pair?.source)}`;
    default:
      return `Traduzir para o ${target} com o tradutor do navegador`;
  }
}

/** Aviso quando parte do texto ficou no original; null quando tudo foi traduzido. */
export function untranslatedNotice(failed: number): string | null {
  if (failed <= 0) return null;
  return failed === 1 ? 'Um trecho ficou no original.' : `${failed} trechos ficaram no original.`;
}
