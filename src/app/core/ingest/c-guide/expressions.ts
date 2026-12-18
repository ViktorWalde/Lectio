import type { VolumeGuide } from '../guide';

export const EXPRESSIONS: VolumeGuide = {
  key: 'expressoes',
  title: 'Expressões em C',
  summary:
    'Operadores, constantes, literais, conversões implícitas, ordem de avaliação e precedência. Referência em inglês, com apresentação e exercícios em português.',
  objective:
    'Ler qualquer expressão de C: precedência, conversões implícitas e o que a ordem de avaliação não garante.',
  intro: [
    'Uma expressão é uma conta: operadores aplicados a operandos. Este volume começa pela [visão geral](c/language/expressions.html) e pelas [categorias de valor](c/language/value_category.html) (o que pode ficar à esquerda de uma atribuição), passa pelas constantes e literais e chega aos operadores, um grupo por página.',
    'Três páginas evitam a maior parte dos erros: a [tabela de precedência](c/language/operator_precedence.html), as [conversões implícitas](c/language/conversion.html) (por que `-1 < 1u` é falso) e a [ordem de avaliação](c/language/eval_order.html), que explica por que `i = i++ + 1` não tem resultado definido.',
  ],
  cards: {
    'c/language/expressions.html':
      'O que é uma expressão, os grupos de operadores e as expressões que não são avaliadas, como o operando de `sizeof`.',
    'c/language/value_category.html':
      'Lvalues e não-lvalues: o que designa um objeto e pode receber atribuição.',
    'c/language/eval_order.html':
      'O que a linguagem garante, e o que não garante, sobre a ordem em que os operandos são calculados.',
    'c/language/integer_constant.html':
      'Inteiros no código em decimal, octal, hexadecimal ou binário, os sufixos como `u` e `ll` e o tipo que cada um recebe.',
    'c/language/floating_constant.html':
      'Números de ponto flutuante no código, como `1.5`, `1e-3` e `0x1p4`, e os sufixos `f` e `l`.',
    'c/language/character_constant.html':
      "Caracteres entre aspas simples, como `'a'`, e os prefixos `u8`, `u`, `U` e `L`.",
    'c/language/escape.html':
      'As sequências com barra invertida, como `\\n`, `\\t` e `\\x41`, dentro de caracteres e strings.',
    'c/language/bool_constant.html': '`true` e `false`, que no C23 viraram palavras-chave.',
    'c/language/nullptr.html': '`nullptr`, a constante de ponteiro nulo do C23, com tipo próprio.',
    'c/language/string_literal.html':
      'Strings entre aspas duplas: o tipo, a junção de literais vizinhos e por que não se deve alterá-los.',
    'c/language/compound_literal.html':
      'Objetos sem nome criados no meio de uma expressão, como `(int[]){1, 2, 3}`.',
    'c/language/constant_expression.html':
      'Expressões calculadas na compilação, exigidas em tamanhos de array, rótulos `case` e inicializadores estáticos.',
    'c/language/conversion.html':
      'As conversões que acontecem sozinhas: promoção de inteiros, conversões aritméticas usuais, de array para ponteiro.',
    'c/language/operator_member_access.html':
      '`[]`, `*`, `&`, `.` e `->`: índice, indireção, endereço e acesso a membros.',
    'c/language/operator_logical.html': '`!`, `&&` e `||`, com avaliação em curto-circuito.',
    'c/language/operator_comparison.html':
      '`<`, `>`, `<=`, `>=`, `==` e `!=`, que dão um `int` valendo 0 ou 1.',
    'c/language/operator_arithmetic.html':
      'Soma, multiplicação, divisão, resto, operações bit a bit e deslocamentos, com as regras de estouro.',
    'c/language/operator_assignment.html': 'A atribuição `=` e as compostas, como `+=` e `<<=`.',
    'c/language/operator_incdec.html':
      '`++` e `--`, antes e depois do operando, e o valor que cada forma devolve.',
    'c/language/operator_other.html':
      'Chamada de função, operador vírgula, operador condicional `?:` e os demais.',
    'c/language/sizeof.html': '`sizeof`: o tamanho em bytes de um tipo ou de uma expressão.',
    'c/language/_Alignof.html': '`_Alignof` (`alignof` no C23): o alinhamento que um tipo exige.',
    'c/language/cast.html':
      'Conversão explícita com `(tipo)`, e o que ela pode e não pode converter.',
    'c/language/operator_precedence.html':
      'Precedência e associatividade de todos os operadores numa tabela. Vale ter à mão.',
    'c/language/generic.html': '`_Generic`: escolhe uma expressão conforme o tipo, na compilação.',
  },
  quiz: [
    {
      prompt: 'Quanto vale `7 / 2 * 2`?',
      options: ['7', '6', '8', '7.0'],
      answer: 1,
      explanation:
        '`/` e `*` têm a mesma precedência e associam da esquerda para a direita: `(7 / 2) * 2`. Entre inteiros, `7 / 2` é 3 (a divisão descarta a parte fracionária), e `3 * 2` é 6.',
      review: 'c/language/operator_arithmetic.html',
    },
    {
      prompt: 'O que é impresso, com `int` de 32 bits?',
      code: `unsigned int u = 1;
int i = -1;
if (i < u) puts("menor");
else puts("maior ou igual");`,
      options: [
        '`menor`',
        '`maior ou igual`',
        'Nada: o código não compila',
        'Depende da ordem de avaliação',
      ],
      answer: 1,
      explanation:
        'Nas conversões aritméticas usuais, o `int` vira `unsigned int`: -1 passa a ser 4294967295, o maior valor sem sinal, que não é menor que 1. Compiladores avisam disso com `-Wsign-compare`.',
      review: 'c/language/conversion.html#Usual_arithmetic_conversions',
    },
    {
      prompt: 'Qual destas expressões tem comportamento indefinido?',
      options: ['`i = i + 1`', '`i++, i++`', '`a[i] = i++`', '`f() + g()`'],
      answer: 2,
      explanation:
        'Em `a[i] = i++`, `i` é lido no índice e alterado pelo `i++` sem ordem entre os dois: comportamento indefinido. O operador vírgula põe as duas partes em ordem, e em `f() + g()` só a ordem das chamadas não é especificada, o que não é indefinido.',
      review: 'c/language/eval_order.html',
    },
    {
      prompt: 'Em `p && *p == 0`, o que acontece se `p` for um ponteiro nulo?',
      options: [
        '`*p` é avaliado mesmo assim, e o programa pode quebrar',
        '`*p` não é avaliado: `&&` para no primeiro operando falso',
        'Depende do compilador',
        'É erro de compilação usar ponteiro com `&&`',
      ],
      answer: 1,
      explanation:
        '`&&` avalia primeiro o operando da esquerda e, se ele é falso (aqui, o ponteiro nulo), não avalia o da direita. Por isso esse padrão é o jeito comum de testar o ponteiro antes de usá-lo.',
      review: 'c/language/operator_logical.html',
    },
    {
      prompt: "Qual é o tipo de `'a'` em C?",
      options: ['`char`', '`int`', '`unsigned char`', '`const char`'],
      answer: 1,
      explanation:
        "Em C, uma constante de caractere comum como `'a'` tem tipo `int` (em C++ é `char`). Por isso `sizeof 'a'` costuma dar 4 em C.",
      review: 'c/language/character_constant.html',
    },
    {
      prompt: 'Quanto vale `n`?',
      code: `int a[10];
size_t n = sizeof a / sizeof a[0];`,
      options: ['10', '40', 'O tamanho de um ponteiro dividido por 4', '1'],
      answer: 0,
      explanation:
        'Aqui `a` é o próprio array: `sizeof a` é o tamanho dele inteiro em bytes, e dividir pelo tamanho de um elemento dá o número de elementos. Numa função que recebe o array como parâmetro o truque falha, porque lá o parâmetro é um ponteiro.',
      review: 'c/language/sizeof.html',
    },
  ],
};
