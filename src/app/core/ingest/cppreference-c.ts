import { WorkMeta } from '../models';
import { C_GUIDES } from './c-guide';
import type { VolumeGuide } from './guide';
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
  /** Pasta da edição gerada, relativa a public/content/: um arquivo por volume. */
  readonly outputDir: string;
  /** A ficha comum aos volumes; cada volume troca id, título, resumo e temas. */
  readonly work: WorkMeta;
  readonly series: SeriesSpec;
  /** O guia escrito para o Lectiolume: apresentação, cartões e exercícios de cada volume. */
  readonly guides: readonly VolumeGuide[];
}

const RETRIEVED = '2025-02-09';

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
  work: {
    id: 'linguagem-c',
    slug: 'linguagem-c',
    title: 'C language',
    subtitle: 'Referência da linguagem C · cppreference.com',
    author: 'Colaboradores do cppreference.com',
    format: 'documentation',
    versionLabel: `cppreference, arquivo de ${RETRIEVED}`,
    language: 'en',
    spineColor: '#34495E',
    spineAccent: '#A9C3D6',
    topics: ['C', 'Linguagem'],
    summary:
      'A referência da linguagem C do cppreference.com: conceitos básicos, palavras-chave, pré-processador, comandos, expressões, inicialização, declarações e funções, em inglês.',
    licenseCode: 'CC-BY-SA-3.0',
    sourceUrl: 'https://en.cppreference.com/w/c/language',
    attribution: `"C language", do cppreference.com, pelos colaboradores do site, sob a licença CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/). Original: https://en.cppreference.com/w/c/language, arquivo offline de ${RETRIEVED}. Adaptado para o Lectiolume: o texto foi dividido em volumes por assunto e convertido para os blocos do leitor; a navegação do site e os avisos editoriais foram retirados; os links levam à página no Lectiolume ou no site; o botão de execução dos exemplos abre o Compiler Explorer. A apresentação e os exercícios de cada volume foram escritos para o Lectiolume e seguem a mesma licença.`,
  },
  series: {
    id: 'linguagem-c',
    title: 'Linguagem C',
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
};
