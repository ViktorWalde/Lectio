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

export type ContentBlockType = 'paragraph' | 'callout' | 'code' | 'table';
export type CalloutKind = 'note' | 'tip' | 'warning';

export interface ContentBlock {
  id: string;
  type: ContentBlockType;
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
  spineColor: string;
  spineAccent: string;
  topics: string[];
  summary: string;
  /** Identificador SPDX (ex.: CC-BY-SA-4.0). */
  licenseCode: string;
  sourceUrl: string;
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
