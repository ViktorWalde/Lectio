import type { VolumeGuide } from '../../guide';

export const BASICS: VolumeGuide = {
  key: 'basicos',
  title: 'Conceitos básicos de C',
  summary:
    'Como o código vira programa, identificadores, scope, lifetime, tipos, objetos, a função main e undefined behavior. Em português, com o original em inglês a um toque.',
  objective:
    'Entender como um programa em C é traduzido e o que são scope, lifetime, tipo e objeto.',
  intro: [
    'Este volume reúne os conceitos que o resto da referência usa o tempo todo: como o arquivo-fonte passa pelas [translation phases](c/language/translation_phases.html), o que é um [identificador](c/language/identifier.html) e onde ele vale (o [scope](c/language/scope.html)), por quanto tempo um objeto existe (o [lifetime](c/language/lifetime.html)) e como os [tipos](c/language/type.html) se organizam.',
    'Numa primeira leitura, comece pela [função `main`](c/language/main_function.html), siga por scope, lifetime e [tipos aritméticos](c/language/arithmetic_types.html), e deixe o [memory model](c/language/memory_model.html) e a tabela ASCII para consulta. Guarde desde já a ideia de [undefined behavior](c/language/behavior.html): um programa que o comete pode fazer qualquer coisa, inclusive parecer que funciona.',
  ],
  cards: {
    'c/language/basic_concepts.html':
      'O vocabulário que a referência usa, ponto de partida para os termos das outras páginas.',
    'c/comment.html': 'Comentários `/* */` e `//`, e por que os do primeiro tipo não se aninham.',
    'c/language/ascii.html':
      'A tabela ASCII completa, em decimal, octal e hexadecimal. Para consulta.',
    'c/language/charset.html':
      'Os caracteres que todo compilador aceita no código-fonte e como o texto é codificado.',
    'c/language/translation_phases.html':
      'As oito translation phases que levam o arquivo-fonte até o programa: emenda de linhas, pré-processamento, tradução e ligação.',
    'c/language/operator_alternative.html':
      'Grafias alternativas de operadores, como `and` e `<:`, para teclados sem alguns símbolos.',
    'c/language/punctuators.html': 'Cada punctuator da linguagem e onde ele aparece.',
    'c/language/identifier.html':
      'Que identificadores são válidos e quais ficam reservados para o compilador e a biblioteca.',
    'c/language/scope.html':
      'Onde um identificador pode ser usado: block scope, file scope, function scope e function prototype scope.',
    'c/language/lifetime.html':
      'O lifetime: quando um objeto passa a existir e quando deixa de existir.',
    'c/language/name_space.html':
      'Como o compilador acha a declaração de um nome (lookup), e por que labels, tags e membros não se misturam.',
    'c/language/type.html':
      'A classificação dos tipos e os compatible types, composite types e incomplete types.',
    'c/language/arithmetic_types.html':
      'Os tipos de números e caracteres (`bool`, `char`, inteiros, ponto flutuante, complexos) e a faixa de valores de cada um.',
    'c/language/object.html':
      'O que é um objeto, a object representation, o effective type, a regra de strict aliasing e o alignment.',
    'c/language/main_function.html':
      'Onde o programa começa: as formas válidas de `main`, os argumentos e o valor de retorno.',
    'c/language/as_if.html':
      'A as-if rule, que deixa o compilador otimizar à vontade, desde que o comportamento observável não mude.',
    'c/language/behavior.html':
      'Undefined behavior, unspecified behavior e implementation-defined behavior, e o que o otimizador faz com eles.',
    'c/language/memory_model.html':
      'O memory model: bytes, posições de memória e data races entre threads.',
    'c/keyword.html': 'As palavras-chave, cada uma com o link da página que a explica.',
  },
  quiz: [
    {
      prompt:
        'Qual destas formas de `main` todo compilador para ambiente hospedado é obrigado a aceitar?',
      options: [
        '`void main(void)`',
        '`int main(void)`',
        '`char main(int argc)`',
        '`main(char *argv)`',
      ],
      answer: 1,
      explanation:
        'A norma garante `int main(void)` e `int main(int argc, char *argv[])` (ou formas equivalentes). `void main` até compila em alguns compiladores, mas não é portável.',
      review: 'c/language/main_function.html',
    },
    {
      prompt: 'Qual valor `main` devolve?',
      code: `int x = 1;

int main(void) {
    int x = 2;
    {
        int x = 3;
    }
    return x;
}`,
      options: [
        '1',
        '2',
        '3',
        'Nenhum: o programa não compila, porque `x` foi declarado três vezes',
      ],
      answer: 1,
      explanation:
        'Cada `x` vale num scope diferente: o file scope, o block scope do corpo de `main` e o do bloco interno. No `return`, o bloco interno já terminou, e o nome mais próximo é o `x` do corpo de `main`, que vale 2.',
      review: 'c/language/scope.html',
    },
    {
      prompt: 'O que acontece quando quem chamou usa `*f()`?',
      code: `int *f(void) {
    int n = 42;
    return &n;
}`,
      options: [
        'Lê 42, porque o valor continua na memória',
        'Undefined behavior: `n` deixou de existir quando `f` retornou',
        'Erro de compilação, sempre',
        'Lê 0, porque a memória é zerada na saída da função',
      ],
      answer: 1,
      explanation:
        '`n` tem automatic storage duration: o lifetime dele acaba quando a função retorna. O ponteiro devolvido fica pendurado, e usá-lo é undefined behavior, mesmo quando parece funcionar.',
      review: 'c/language/lifetime.html',
    },
    {
      prompt:
        'Por que o compilador pode apagar um teste como `if (x + 1 < x)`, quando `x` é um `int`?',
      options: [
        'Porque o overflow de inteiro com sinal é undefined behavior, e o compilador pode supor que ele não acontece',
        'Porque a norma define que `x + 1` é sempre maior que `x`',
        'Porque comparações entre `int` são resolvidas pelo pré-processador',
        'Ele não pode: apagar o teste seria um defeito do compilador',
      ],
      answer: 0,
      explanation:
        'O overflow de inteiro com sinal é undefined behavior. O otimizador pode assumir que ele nunca ocorre; então `x + 1 < x` é sempre falso e o teste some. Com `unsigned`, a conta dá a volta (wraparound) e o teste continuaria valendo.',
      review: 'c/language/behavior.html#UB_and_optimization',
    },
    {
      prompt: 'Como o compilador lê `/* a /* b */ c */`?',
      options: [
        'Como um comentário só, do primeiro `/*` ao último `*/`',
        'O comentário acaba no primeiro `*/`; o resto, `c */`, é lido como código',
        'O pré-processador apaga tudo, sem erro',
        'Como um comentário de linha',
      ],
      answer: 1,
      explanation:
        'Comentários `/* */` não se aninham: o primeiro `*/` fecha o comentário. O que vem depois, `c */`, volta a ser código, e aqui vira um erro de sintaxe.',
      review: 'c/comment.html',
    },
  ],
};
