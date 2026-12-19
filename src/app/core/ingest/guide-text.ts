import type { GuideLanguage } from './guide';

/** O texto fixo da apresentação e dos exercícios, em cada idioma. */
export interface GuideText {
  readonly howToReadTitle: string;
  readonly howToRead: string;
  readonly pages: string;
  readonly after: string;
  readonly presentation: string;
  readonly exercises: string;
  readonly exercisesIntro: string;
  readonly review: string;
  readonly afterwards: readonly [before: string, link: string, after: string, next: string];
  readonly volume: (series: string, n: number, total: number) => string;
}

export const GUIDE_TEXT: Readonly<Record<GuideLanguage, GuideText>> = {
  'pt-BR': {
    howToReadTitle: 'Como ler',
    howToRead:
      'Os cartões levam a cada página, na ordem sugerida. As páginas são a tradução automática da referência do cppreference.com, ainda sem revisão, e o original em inglês fica a um toque, no ícone de idioma; esta apresentação, a linha de cada cartão e os exercícios foram escritos para o Lectiolume. Os subtítulos abrem e fecham com um toque, e as partes de consulta (referências à norma, defect reports) já começam fechadas. Exemplos completos têm o botão Executar, que abre o código no Compiler Explorer.',
    pages: 'Páginas',
    after: 'Depois',
    presentation: 'Apresentação',
    exercises: 'Exercícios',
    exercisesIntro:
      'Escolha uma alternativa para ver a resposta e a explicação. Nada é guardado: dá para refazer quando quiser.',
    review: 'Rever o assunto',
    afterwards: ['No fim do volume, os ', 'exercícios', ' conferem o que ficou.', ' Em seguida: '],
    volume: (series, n, total) => `${series} · volume ${n} de ${total}`,
  },
  en: {
    howToReadTitle: 'How to read',
    howToRead:
      'The cards lead to each page, in the suggested order. The pages are the cppreference.com reference; this overview, the line on each card and the exercises were written for Lectiolume. Headings open and close with a tap, and the reference parts (citations of the standard, defect reports) start closed. Complete examples have the Run button, which opens the code in Compiler Explorer.',
    pages: 'Pages',
    after: 'Next',
    presentation: 'Overview',
    exercises: 'Exercises',
    exercisesIntro:
      'Pick an answer to see whether it is right and why. Nothing is saved: you can try again whenever you like.',
    review: 'Review the topic',
    afterwards: ['At the end of the volume, the ', 'exercises', ' check what stuck.', ' Next up: '],
    volume: (series, n, total) => `${series} · volume ${n} of ${total}`,
  },
};
