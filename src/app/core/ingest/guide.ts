import { ContentBlock, QuizQuestion, Section, SegmentLink, TextSegment } from '../models';
import { readingMinutes } from './cppreference-page';
import { GUIDE_TEXT, GuideText } from './guide-text';

/**
 * O guia escrito para o Lectiolume em volta do texto da fonte: a apresentação de cada volume
 * (o que ele cobre, um cartão por página) e os exercícios do fim. Escrito nos dois idiomas das
 * edições, com a mesma estrutura: o português com os termos técnicos em inglês, como nas
 * páginas traduzidas. Marcação mínima: `código` e [rótulo](c/language/pointer.html#âncora),
 * com o caminho a partir da raiz do arquivo offline; resolveSectionLinks() troca pelo destino
 * no acervo.
 */

/** Idiomas das edições: a tradução em português (a padrão) e o original em inglês. */
export type GuideLanguage = 'pt-BR' | 'en';
export const GUIDE_LANGUAGES: readonly GuideLanguage[] = ['pt-BR', 'en'];

/** O guia de um volume nos dois idiomas. */
export type BilingualGuide = Readonly<Record<GuideLanguage, VolumeGuide>>;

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

export const presentationId = (key: string): string => `apresentacao-${key}`;
export const exercisesId = (key: string): string => `exercicios-${key}`;

/** A seção que abre o volume: os parágrafos da apresentação e um cartão por página. */
export function presentationSection(
  guide: VolumeGuide,
  pages: readonly VolumePage[],
  trail: VolumeTrail,
  language: GuideLanguage,
): Section {
  const id = presentationId(guide.key);
  const text = GUIDE_TEXT[language];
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
      calloutTitle: text.howToReadTitle,
      segments: [{ text: text.howToRead }],
    },
    { id: `${id}.paginas.0`, type: 'heading', headingLevel: 3, segments: [{ text: text.pages }] },
    {
      id: `${id}.paginas.1`,
      type: 'cards',
      cards: pages.map(({ path, section }) => ({
        title: section.title,
        text: authoredSegments(guide.cards[path] ?? ''),
        link: { url: path },
      })),
    },
    { id: `${id}.depois.0`, type: 'heading', headingLevel: 3, segments: [{ text: text.after }] },
    { id: `${id}.depois.1`, type: 'paragraph', segments: afterwards(trail, text) },
  );
  return authored(id, text.presentation, blocks);
}

function afterwards({ exercises, next }: VolumeTrail, text: GuideText): TextSegment[] {
  const [before, link, after, then] = text.afterwards;
  const segments: TextSegment[] = [
    { text: before },
    { text: link, link: exercises },
    { text: after },
  ];
  if (next) segments.push({ text: then }, { text: next.title, link: next.link }, { text: '.' });
  return segments;
}

/** A seção que fecha o volume: as perguntas, cada uma com a página onde o assunto é explicado. */
export function exercisesSection(
  guide: VolumeGuide,
  codeLanguage: string,
  language: GuideLanguage,
): Section {
  const id = exercisesId(guide.key);
  const text = GUIDE_TEXT[language];
  const intro: ContentBlock = {
    id: `${id}.intro.0`,
    type: 'paragraph',
    segments: [{ text: text.exercisesIntro }],
  };
  const questions = guide.quiz.map((q, n): ContentBlock => ({
    id: `${id}.perguntas.${n}`,
    type: 'quiz',
    quiz: question(q, codeLanguage, text.review),
  }));
  return authored(id, text.exercises, [intro, ...questions]);
}

function question(q: AuthoredQuestion, codeLanguage: string, review: string): QuizQuestion {
  const out: QuizQuestion = {
    prompt: authoredSegments(q.prompt),
    options: q.options.map(authoredSegments),
    answer: q.answer,
    explanation: authoredSegments(q.explanation),
    review: { label: review, link: { url: q.review } },
  };
  if (q.code) Object.assign(out, { code: q.code, codeLanguage });
  return out;
}

/** Seção escrita para o Lectiolume: a apresentação ou os exercícios. */
export const isAuthored = (section: Section): boolean =>
  section.id.startsWith('apresentacao-') || section.id.startsWith('exercicios-');

function authored(id: string, title: string, blocks: ContentBlock[]): Section {
  return { id, order: 0, title, estimatedMin: readingMinutes(blocks), blocks };
}
