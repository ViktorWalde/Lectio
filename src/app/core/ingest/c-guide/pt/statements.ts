import type { VolumeGuide } from '../../guide';

export const STATEMENTS: VolumeGuide = {
  key: 'comandos',
  title: 'Statements em C',
  summary:
    'if, switch, os loops for, while e do-while, break, continue, goto e return. Em português, com o original em inglês a um toque.',
  objective:
    'Controlar o fluxo de um programa (decisões, loops e saltos) e conhecer as armadilhas de cada um.',
  intro: [
    'Statements são os passos de uma função, executados em sequência. A [visão geral](c/language/statements.html) mostra as famílias: o compound statement (o bloco entre chaves), o expression statement (a expressão terminada em `;`), a seleção (`if`, `switch`), a repetição (`for`, `while`, `do`) e o salto (`break`, `continue`, `goto`, `return`), além dos labels.',
    'As páginas são curtas, e a maioria traz um exemplo que dá para executar. Atenção ao [`switch`](c/language/switch.html): sem `break`, a execução segue para o `case` seguinte, e o attribute [`[[fallthrough]]`](c/language/attributes/fallthrough.html) existe para dizer que isso foi de propósito.',
  ],
  cards: {
    'c/language/statements.html':
      'As famílias de statements, os labels e o compound statement entre chaves.',
    'c/language/if.html': '`if` e `else`, e a qual `if` pertence um `else` quando há dois.',
    'c/language/switch.html':
      'Escolha por valor inteiro com `case` e `default`, e a passagem de um `case` para o seguinte.',
    'c/language/for.html':
      'O loop com inicialização, condição e passo, e a variável declarada no próprio `for`.',
    'c/language/while.html': 'O loop que testa a condição antes de cada volta.',
    'c/language/do.html': 'O loop que testa depois: o corpo roda pelo menos uma vez.',
    'c/language/continue.html':
      'Pula o resto da volta atual: no `for`, segue para o passo e depois para o teste; no `while` e no `do`, direto para o teste.',
    'c/language/break.html': 'Sai do loop ou do `switch` mais interno.',
    'c/language/attributes/fallthrough.html':
      '`[[fallthrough]]`, do C23: avisa que a passagem para o próximo `case` é intencional.',
    'c/language/goto.html':
      'Salto para um label da mesma função, o que ele não pode pular (a declaração de um VLA) e o uso típico: sair de loops aninhados.',
    'c/language/return.html': 'Encerra a função e devolve o valor a quem chamou.',
  },
  quiz: [
    {
      prompt: 'O que é impresso?',
      code: `int x = 2;
switch (x) {
case 1: puts("um");
case 2: puts("dois");
case 3: puts("três");
default: puts("outro");
}`,
      options: ['`dois`', '`dois` e `três`', '`dois`, `três` e `outro`', 'Nada'],
      answer: 2,
      explanation:
        'O `switch` salta para `case 2` e, sem `break`, continua pelos `case` seguintes até o fim do bloco.',
      review: 'c/language/switch.html',
    },
    {
      prompt: 'Quantas vezes o corpo de `do { ... } while (0);` executa?',
      options: ['Nenhuma', 'Uma', 'Infinitas', 'Depende do compilador'],
      answer: 1,
      explanation:
        'O `do-while` testa a condição depois de cada volta, então o corpo roda uma vez antes do primeiro teste. É por isso que macros com vários statements costumam vir dentro de `do { ... } while (0)`.',
      review: 'c/language/do.html',
    },
    {
      prompt: 'O que é impresso?',
      code: `for (int i = 0; i < 5; i++) {
    if (i == 2) continue;
    if (i == 4) break;
    printf("%d ", i);
}`,
      options: ['`0 1 2 3`', '`0 1 3`', '`0 1`', '`0 1 3 4`'],
      answer: 1,
      explanation:
        'Com `i == 2`, o `continue` pula o `printf` e vai para o `i++`. Com `i == 4`, o `break` sai do loop antes de imprimir.',
      review: 'c/language/continue.html',
    },
    {
      prompt: 'A qual `if` pertence o `else`?',
      code: `if (a)
    if (b) puts("x");
else
    puts("y");`,
      options: [
        'Ao `if (a)`, como a indentação sugere',
        'Ao `if (b)`, o mais próximo que ainda não tem `else`',
        'A nenhum: é erro de compilação',
        'Depende do compilador',
      ],
      answer: 1,
      explanation:
        'O `else` pertence ao `if` mais próximo que ainda não tem `else`, sem olhar a indentação. Para ligá-lo ao `if (a)`, ponha chaves em volta do `if (b)`.',
      review: 'c/language/if.html',
    },
    {
      prompt:
        'Uma função `int f(void)` chega ao `}` final sem passar por `return`, e quem chamou usa o valor. O que acontece?',
      options: [
        'Ela devolve 0',
        'Undefined behavior',
        'Erro de compilação, sempre',
        'Ela devolve o último valor calculado',
      ],
      answer: 1,
      explanation:
        'Chegar ao fim de uma função que devolve valor sem passar por `return` só é problema se o valor for usado, e aí o comportamento é undefined behavior. A exceção é `main`: chegar ao fim dela equivale a `return 0`.',
      review: 'c/language/return.html',
    },
  ],
};
