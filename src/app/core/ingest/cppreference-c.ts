import { WorkMeta } from '../models';
import { C_GUIDES } from './c-guide';
import { C_EXAMPLES } from './cppreference-c-examples';
import type { ExampleRule } from './examples';
import type { BilingualGuide, GuideLanguage } from './guide';
import type { SeriesSpec } from './series';

/** Arquivo de uma fonte numa versão fixa: o hash garante que a coleta pega sempre o mesmo. */
export interface ArchivePin {
  readonly url: string;
  readonly sha256: string;
  /** Data da versão (AAAA-MM-DD), que vai no rótulo da obra. */
  readonly retrieved: string;
  /** Pasta do arquivo onde ficam as páginas do idioma. */
  readonly root: string;
  /** Pastas a extrair, relativas a `root`. */
  readonly extract: readonly string[];
}

/** Como montar uma obra a partir do arquivo offline do cppreference. */
export interface CppreferencePlan {
  /** Id da fonte em SOURCE_CATALOG: a licença e a regra de uso vêm de lá. */
  readonly sourceId: string;
  readonly archive: ArchivePin;
  /** Página-índice que dá a ordem de leitura. */
  readonly start: string;
  /** O que entra: páginas exatas ou pastas terminadas em `/`. */
  readonly scope: readonly string[];
  readonly codeLanguage: string;
  readonly siteBase: string;
  /** Pasta das edições geradas, relativa a public/content/: um arquivo por volume e idioma. */
  readonly outputDir: string;
  /**
   * A ficha comum aos volumes em cada edição: a tradução em português (a padrão) e o original
   * em inglês. Cada volume troca id, título e resumo.
   */
  readonly work: Readonly<Record<GuideLanguage, WorkMeta>>;
  /** Pasta da tradução (docs/11 §9), relativa à raiz do projeto: um arquivo por seção. */
  readonly translations: string;
  readonly series: SeriesSpec;
  /** O guia escrito para o Lectiolume, nos dois idiomas: apresentação, cartões e exercícios. */
  readonly guides: readonly BilingualGuide[];
  /** Exemplos que o botão Executar trata de outro jeito (conferidos com o GCC 16). */
  readonly examples: readonly ExampleRule[];
}

const RETRIEVED = '2025-02-09';
const LICENSE = 'CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/)';
const ORIGINAL = 'https://en.cppreference.com/w/c/language';

/** O que muda na ficha entre as edições: idioma, autoria, rótulo da versão e crédito. */
const EDITION_TEXT: Readonly<Record<GuideLanguage, Partial<WorkMeta>>> = {
  'pt-BR': {
    language: 'pt-BR',
    author: 'Colaboradores do cppreference.com',
    versionLabel: `cppreference, arquivo de ${RETRIEVED}`,
    topics: ['C', 'Linguagem'],
    attribution: `"C language", do cppreference.com, pelos colaboradores do site, sob a licença ${LICENSE}. Original: ${ORIGINAL}, arquivo offline de ${RETRIEVED}. Adaptado para o Lectiolume: o texto foi traduzido para o português por tradução automática, ainda sem revisão humana, mantendo os termos técnicos em inglês; foi dividido em volumes por assunto e convertido para os blocos do leitor; a navegação do site e os avisos editoriais foram retirados; os links levam à página no Lectiolume ou no site; o botão de execução dos exemplos abre o Compiler Explorer. A apresentação, os exercícios e as notas do Lectiolume foram escritos para o Lectiolume e seguem a mesma licença.`,
  },
  en: {
    language: 'en',
    author: 'cppreference.com contributors',
    versionLabel: `cppreference, archive of ${RETRIEVED}`,
    topics: ['C', 'Language'],
    attribution: `"C language", from cppreference.com, by the site's contributors, under the ${LICENSE} license. Original: ${ORIGINAL}, offline archive of ${RETRIEVED}. Adapted for Lectiolume: the text was split into volumes by topic and converted to the reader's blocks; the site navigation and editorial notices were removed; links lead to the page in Lectiolume or on the site; the Run button opens the examples in Compiler Explorer. The overview, the exercises and the Lectiolume notes were written for Lectiolume and are under the same license.`,
  },
};

/** A ficha comum aos volumes numa edição; cada volume troca id, título e resumo. */
function edition(language: GuideLanguage): WorkMeta {
  return {
    id: 'linguagem-c',
    slug: 'linguagem-c',
    title: 'C language',
    subtitle: '',
    author: '',
    format: 'documentation',
    versionLabel: '',
    language,
    spineColor: '#34495E',
    spineAccent: '#A9C3D6',
    topics: [],
    summary: '',
    licenseCode: 'CC-BY-SA-3.0',
    sourceUrl: ORIGINAL,
    attribution: '',
    ...EDITION_TEXT[language],
  };
}

/**
 * Piloto: a referência da linguagem C (docs/11, § 10), dividida em volumes por assunto.
 * Arquivo offline oficial, listado em Cppreference:Archives e publicado no GitHub por quem
 * mantém o gerador do arquivo. Os assuntos vêm do índice da linguagem (`c/language.html`), na
 * ordem de estudo: expressões antes de comandos, declarações antes de inicialização.
 */
export const CPPREFERENCE_C: CppreferencePlan = {
  sourceId: 'cppreference',
  archive: {
    url: 'https://github.com/PeterFeicht/cppreference-doc/releases/download/v20250209/html-book-20250209.tar.xz',
    sha256: 'ac50671a1f52d7f0ab0911d14450eb35e8c2f812edd0e426b2cd1e3d9db91d6f',
    retrieved: RETRIEVED,
    root: 'reference/en/',
    extract: ['c'],
  },
  start: 'c/language.html',
  scope: [
    'c/language.html',
    'c/language/',
    'c/preprocessor.html',
    'c/preprocessor/',
    'c/keyword.html',
    'c/comment.html',
  ],
  codeLanguage: 'c',
  siteBase: 'https://en.cppreference.com/w/',
  outputDir: 'cppreference-c/',
  work: { 'pt-BR': edition('pt-BR'), en: edition('en') },
  translations: 'content/translations/cppreference-c/pt-BR',
  series: {
    id: 'linguagem-c',
    title: { 'pt-BR': 'Linguagem C', en: 'C language' },
    volumes: [
      { key: 'basicos', categories: ['c/language/basic_concepts.html', 'c/keyword.html'] },
      { key: 'expressoes', categories: ['c/language/expressions.html'] },
      { key: 'comandos', categories: ['c/language/statements.html'] },
      { key: 'declaracoes', categories: ['c/language/declarations.html'] },
      { key: 'inicializacao', categories: ['c/language/initialization.html'] },
      { key: 'funcoes', categories: ['c/language/functions.html'] },
      { key: 'preprocessador', categories: ['c/preprocessor.html'] },
      { key: 'diversos', categories: ['Miscellaneous'] },
    ],
    // O índice não lista estas; a ordem de leitura (quem cita primeiro) as poria longe.
    follows: {
      'c/language/typeof.html': 'c/language/typedef.html',
      'c/language/escape.html': 'c/language/character_constant.html',
    },
    merges: { 'c/language/auto.html': 'c/language/storage_duration.html' },
    drop: ['c/language.html'],
    aliasDirs: ['c/keyword/'],
  },
  guides: C_GUIDES,
  examples: C_EXAMPLES,
};
