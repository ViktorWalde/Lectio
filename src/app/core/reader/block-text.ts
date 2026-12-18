import { ContentBlock, TextSegment } from '../models';

const joinSegments = (segments: readonly TextSegment[]): string =>
  segments.map((s) => s.text).join('');

/** Texto plano de um bloco, usado para busca, trechos de grifo e peso de paginação. */
export function extractBlockText(block: ContentBlock): string {
  if (block.segments) return joinSegments(block.segments);
  if (block.listItems) return block.listItems.map(joinSegments).join('\n');
  if (block.codeContent) return `${block.codeTitle ?? ''} ${block.codeContent}`;
  if (block.tableRows) return block.tableRows.flat().join(' ');
  return '';
}
