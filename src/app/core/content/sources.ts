import { licenseTerms } from './licenses';

/**
 * Como o Lectiolume usa uma fonte:
 * - translate: importa o original, numa versão fixa, e publica a tradução revisada em
 *   português; o original fica como opção de leitura.
 * - reference: não republica o texto. O tema vira obra autoral, escrita do zero, que cita
 *   a fonte com link.
 */
export type SourceUse = 'translate' | 'reference';

/** Uma fonte técnica avaliada para o acervo. Política em docs/11-politica-de-conteudo.md. */
export interface SourceRecord {
  readonly id: string;
  readonly title: string;
  readonly publisher: string;
  readonly url: string;
  readonly repository?: string;
  /** Idioma do original (BCP 47). */
  readonly language: string;
  readonly topics: readonly string[];
  /** SPDX da licença; com licença dupla, a que o Lectiolume adota. */
  readonly license: string;
  /** Onde a licença foi lida. */
  readonly licenseEvidence: string;
  /** Mês da leitura (AAAA-MM). Conferir de novo a cada versão nova fixada. */
  readonly licenseCheckedAt: string;
  /** false: a licença não foi confirmada na própria fonte; até confirmar, só referência. */
  readonly licenseConfirmed: boolean;
  readonly note?: string;
}

/** Republica e traduz só o que a licença permite e já foi confirmado na fonte. */
export function sourceUse(source: SourceRecord): SourceUse {
  const terms = licenseTerms(source.license);
  return terms?.republish && terms.translate && source.licenseConfirmed ? 'translate' : 'reference';
}

/** Licença da tradução: a mesma do original, o que sempre cumpre o CompartilhaIgual. */
export function translationLicense(source: SourceRecord): string | null {
  return sourceUse(source) === 'translate' ? source.license : null;
}
