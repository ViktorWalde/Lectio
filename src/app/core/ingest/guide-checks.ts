import { authoredSegments } from './guide';
import type { BilingualGuide, VolumeGuide } from './guide';

/** O que falta ou sobra no guia de um volume: cartão, pergunta malformada. */
export function guideProblems(guide: VolumeGuide, paths: readonly string[]): string[] {
  const problems: string[] = [];
  const own = new Set(paths);
  for (const path of paths) {
    if (!guide.cards[path]?.trim()) problems.push(`${guide.key}: página sem cartão: ${path}`);
  }
  for (const path of Object.keys(guide.cards)) {
    if (!own.has(path)) problems.push(`${guide.key}: cartão de página de fora: ${path}`);
  }
  guide.quiz.forEach((q, n) => {
    const ok = q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length;
    if (!ok) problems.push(`${guide.key}: pergunta ${n + 1} sem resposta válida`);
  });
  if (guide.quiz.length === 0) problems.push(`${guide.key}: volume sem exercícios`);
  for (const text of authoredTexts(guide).filter(unreadMarkup)) {
    problems.push(`${guide.key}: marcação não lida: ${text.slice(0, 60)}`);
  }
  return problems;
}

function authoredTexts(guide: VolumeGuide): string[] {
  const quiz = guide.quiz.flatMap((q) => [q.prompt, ...q.options, q.explanation]);
  return [...guide.intro, ...Object.values(guide.cards), ...quiz];
}

/**
 * O que difere entre os dois idiomas do guia de um volume, além do texto: as páginas dos
 * cartões, o número de parágrafos, e em cada pergunta o número de alternativas, a resposta e a
 * página para rever. As duas edições têm de ter os mesmos blocos. O código da pergunta pode
 * mudar: as strings do exemplo ficam no idioma da edição.
 */
export function bilingualProblems(guide: BilingualGuide): string[] {
  const pt = guide['pt-BR'];
  const en = guide.en;
  const problems: string[] = [];
  const say = (what: string): number =>
    problems.push(`${pt.key}: ${what} diferente entre os idiomas`);
  if (pt.key !== en.key) say('chave');
  if (pt.intro.length !== en.intro.length) say('número de parágrafos da apresentação');
  if (Object.keys(pt.cards).sort().join() !== Object.keys(en.cards).sort().join()) say('cartões');
  if (pt.quiz.length !== en.quiz.length) say('número de perguntas');
  pt.quiz.forEach((q, n) => {
    const other = en.quiz[n];
    if (!other) return;
    const same =
      q.options.length === other.options.length &&
      q.answer === other.answer &&
      !q.code === !other.code &&
      q.review === other.review;
    if (!same) say(`pergunta ${n + 1}`);
  });
  return problems;
}

/** Sobrou `](` ou crase fora de código: um link ou código que o texto do guia não reconheceu. */
const unreadMarkup = (text: string): boolean =>
  authoredSegments(text).some((s) => !s.code && /\]\(|`/.test(s.text));
