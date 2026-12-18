import type { VolumeGuide } from '../guide';

export const PREPROCESSOR: VolumeGuide = {
  key: 'preprocessador',
  title: 'O pré-processador de C',
  summary:
    '#include, #define, macros com parâmetros, compilação condicional, #pragma, #error e #embed. Referência em inglês, com apresentação e exercícios em português.',
  objective:
    'Usar o pré-processador com segurança: inclusão de arquivos, macros, compilação condicional e diagnósticos.',
  intro: [
    'Antes da compilação propriamente dita, o [pré-processador](c/preprocessor.html) trabalha só com o texto: inclui arquivos, troca macros e escolhe que trechos entram. Ele roda na fase 4 das [fases de tradução](c/language/translation_phases.html), e o compilador recebe o resultado como um arquivo único.',
    'As páginas mais usadas são [`#include`](c/preprocessor/include.html), [`#define`](c/preprocessor/replace.html) e a [compilação condicional](c/preprocessor/conditional.html), com `#if` e `#ifdef`. Nas macros com parâmetros, lembre que a troca é de texto: parênteses em volta de cada parâmetro e do corpo inteiro evitam surpresas de precedência.',
  ],
  cards: {
    'c/preprocessor.html': 'As diretivas, e o que o pré-processador faz antes do compilador.',
    'c/preprocessor/conditional.html':
      '`#if`, `#ifdef`, `#ifndef`, `#elif`, `#else` e `#endif`: incluir ou não um trecho conforme uma condição.',
    'c/preprocessor/replace.html':
      '`#define` e `#undef`, macros com parâmetros, os operadores `#` e `##` e as macros predefinidas, como `__FILE__` e `__LINE__`.',
    'c/preprocessor/include.html':
      '`#include <...>` e `#include "..."`, e onde cada forma procura o arquivo.',
    'c/preprocessor/impl.html': '`#pragma` e os pragmas da norma, como `STDC FP_CONTRACT`.',
    'c/preprocessor/line.html':
      '`#line`: trocar o número de linha e o nome de arquivo que aparecem nas mensagens.',
    'c/preprocessor/error.html':
      '`#error` e, no C23, `#warning`: parar a compilação ou só avisar, com uma mensagem.',
    'c/preprocessor/embed.html':
      '`#embed`, do C23: incluir o conteúdo de um arquivo binário como uma lista de bytes.',
  },
  quiz: [
    {
      prompt: 'Quanto vale `r`?',
      code: `#define DOBRO(x) x * 2
int r = DOBRO(1 + 2);`,
      options: ['6', '5', '3', 'Nenhum: é erro de compilação'],
      answer: 1,
      explanation:
        'A macro troca texto: `DOBRO(1 + 2)` vira `1 + 2 * 2`, que vale 5. Com `#define DOBRO(x) ((x) * 2)`, o resultado seria 6.',
      review: 'c/preprocessor/replace.html',
    },
    {
      prompt:
        'Num arquivo de cabeçalho, para que serve o par `#ifndef ARQUIVO_H` / `#define ARQUIVO_H`, fechado por `#endif` no fim?',
      options: [
        'Acelerar a compilação com um cache',
        'Evitar que o conteúdo do cabeçalho entre duas vezes no mesmo arquivo compilado',
        'Marcar o cabeçalho como privado',
        'Dar erro se o arquivo não existir',
      ],
      answer: 1,
      explanation:
        'Na primeira inclusão, `ARQUIVO_H` ainda não existe: o conteúdo entra e define a macro. Nas seguintes, o `#ifndef` é falso e o conteúdo é pulado.',
      review: 'c/preprocessor/conditional.html',
    },
    {
      prompt: 'O que é impresso?',
      code: `#define TEXTO(x) #x
puts(TEXTO(ola));`,
      options: ['`ola`', '`TEXTO(ola)`', 'Nada: `ola` não foi declarado', '`x`'],
      answer: 0,
      explanation:
        'O operador `#` transforma o argumento da macro numa string: `TEXTO(ola)` vira `"ola"`.',
      review: 'c/preprocessor/replace.html',
    },
    {
      prompt: 'Qual a diferença entre `#include <stdio.h>` e `#include "meu.h"`?',
      options: [
        'Nenhuma',
        'A forma com aspas faz primeiro uma busca própria (em geral, na pasta do arquivo atual) e, se não achar, procura como a forma com `< >`',
        'A forma com `< >` só aceita arquivos `.h`',
        'A forma com aspas só existe em C++',
      ],
      answer: 1,
      explanation:
        'Os dois lugares de busca são definidos pelo compilador. A forma com aspas costuma começar pela pasta do arquivo que inclui e, se falhar, repete a busca como se fosse `< >`.',
      review: 'c/preprocessor/include.html',
    },
    {
      prompt: 'Em que momento as macros são expandidas?',
      options: [
        'Na ligação, depois da compilação',
        'Na fase 4 da tradução, antes de o programa ser analisado',
        'Durante a execução do programa',
        'Na fase 1, junto com a leitura dos caracteres',
      ],
      answer: 1,
      explanation:
        'As diretivas são executadas e as macros expandidas na fase 4. Antes disso, as linhas terminadas em `\\` já foram emendadas (fase 2) e os comentários viraram espaço (fase 3).',
      review: 'c/language/translation_phases.html',
    },
  ],
};
