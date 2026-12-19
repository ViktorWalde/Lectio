import type { VolumeGuide } from '../../guide';

export const DECLARATIONS: VolumeGuide = {
  key: 'declaracoes',
  title: 'Declarações em C',
  summary:
    'Ponteiros, arrays, structs, unions, enums, qualifiers, storage duration e linkage, typedef e attributes. Em português, com o original em inglês a um toque.',
  objective:
    'Ler e escrever declarações de C: ponteiros, arrays, structs, qualifiers, storage duration e linkage.',
  intro: [
    'Toda variável, função e tipo de C nasce numa declaração. A página de [declarações](c/language/declarations.html) explica a forma geral, com specifiers de um lado e declarators do outro: é ela que torna legível algo como `int *(*f)(void)`.',
    'Depois vêm os tipos construídos a partir de outros ([ponteiros](c/language/pointer.html), [arrays](c/language/array.html), [structs](c/language/struct.html), [unions](c/language/union.html), [enums](c/language/enum.html)), os qualifiers (`const`, `volatile`, `restrict`, `_Atomic`) e os [storage-class specifiers](c/language/storage_duration.html), que decidem a storage duration (por quanto tempo o objeto existe) e o linkage (se o mesmo nome em outro scope ou em outro arquivo se refere à mesma entidade). Onde o nome é visível é o scope, que depende do lugar da declaração. Os attributes do C23, no fim, podem esperar a segunda leitura.',
  ],
  cards: {
    'c/language/declarations.html':
      'A forma geral de uma declaração: specifiers, declarators e como ler as declarações compostas.',
    'c/language/constexpr.html': '`constexpr`, do C23: objetos com valor fixado na compilação.',
    'c/language/pointer.html':
      'Ponteiros para objetos e para funções, o null pointer e o ponteiro para `void`.',
    'c/language/array.html':
      'Arrays de tamanho fixo, variável (VLA) e desconhecido, e como eles viram ponteiros.',
    'c/language/enum.html':
      'Enums: integer constants com nome e, no C23, com tipo subjacente fixo.',
    'c/language/storage_duration.html':
      '`auto`, `register`, `static`, `extern` e `_Thread_local`: storage duration e linkage. Inclui a página curta sobre `auto`.',
    'c/language/const.html':
      '`const`: objetos que não mudam depois de inicializados, e ponteiros para `const`.',
    'c/language/static_storage_duration.html':
      'Static storage duration: objetos que existem do início ao fim do programa.',
    'c/language/file_scope.html':
      'File scope: nomes declarados fora de qualquer função, visíveis até o fim do arquivo.',
    'c/language/thread_storage_duration.html':
      'Thread storage duration: objetos com uma cópia por thread.',
    'c/language/volatile.html':
      '`volatile`: acessos que o compilador não pode eliminar nem reordenar entre si, para registradores de hardware e tratadores de sinal.',
    'c/language/restrict.html':
      '`restrict`: a promessa de que um ponteiro é o único caminho até aquele objeto, o que libera otimizações.',
    'c/language/struct.html':
      'Structs: membros em sequência, padding, flexible array member e structs anônimas.',
    'c/language/union.html':
      'Unions: membros que ocupam o mesmo espaço, e a leitura de um membro diferente do último escrito (type punning).',
    'c/language/bit_field.html':
      'Bit-fields: membros com largura em bits, e o que fica a critério do compilador.',
    'c/language/_Alignas.html':
      '`_Alignas` (`alignas` no C23): pedir um alignment maior para um objeto.',
    'c/language/typedef.html': '`typedef`: um novo nome para um tipo que já existe.',
    'c/language/typeof.html':
      '`typeof` e `typeof_unqual`, do C23: o tipo de uma expressão, para usar numa declaração.',
    'c/language/_Static_assert.html':
      'Verificações feitas na compilação, com uma mensagem de erro própria.',
    'c/language/atomic.html': '`_Atomic`: tipos com acesso indivisível entre threads.',
    'c/language/extern.html':
      'Definições externas e provisórias (tentative definitions): como uma variável é compartilhada entre arquivos.',
    'c/language/attributes.html': 'A sintaxe `[[...]]` dos attributes, do C23.',
    'c/language/attributes/deprecated.html':
      '`[[deprecated]]`: marca o que não deve mais ser usado.',
    'c/language/attributes/nodiscard.html':
      '`[[nodiscard]]`: pede um aviso quando o valor devolvido é ignorado.',
    'c/language/attributes/maybe_unused.html':
      '`[[maybe_unused]]`: cala o aviso de nome declarado e não usado.',
    'c/language/attributes/noreturn.html':
      '`[[noreturn]]`: funções que nunca voltam, como as que encerram o programa.',
    'c/language/attributes/reproducible.html':
      '`[[unsequenced]]` e `[[reproducible]]`: funções sem side effects, cujas chamadas o compilador pode reaproveitar.',
  },
  quiz: [
    {
      prompt: 'O que declara `int *p, q;`?',
      options: [
        'Dois ponteiros para `int`',
        '`p`, ponteiro para `int`, e `q`, um `int`',
        'Um ponteiro para ponteiro',
        'Nada: é erro de compilação',
      ],
      answer: 1,
      explanation:
        'O `*` faz parte do declarator de `p`, não do tipo base. Por isso `q` é um `int` comum. Para dois ponteiros: `int *p, *q;`.',
      review: 'c/language/declarations.html',
    },
    {
      prompt: 'Qual a diferença entre `const int *p` e `int *const p`?',
      options: [
        'Nenhuma: são a mesma declaração',
        'No primeiro, o `int` não pode ser alterado por meio de `p`; no segundo, `p` não pode passar a apontar para outro lugar',
        'No primeiro, `p` não pode mudar; no segundo, o `int` não pode mudar',
        'Só o segundo compila',
      ],
      answer: 1,
      explanation:
        'Leia da direita para a esquerda: `const int *p` é um ponteiro para `int` constante; `int *const p` é um ponteiro constante para `int`.',
      review: 'c/language/const.html',
    },
    {
      prompt: 'O que três chamadas seguidas a `f()` imprimem?',
      code: `void f(void) {
    static int n = 0;
    n++;
    printf("%d ", n);
}`,
      options: ['`1 1 1`', '`1 2 3`', '`0 1 2`', 'Depende da ordem de avaliação'],
      answer: 1,
      explanation:
        'Com `static`, `n` tem static storage duration: é inicializado uma vez só, antes de o programa começar, e guarda o valor entre as chamadas.',
      review: 'c/language/storage_duration.html',
    },
    {
      prompt: '`sizeof(struct s)` é sempre igual a `sizeof(char) + sizeof(int)`?',
      code: 'struct s { char c; int i; };',
      options: [
        'Sim: a norma proíbe espaço entre os membros',
        'Não: pode haver bytes de padding entre os membros e no fim, por causa do alignment',
        'Sim, exceto em structs que têm arrays',
        'Não: `sizeof` não se aplica a structs',
      ],
      answer: 1,
      explanation:
        'O compilador pode pôr bytes de padding depois de `c` para que `i` fique alinhado. Com `int` de 4 bytes e alignment 4, o comum é `sizeof(struct s)` dar 8.',
      review: 'c/language/struct.html',
    },
    {
      prompt: 'O que faz `extern int contador;` no começo de um arquivo?',
      options: [
        'Define `contador` e reserva memória para ele',
        'Declara `contador` sem defini-lo: a definição está em outro lugar do programa',
        'Torna `contador` visível só neste arquivo',
        'Inicializa `contador` com zero',
      ],
      answer: 1,
      explanation:
        '`extern` sem initializer declara um objeto com external linkage sem defini-lo. A definição, que reserva a memória, fica em um arquivo do programa, e só em um.',
      review: 'c/language/extern.html',
    },
  ],
};
