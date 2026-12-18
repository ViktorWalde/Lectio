import type { VolumeGuide } from '../guide';

export const INITIALIZATION: VolumeGuide = {
  key: 'inicializacao',
  title: 'Inicialização em C',
  summary:
    'Como dar valor inicial a escalares, arrays, structs e unions, com inicializadores designados e a regra do zero. Referência em inglês, com apresentação e exercícios em português.',
  objective:
    'Inicializar escalares, arrays e structs, e saber o que vale um objeto que não tem inicializador.',
  intro: [
    'Inicializar é dar o primeiro valor a um objeto na própria declaração. A [página geral](c/language/initialization.html) responde à pergunta que mais importa: quanto vale um objeto sem inicializador. Os de duração estática começam em zero; os automáticos ficam com valor indeterminado.',
    'As outras três páginas tratam de cada caso: [escalares](c/language/scalar_initialization.html), [arrays](c/language/array_initialization.html) (inclusive a partir de uma string) e [structs e unions](c/language/struct_initialization.html), com os inicializadores designados `.campo = valor` e `[índice] = valor`. São quatro páginas curtas: dá para ler o volume de uma vez.',
  ],
  cards: {
    'c/language/initialization.html':
      'Quando e como um objeto recebe o primeiro valor, e o que acontece sem inicializador.',
    'c/language/scalar_initialization.html': 'Inicializar números e ponteiros, com ou sem chaves.',
    'c/language/array_initialization.html':
      'Listas entre chaves, strings que inicializam arrays de caracteres e índices designados.',
    'c/language/struct_initialization.html':
      'Membros em ordem ou pelo nome (`.x = 1`), structs aninhadas e unions.',
  },
  quiz: [
    {
      prompt: 'Que valores tem `a` depois de `int a[5] = {1, 2};`?',
      options: [
        '`1, 2` e lixo de memória no resto',
        '`1, 2, 0, 0, 0`',
        '`1, 2, 2, 2, 2`',
        'Nenhum: faltam três valores e o código não compila',
      ],
      answer: 1,
      explanation:
        'Quando a lista tem menos valores que o array, os elementos que sobram são inicializados como objetos de duração estática: com zero.',
      review: 'c/language/array_initialization.html',
    },
    {
      prompt: 'Quanto vale `int x;`, declarada dentro de uma função e sem inicializador?',
      options: [
        '0',
        'Valor indeterminado: lê-lo antes de atribuir é um erro',
        '-1',
        'O último valor guardado naquele endereço, garantido',
      ],
      answer: 1,
      explanation:
        'Objetos automáticos sem inicializador ficam com valor indeterminado, e ler esse valor é um erro (em muitos casos, comportamento indefinido). Variáveis globais e `static`, ao contrário, começam em zero.',
      review: 'c/language/initialization.html',
    },
    {
      prompt: 'Quantos elementos tem `s` em `char s[] = "abc";`?',
      options: ['3', '4', '8', 'Nenhum: `s` é um ponteiro'],
      answer: 1,
      explanation:
        'O array recebe os caracteres da string e o terminador nulo `\'\\0\'`: 4 elementos. Já `char *p = "abc";` seria só um ponteiro para o literal.',
      review: 'c/language/array_initialization.html',
    },
    {
      prompt: 'Quanto vale `p.y`?',
      code: `struct ponto { int x, y, z; };
struct ponto p = { .z = 3, .x = 1 };`,
      options: [
        'Indeterminado',
        '0',
        '3',
        'Nenhum: a ordem dos campos foi trocada e o código não compila',
      ],
      answer: 1,
      explanation:
        'Inicializadores designados podem vir em qualquer ordem, e os membros não citados ficam com zero, como em toda inicialização entre chaves.',
      review: 'c/language/struct_initialization.html',
    },
    {
      prompt: 'Qual destas declarações de um array local zera todos os elementos?',
      options: ['`int v[100];`', '`int v[100] = {0};`', '`int v[100] = 0;`', '`int v[100] = {1};`'],
      answer: 1,
      explanation:
        'Com `{0}`, o primeiro elemento recebe 0 e os outros são zerados pela regra da lista incompleta. Sem inicializador, um array local fica indeterminado; `= 0` sem chaves não vale para array; e `{1}` põe 1 no primeiro. No C23, `= {}` também zera tudo.',
      review: 'c/language/array_initialization.html',
    },
  ],
};
