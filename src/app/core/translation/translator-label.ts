import { WorkEdition } from '../models';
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

/** Título do ícone numa obra com edições: ele abre a outra edição. */
export function editionLabel(target: Pick<WorkEdition, 'language' | 'kind'>): string {
  return `Ver ${editionName(target)}`;
}

/** Aviso quando a outra edição não chega (rede, arquivo). */
export function editionFailedNotice(edition?: Pick<WorkEdition, 'language' | 'kind'>): string {
  const what = edition ? editionName(edition) : 'a outra edição';
  return `Não foi possível abrir ${what}. Confira a conexão e tente de novo.`;
}

/** A edição pelo nome: "o original em inglês", "a tradução em português". */
export function editionName(edition: Pick<WorkEdition, 'language' | 'kind'>): string {
  const name = languageName(edition.language.split('-')[0].toLowerCase());
  return edition.kind === 'original' ? `o original em ${name}` : `a tradução em ${name}`;
}

/** Aviso quando parte do texto ficou no original; null quando tudo foi traduzido. */
export function untranslatedNotice(failed: number): string | null {
  if (failed <= 0) return null;
  return failed === 1 ? 'Um trecho ficou no original.' : `${failed} trechos ficaram no original.`;
}
