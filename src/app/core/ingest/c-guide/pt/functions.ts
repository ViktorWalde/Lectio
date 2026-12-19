import type { VolumeGuide } from '../../guide';

export const FUNCTIONS: VolumeGuide = {
  key: 'funcoes',
  title: 'Funções em C',
  summary:
    'Declaração e definição de funções, prototypes, passagem por valor, inline, _Noreturn e funções variadic. Em português, com o original em inglês a um toque.',
  objective:
    'Declarar, definir e chamar funções, e entender prototypes, passagem por valor e funções variadic.',
  intro: [
    'Uma função dá nome a um bloco de statements (o corpo) e a uma lista de parâmetros. A [visão geral](c/language/functions.html) e as páginas de [declaração](c/language/function_declaration.html) e [definição](c/language/function_definition.html) cobrem o essencial: prototypes, parâmetros e o fato de que, em C, todo argumento é passado por valor. Para alterar um objeto de quem chamou, a função recebe um ponteiro para ele.',
    'As outras três páginas são mais específicas: [`inline`](c/language/inline.html), [`_Noreturn`](c/language/_Noreturn.html) e as [funções variadic](c/language/variadic.html), como `printf`, com `va_start`, `va_arg` e `va_end`.',
  ],
  cards: {
    'c/language/functions.html':
      'O que é uma função em C, e por que os argumentos são sempre cópias.',
    'c/language/function_declaration.html':
      'Prototypes, a lista de parâmetros e a diferença entre `f()` e `f(void)` antes do C23.',
    'c/language/function_definition.html':
      'O corpo da função, os parâmetros como variáveis locais e o identificador `__func__`.',
    'c/language/inline.html':
      '`inline`: a sugestão de expandir a chamada no lugar, e as regras de linkage que vêm com ela.',
    'c/language/_Noreturn.html':
      '`_Noreturn`: funções que não retornam, como `exit` e `abort`. Obsoleto no C23, que usa o attribute `[[noreturn]]`.',
    'c/language/variadic.html':
      'Funções variadic, com número variável de argumentos, como `printf`, e as macros de `<stdarg.h>`.',
  },
  quiz: [
    {
      prompt: 'O que é impresso?',
      code: `#include <stdio.h>

void dobra(int n) { n = n * 2; }

int main(void) {
    int x = 5;
    dobra(x);
    printf("%d\\n", x);
}`,
      options: ['5', '10', '0', 'Depende do compilador'],
      answer: 0,
      explanation:
        'Em C, os argumentos são passados por valor: `n` é uma cópia de `x`. Para alterar `x`, a função teria de receber `int *` e ser chamada com `dobra(&x)`.',
      review: 'c/language/functions.html',
    },
    {
      prompt: 'Antes do C23, o que `int f();` dizia sobre os parâmetros de `f`?',
      options: [
        'Que `f` não recebe parâmetros',
        'Nada: era uma declaração sem prototype, e as chamadas não eram conferidas',
        'Que `f` recebe um `int`',
        'Que `f` é variadic',
      ],
      answer: 1,
      explanation:
        'Até o C17, `()` numa declaração queria dizer “parâmetros não informados”, e o compilador não conferia as chamadas; “nenhum parâmetro” se escrevia `(void)`. No C23, `()` passou a significar o mesmo que `(void)`.',
      review: 'c/language/function_declaration.html',
    },
    {
      prompt: 'Num parâmetro, como é tratado `int v[10]`?',
      options: [
        'Como um array de 10 `int`, copiado na chamada',
        'Como um ponteiro para `int`; o 10 não conta',
        'Como um VLA',
        'Não é tratado: arrays não podem ser parâmetros',
      ],
      answer: 1,
      explanation:
        'Um parâmetro declarado como array é ajustado para ponteiro para o elemento. Por isso, dentro da função, `sizeof v` dá o tamanho de um ponteiro, não o do array.',
      review: 'c/language/array.html',
    },
    {
      prompt: 'Para que serve `va_end` numa função variadic?',
      options: [
        'Devolve o último argumento',
        'Encerra o uso da `va_list` aberta com `va_start`, e precisa ser chamada antes de a função retornar',
        'Conta quantos argumentos foram passados',
        'É opcional e não faz nada',
      ],
      answer: 1,
      explanation:
        'Cada `va_start` (ou `va_copy`) precisa de um `va_end` na mesma função. A linguagem não informa quantos argumentos vieram: a função descobre por outro meio, como o texto de formato do `printf`.',
      review: 'c/language/variadic.html',
    },
    {
      prompt: 'Qual destas funções da biblioteca padrão nunca volta para quem a chamou?',
      options: ['`printf`', '`exit`', '`malloc`', '`strlen`'],
      answer: 1,
      explanation:
        '`exit` encerra o programa. Por isso ela é declarada com `_Noreturn` (no C23, com o attribute `[[noreturn]]`, que tomou o lugar do `_Noreturn`, agora obsoleto). Com essa marca, o compilador não precisa preparar a volta da chamada e avisa se uma função marcada assim tiver um caminho que retorna.',
      review: 'c/language/_Noreturn.html',
    },
  ],
};
