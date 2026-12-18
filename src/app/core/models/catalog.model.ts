/** Conteúdo publicado: obras, seções e blocos refluíveis. Espelha `works` / `sections` no banco. */

export type WorkFormat = 'documentation' | 'book';

export interface GlossaryEntry {
  term: string;
  category: string;
  definition: string;
  curiosity?: string;
}

export interface TextSegment {
  text: string;
  glossaryTerm?: string;
  mark?: boolean;
  code?: boolean;
}

export type ContentBlockType = 'paragraph' | 'heading' | 'list' | 'callout' | 'code' | 'table';
export type CalloutKind = 'note' | 'tip' | 'warning';

export interface ContentBlock {
  id: string;
  type: ContentBlockType;
  /** Subtítulo dentro da seção: 3 abaixo do título da seção, 4 abaixo de um subtítulo 3. */
  headingLevel?: 3 | 4;
  /** Itens de uma lista; cada item é uma linha de texto. */
  listItems?: TextSegment[][];
  listOrdered?: boolean;
  calloutKind?: CalloutKind;
  calloutTitle?: string;
  segments?: TextSegment[];
  language?: string;
  codeTitle?: string;
  codeContent?: string;
  tableHeaders?: string[];
  tableRows?: string[][];
}

export interface Section {
  id: string;
  order: number;
  title: string;
  estimatedMin: number;
  blocks: ContentBlock[];
  /** Página da fonte que deu origem à seção, quando a obra junta várias páginas. */
  sourceUrl?: string;
}

/** Identificação e apresentação de uma obra: o que a ficha e a obra completa têm em comum. */
export interface WorkMeta {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  author: string;
  format: WorkFormat;
  versionLabel: string;
  /** Idioma do texto (BCP 47, ex.: pt-BR, en). Define o par do tradutor do navegador. */
  language: string;
  spineColor: string;
  spineAccent: string;
  topics: string[];
  summary: string;
  /**
   * Identificador SPDX da licença da fonte (ex.: CC-BY-SA-4.0). null: texto de demonstração
   * escrito para o app, sem fonte de terceiros. Só existe no acervo embarcado; no banco a
   * licença é obrigatória (works.license_id NOT NULL).
   */
  licenseCode: string | null;
  /** Página da fonte original; null quando não há fonte de terceiros. */
  sourceUrl: string | null;
  /** Crédito exibido no fim da obra. */
  attribution: string;
}

/** Ficha da obra no manifesto do acervo: estante, busca e "Continuar Lendo" não precisam do texto. */
export interface WorkSummary extends WorkMeta {
  /** Tempo total de leitura estimado, em minutos (soma das seções). */
  estimatedMin: number;
}

/** Obra completa, carregada quando é aberta. */
export interface Work extends WorkMeta {
  sections: Section[];
}
