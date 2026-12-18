import type { VolumeGuide } from '../guide';

export const MISCELLANEOUS: VolumeGuide = {
  key: 'diversos',
  title: 'Tópicos diversos de C',
  summary:
    'A história das versões de C, do K&R ao C23, conformidade com a norma, assembly embutido e analisabilidade. Referência em inglês, com apresentação e exercícios em português.',
  objective: 'Situar as versões de C e saber o que a norma exige de compiladores e programas.',
  intro: [
    'O último volume junta o que não cabe nos outros. A [história de C](c/language/history.html) lista o que cada versão trouxe, do C de Kernighan e Ritchie ao C23: vale consultar quando uma página marca algo como “(since C11)”.',
    '[Conformidade](c/language/conformance.html) explica o que a norma exige de um compilador e de um programa, [assembly embutido](c/language/asm.html) mostra a extensão `asm`, e [analisabilidade](c/language/analyzability.html) trata do anexo opcional que limita os efeitos do comportamento indefinido.',
  ],
  cards: {
    'c/language/history.html': 'O que mudou em cada versão: C89, C95, C99, C11, C17 e C23.',
    'c/language/conformance.html':
      'Programas e implementações conformes, e os ambientes hospedado e independente (freestanding).',
    'c/language/asm.html':
      'A declaração `asm`, que embute instruções de máquina no código, e como ela muda entre compiladores.',
    'c/language/analyzability.html':
      'O anexo L, opcional, que separa o comportamento indefinido limitado do crítico.',
  },
  quiz: [
    {
      prompt:
        'Qual versão de C trouxe os comentários `//`, o tipo `long long` e os arrays de tamanho variável?',
      options: ['C89', 'C99', 'C11', 'C23'],
      answer: 1,
      explanation:
        'Os três chegaram no C99, junto com `_Bool`, `inline` e os inicializadores designados.',
      review: 'c/language/history.html',
    },
    {
      prompt: 'O que é um ambiente independente (freestanding)?',
      options: [
        'Um compilador sem otimizações',
        'Um ambiente sem sistema operacional, em que só parte da biblioteca padrão é exigida e o início do programa pode não ser `main`',
        'Um programa que não usa ponteiros',
        'Um ambiente que só aceita C89',
      ],
      answer: 1,
      explanation:
        'Em sistemas embarcados e em núcleos de sistema operacional, a norma exige só alguns cabeçalhos (como `<stddef.h>` e `<stdint.h>`), e o ponto de entrada do programa é definido pela implementação.',
      review: 'c/language/conformance.html',
    },
    {
      prompt:
        'Qual versão tornou `bool`, `true` e `false` palavras-chave, sem precisar de `<stdbool.h>`?',
      options: ['C99', 'C11', 'C17', 'C23'],
      answer: 3,
      explanation:
        'No C99 o tipo se chamava `_Bool`, e `bool`, `true` e `false` eram macros de `<stdbool.h>`. O C23 os tornou palavras-chave.',
      review: 'c/language/bool_constant.html',
    },
    {
      prompt: 'O assembly embutido (`asm`) faz parte do C padrão?',
      options: [
        'Sim, com a mesma sintaxe em todos os compiladores',
        'Não: em C ele é uma extensão, e a forma e o significado dependem do compilador',
        'Não existe em nenhum compilador de C',
        'Sim, a partir do C23',
      ],
      answer: 1,
      explanation:
        'A norma só cita `asm` entre as extensões comuns. Cada compilador define a própria sintaxe: GCC e Clang usam `asm("..." : saídas : entradas)`, por exemplo.',
      review: 'c/language/asm.html',
    },
  ],
};
