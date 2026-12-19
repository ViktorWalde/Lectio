/** Conteúdo publicado: obras, seções e blocos refluíveis. Espelha `works` / `sections` no banco. */

export type WorkFormat = 'documentation' | 'book';

export interface GlossaryEntry {
  term: string;
  category: string;
  definition: string;
  curiosity?: string;
}

/**
 * Destino de um link no texto. Com `workId`, é um trecho do acervo (a obra, a seção e, se for o
 * caso, o bloco), aberto no próprio leitor; com `url`, uma página de fora, numa aba nova.
 */
export interface SegmentLink {
  workId?: string;
  sectionId?: string;
  blockId?: string;
  url?: string;
}

export interface TextSegment {
  text: string;
  glossaryTerm?: string;
  mark?: boolean;
  code?: boolean;
  link?: SegmentLink;
}

export type ContentBlockType =
  'paragraph' | 'heading' | 'list' | 'callout' | 'code' | 'table' | 'cards' | 'quiz';
export type CalloutKind = 'note' | 'tip' | 'warning';

/** Cartão de uma página de apresentação: o título, uma linha sobre o assunto e o destino. */
export interface ContentCard {
  title: string;
  text: TextSegment[];
  link: SegmentLink;
}

/** Pergunta de exercício: alternativas, a certa, a explicação e onde o assunto é explicado. */
export interface QuizQuestion {
  prompt: TextSegment[];
  /** Trecho de código que a pergunta comenta, e a linguagem dele. */
  code?: string;
  codeLanguage?: string;
  options: TextSegment[][];
  /** Índice da alternativa certa em `options`. */
  answer: number;
  explanation: TextSegment[];
  review?: { label: string; link: SegmentLink };
}

/** Compilador e opções de um exemplo executável (ex.: um exemplo de antes do C23, `-std=c17`). */
export interface RunSettings {
  compiler?: 'gcc' | 'clang';
  /** Opções somadas às de sempre (`-O2 -Wall`). */
  options?: string;
}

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
  /** Legenda da tabela. */
  tableCaption?: string;
  tableHeaders?: string[];
  /** Células em texto; `\n` separa as linhas de uma célula. */
  tableRows?: string[][];
  /**
   * Recuo do bloco, em níveis: o texto que a fonte recua sob o anterior (a classificação dos
   * tipos, em que "signed integer types" fica sob "basic types").
   */
  indent?: number;
  /** Subtítulo cuja parte começa recolhida no modo Documentação (ex.: referências à norma). */
  collapsed?: boolean;
  /** Código que é um programa completo: o leitor oferece executá-lo no Compiler Explorer. */
  runnable?: boolean;
  /** Como executar este exemplo, quando não é com o compilador e as opções de sempre. */
  runWith?: RunSettings;
  cards?: ContentCard[];
  quiz?: QuizQuestion;
}

export interface Section {
  id: string;
  order: number;
  title: string;
  estimatedMin: number;
  blocks: ContentBlock[];
  /** Página da fonte que deu origem à seção, quando a obra junta várias páginas. */
  sourceUrl?: string;
  /**
   * Idioma da seção, quando não é o da obra: a apresentação e os exercícios escritos em
   * português numa obra em inglês. O tradutor do navegador não mexe nela.
   */
  language?: string;
}

/**
 * Edição de uma obra (docs/11 §7): o original, no idioma da fonte, ou a tradução. As edições
 * têm as mesmas seções e os mesmos blocos, com os mesmos ids.
 */
export interface WorkEdition {
  language: string;
  kind: 'original' | 'translation';
  /** Arquivo da edição, no manifesto do acervo publicado. */
  file?: string;
}

/** Obra que é um volume de uma série (a linguagem C, dividida por assunto). */
export interface WorkSeries {
  id: string;
  title: string;
  /** Posição na série, a partir de 1. */
  volume: number;
  volumes: number;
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
  series?: WorkSeries;
  /**
   * As edições da obra, a padrão primeiro; esta é a de `language`. Só existe quando há mais de
   * uma: o leitor troca entre elas.
   */
  editions?: WorkEdition[];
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
