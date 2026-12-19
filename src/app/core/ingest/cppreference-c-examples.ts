import type { ExampleRule } from './examples';

const SNIPPET = 'trecho de programa, que não compila sozinho';
const PRE_C23 = 'regra de antes do C23, que o GCC 16 só aceita com -std=c17';

/**
 * Exemplos da linguagem C que não rodam como estão no GCC 16 (C23 por padrão), conferidos
 * compilando os 107 exemplos com as opções do botão Executar.
 */
export const C_EXAMPLES: readonly ExampleRule[] = [
  {
    page: 'c/language/statements.html',
    code: '{ // start of a compound statement',
    why: SNIPPET,
    runnable: false,
  },
  {
    page: 'c/language/statements.html',
    code: 'puts("hello"); // expression',
    why: SNIPPET,
    runnable: false,
  },
  {
    page: 'c/language/function_definition.html',
    code: '(char *[]){"abc"',
    why: SNIPPET,
    runnable: false,
  },
  {
    page: 'c/language/operator_other.html',
    code: 'int n = atoi("123");',
    why: SNIPPET,
    runnable: false,
  },
  {
    page: 'c/language/function_declaration.html',
    code: 'int f(int); // external linkage, block scope',
    why: 'falta a definição de f: o programa não liga',
    runnable: false,
  },
  {
    page: 'c/language/function_declaration.html',
    code: 'f(1); // compile-time error',
    why: 'mostra um erro de compilação de propósito',
    runnable: false,
  },
  {
    page: 'c/language/inline.html',
    code: '#include "test.h"',
    why: 'precisa de outro arquivo',
    runnable: false,
  },
  {
    page: 'c/language/storage_duration.html',
    code: 'int x[MAX] = {size};',
    why: 'precisa de outro arquivo',
    runnable: false,
  },
  {
    page: 'c/language/type.html',
    code: '// Translation Unit 1',
    why: 'são três arquivos num bloco só',
    runnable: false,
  },
  {
    page: 'c/preprocessor/embed.html',
    code: '#embed "image.png"',
    why: 'lê arquivos que não existem',
    runnable: false,
  },
  {
    page: 'c/language/arithmetic_types.html',
    code: 'double imaginary z = 3*I;',
    why: 'nenhum compilador comum tem os tipos imaginários',
    runnable: false,
  },
  {
    page: 'c/language/conversion.html',
    code: 'void f(x) int x;',
    why: PRE_C23,
    runWith: { options: '-std=c17' },
  },
  {
    page: 'c/language/operator_other.html',
    code: 'f(1, 1.0f); // UB unless',
    why: PRE_C23,
    runWith: { options: '-std=c17' },
  },
  {
    page: 'c/language/operator_alternative.html',
    code: '%:include <stdio.h>',
    why: 'trigraphs: saíram no C23; o -std=c17 do GCC os aceita',
    runWith: { options: '-std=c17' },
  },
  {
    page: 'c/language/struct_initialization.html',
    code: 'l.t.k is',
    why: 'o GCC imprime 0; a página manda escolher o Clang para ver a saída certa (42)',
    runWith: { compiler: 'clang' },
    note: {
      en: 'The Run button compiles this example with Clang, as the text above suggests. GCC prints `l.t.k is 0`: it lets `.t.l = 41` discard the value that `.t = x` gave to `l.t.k`, the implicit override that the text above rules out.',
      'pt-BR':
        'O botão Executar compila este exemplo com o Clang, como o texto acima sugere. O GCC imprime `l.t.k is 0`: ele deixa `.t.l = 41` descartar o valor que `.t = x` deu a `l.t.k`, a sobrescrita implícita que o texto acima proíbe.',
    },
  },
  {
    page: 'c/language/behavior.html',
    code: '(int*)realloc(p, sizeof(int))',
    why: 'a página manda escolher o Clang: o GCC 16 imprime 22, o Clang imprime a saída mostrada (12)',
    runWith: { compiler: 'clang' },
    note: {
      en: 'The Run button compiles this example with Clang, as the text above suggests. GCC prints `22`: with undefined behavior, each compiler does something different.',
      'pt-BR':
        'O botão Executar compila este exemplo com o Clang, como o texto acima sugere. O GCC imprime `22`: com undefined behavior, cada compilador faz uma coisa.',
    },
  },
  {
    page: 'c/language/behavior.html',
    code: 'Endless loop with no side effects is UB',
    why: 'no GCC 16 e no Clang 23 o loop não termina (condição constante, C11 6.8.5/6)',
    runnable: false,
    note: {
      en: 'The Run button is off for this example: with GCC 16 and Clang 23 the loop runs forever. Since C11, a loop whose condition is a constant expression, like the `1` here, may not be assumed to terminate. The output above came from older versions of Clang.',
      'pt-BR':
        'O botão Executar está desligado neste exemplo: com o GCC 16 e o Clang 23, o loop roda para sempre. Desde o C11, não se pode supor que termina um loop cuja condição é uma constant expression, como o `1` daqui. A saída acima vem de versões antigas do Clang.',
    },
  },
];
