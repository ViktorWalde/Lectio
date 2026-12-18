import { ContentBlock, QuizQuestion, TextSegment } from '../models';

const joinSegments = (segments: readonly TextSegment[]): string =>
  segments.map((s) => s.text).join('');

/** Texto plano de um bloco, usado para busca, trechos de grifo e peso de paginação. */
export function extractBlockText(block: ContentBlock): string {
  if (block.segments) return joinSegments(block.segments);
  if (block.listItems) return block.listItems.map(joinSegments).join('\n');
  if (block.codeContent) return `${block.codeTitle ?? ''} ${block.codeContent}`;
  if (block.tableRows) return block.tableRows.flat().join(' ');
  if (block.cards) return block.cards.map((c) => `${c.title} ${joinSegments(c.text)}`).join('\n');
  if (block.quiz) return quizText(block.quiz);
  return '';
}

/** A pergunta e as alternativas; a resposta e a explicação ficam fora (não entregam na busca). */
function quizText(quiz: QuizQuestion): string {
  const parts = [joinSegments(quiz.prompt), quiz.code ?? '', ...quiz.options.map(joinSegments)];
  return parts.filter(Boolean).join('\n');
}
