/**
 * O que cada licença deixa o Lectiolume fazer com o texto de uma fonte publicada num site
 * aberto. Política em docs/11-politica-de-conteudo.md; não é parecer jurídico.
 */
export interface LicenseTerms {
  /** Identificador SPDX; LicenseRef-* para termos próprios de quem publica. */
  readonly spdx: string;
  readonly name: string;
  readonly url: string;
  /** Publicar o texto original no Lectiolume. */
  readonly republish: boolean;
  /** Publicar uma tradução (a licença precisa permitir adaptação). */
  readonly translate: boolean;
  /** A tradução sai na mesma licença do original. */
  readonly shareAlike: boolean;
  /** O que precisa acompanhar o texto publicado (créditos, cópia da licença...). */
  readonly obligations: readonly string[];
}

const CREDIT = 'crédito: autor, título e link da fonte';
const LICENSE_LINK = 'link para a licença';
const MARK_CHANGES = 'dizer que é tradução e o que mudou';
const SAME_LICENSE = 'tradução publicada na mesma licença';

const creativeCommons = (
  spdx: string,
  name: string,
  url: string,
  shareAlike: boolean,
): LicenseTerms => ({
  spdx,
  name,
  url,
  republish: true,
  translate: true,
  shareAlike,
  obligations: shareAlike
    ? [CREDIT, LICENSE_LINK, MARK_CHANGES, SAME_LICENSE]
    : [CREDIT, LICENSE_LINK, MARK_CHANGES],
});

const referenceOnly = (spdx: string, name: string, url: string, why: string): LicenseTerms => ({
  spdx,
  name,
  url,
  republish: false,
  translate: false,
  shareAlike: false,
  obligations: [why],
});

const TERMS: readonly LicenseTerms[] = [
  creativeCommons(
    'CC-BY-3.0',
    'Creative Commons Atribuição 3.0',
    'https://creativecommons.org/licenses/by/3.0/',
    false,
  ),
  creativeCommons(
    'CC-BY-4.0',
    'Creative Commons Atribuição 4.0',
    'https://creativecommons.org/licenses/by/4.0/',
    false,
  ),
  creativeCommons(
    'CC-BY-SA-3.0',
    'Creative Commons Atribuição-CompartilhaIgual 3.0',
    'https://creativecommons.org/licenses/by-sa/3.0/',
    true,
  ),
  creativeCommons(
    'CC-BY-SA-4.0',
    'Creative Commons Atribuição-CompartilhaIgual 4.0',
    'https://creativecommons.org/licenses/by-sa/4.0/',
    true,
  ),
  {
    spdx: 'GFDL-1.3-invariants-or-later',
    name: 'GNU Free Documentation License 1.3, com seções invariantes',
    url: 'https://www.gnu.org/licenses/fdl-1.3.html',
    republish: true,
    translate: true,
    shareAlike: true,
    obligations: [
      CREDIT,
      'cópia integral da licença junto da obra',
      'manter as seções invariantes e os textos de capa',
      'histórico das alterações e título diferente do original',
      SAME_LICENSE,
    ],
  },
  {
    spdx: 'Apache-2.0',
    name: 'Apache License 2.0',
    url: 'https://www.apache.org/licenses/LICENSE-2.0',
    republish: true,
    translate: true,
    shareAlike: false,
    obligations: [
      CREDIT,
      'cópia da licença e os avisos de copyright e NOTICE da fonte',
      'aviso nas partes alteradas de que foram alteradas',
    ],
  },
  {
    spdx: 'UPL-1.0',
    name: 'Universal Permissive License 1.0',
    url: 'https://oss.oracle.com/licenses/upl/',
    republish: true,
    translate: true,
    shareAlike: false,
    obligations: [CREDIT, 'aviso de copyright e texto da licença'],
  },
  referenceOnly(
    'CC-BY-NC-ND-4.0',
    'Creative Commons Atribuição-NãoComercial-SemDerivações 4.0',
    'https://creativecommons.org/licenses/by-nc-nd/4.0/',
    'proíbe tradução (SemDerivações) e uso comercial: só citar e linkar',
  ),
  referenceOnly(
    'LicenseRef-isocpp-core-guidelines',
    'Licença da Standard C++ Foundation para as C++ Core Guidelines',
    'https://github.com/isocpp/CppCoreGuidelines/blob/master/LICENSE',
    'só uso pessoal ou interno: só citar e linkar',
  ),
  referenceOnly(
    'LicenseRef-oracle-java-tutorial',
    'Termos da Oracle para o Java Tutorial',
    'https://docs.oracle.com/javase/tutorial/',
    'termos da Oracle não confirmados: só citar e linkar',
  ),
];

const BY_SPDX = new Map(TERMS.map((t) => [t.spdx, t]));

/** Termos de uma licença conhecida; undefined para uma que ninguém analisou ainda. */
export function licenseTerms(spdx: string): LicenseTerms | undefined {
  return BY_SPDX.get(spdx);
}

/** Todas as licenças analisadas, na ordem da tabela. */
export function knownLicenses(): readonly LicenseTerms[] {
  return TERMS;
}

/** Nome curto para a interface: "CC BY-SA 3.0" no lugar do SPDX "CC-BY-SA-3.0". */
export function licenseLabel(spdx: string): string {
  return spdx.startsWith('CC-') ? spdx.replace('CC-', 'CC ').replace(/-(\d)/, ' $1') : spdx;
}
