import { ContentBlock, QuizQuestion, Section, SegmentLink, TextSegment } from '../models';
import { readingMinutes } from './cppreference-page';

/**
 * O guia escrito para o Lectiolume em volta do texto da fonte: a apresentação de cada volume
 * (o que ele cobre, um cartão por página) e os exercícios do fim. Texto em português, com uma
 * marcação mínima: `código` e [rótulo](c/language/pointer.html#âncora), com o caminho a
 * partir da raiz do arquivo offline; resolveSectionLinks() troca pelo destino no acervo.
 */

export interface AuthoredQuestion {
  readonly prompt: string;
  /** Trecho de código que a pergunta comenta. */
  readonly code?: string;
  readonly options: readonly string[];
  /** Índice da alternativa certa. */
  readonly answer: number;
  readonly explanation: string;
  /** Página (e âncora) que explica o assunto. */
  readonly review: string;
}

export interface VolumeGuide {
  readonly key: string;
  /** Título do volume na estante (`Expressões em C`). */
  readonly title: string;
  /** Uma frase para a ficha da estante. */
  readonly summary: string;
  /** O que se aprende no volume, na trilha guiada. */
  readonly objective: string;
  /** Parágrafos da apresentação. */
  readonly intro: readonly string[];
  /** Uma linha por página do volume: caminho no arquivo → do que a página trata. */
  readonly cards: Readonly<Record<string, string>>;
  readonly quiz: readonly AuthoredQuestion[];
}

/** Idioma do texto escrito para o guia; o tradutor do navegador não mexe nele. */
export const GUIDE_LANGUAGE = 'pt-BR';

/** O rótulo pode ter código com colchetes: [`[[fallthrough]]`](...). */
const TOKEN = /\[((?:`[^`]+`|[^\]`])+)\]\(([^)\s]+)\)|`([^`]+)`/g;

/** `código` e [rótulo](destino) em segmentos; o destino fica em `link.url`, como no HTML. */
export function authoredSegments(text: string): TextSegment[] {
  const out: TextSegment[] = [];
  let at = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index) });
    if (m[3] !== undefined) out.push({ text: m[3], code: true });
    else out.push(...authoredSegments(m[1]).map((s) => ({ ...s, link: { url: m[2] } })));
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
}

/** Uma página publicada no volume: a seção e o caminho no arquivo. */
export interface VolumePage {
  readonly path: string;
  readonly section: Section;
}

/** Os vizinhos do volume na série, para o fim da apresentação. */
export interface VolumeTrail {
  readonly exercises: SegmentLink;
  readonly next?: { readonly title: string; readonly link: SegmentLink };
}

const HOW_TO_READ =
  'Os cartões levam a cada página, na ordem sugerida. O texto das páginas é o da referência do cppreference.com, em inglês; esta apresentação, a linha de cada cartão e os exercícios foram escritos para o Lectiolume. Os subtítulos abrem e fecham com um toque, e as partes de consulta (referências à norma, relatórios de defeito) já começam fechadas. Exemplos completos têm o botão Executar, que abre o código no Compiler Explorer.';

export const presentationId = (key: string): string => `apresentacao-${key}`;
export const exercisesId = (key: string): string => `exercicios-${key}`;

/** A seção que abre o volume: os parágrafos da apresentação e um cartão por página. */
export function presentationSection(
  guide: VolumeGuide,
  pages: readonly VolumePage[],
  trail: VolumeTrail,
): Section {
  const id = presentationId(guide.key);
  const blocks: ContentBlock[] = guide.intro.map((text, n) => ({
    id: `${id}.intro.${n}`,
    type: 'paragraph',
    segments: authoredSegments(text),
  }));
  blocks.push(
    {
      id: `${id}.intro.${blocks.length}`,
      type: 'callout',
      calloutKind: 'tip',
      calloutTitle: 'Como ler',
      segments: [{ text: HOW_TO_READ }],
    },
    { id: `${id}.paginas.0`, type: 'heading', headingLevel: 3, segments: [{ text: 'Páginas' }] },
    {
      id: `${id}.paginas.1`,
      type: 'cards',
      cards: pages.map(({ path, section }) => ({
        title: section.title,
        text: authoredSegments(guide.cards[path] ?? ''),
        link: { url: path },
      })),
    },
    { id: `${id}.depois.0`, type: 'heading', headingLevel: 3, segments: [{ text: 'Depois' }] },
    { id: `${id}.depois.1`, type: 'paragraph', segments: afterwards(trail) },
  );
  return authored(id, 'Apresentação', blocks);
}

function afterwards({ exercises, next }: VolumeTrail): TextSegment[] {
  const segments: TextSegment[] = [
    { text: 'No fim do volume, os ' },
    { text: 'exercícios', link: exercises },
    { text: ' conferem o que ficou.' },
  ];
  if (next)
    segments.push({ text: ' Em seguida: ' }, { text: next.title, link: next.link }, { text: '.' });
  return segments;
}

/** A seção que fecha o volume: as perguntas, cada uma com a página onde o assunto é explicado. */
export function exercisesSection(guide: VolumeGuide, codeLanguage: string): Section {
  const id = exercisesId(guide.key);
  const intro: ContentBlock = {
    id: `${id}.intro.0`,
    type: 'paragraph',
    segments: [
      {
        text: 'Escolha uma alternativa para ver a resposta e a explicação. Nada é guardado: dá para refazer quando quiser.',
      },
    ],
  };
  const questions = guide.quiz.map((q, n): ContentBlock => ({
    id: `${id}.perguntas.${n}`,
    type: 'quiz',
    quiz: question(q, codeLanguage),
  }));
  return authored(id, 'Exercícios', [intro, ...questions]);
}

function question(q: AuthoredQuestion, codeLanguage: string): QuizQuestion {
  const out: QuizQuestion = {
    prompt: authoredSegments(q.prompt),
    options: q.options.map(authoredSegments),
    answer: q.answer,
    explanation: authoredSegments(q.explanation),
    review: { label: 'Rever o assunto', link: { url: q.review } },
  };
  if (q.code) Object.assign(out, { code: q.code, codeLanguage });
  return out;
}

function authored(id: string, title: string, blocks: ContentBlock[]): Section {
  return {
    id,
    order: 0,
    title,
    estimatedMin: readingMinutes(blocks),
    blocks,
    language: GUIDE_LANGUAGE,
  };
}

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

/** Sobrou `](` ou crase fora de código: um link ou código que o texto do guia não reconheceu. */
const unreadMarkup = (text: string): boolean =>
  authoredSegments(text).some((s) => !s.code && /\]\(|`/.test(s.text));
