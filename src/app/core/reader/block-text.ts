import { ContentBlock } from '../models';

/** Texto plano de um bloco, usado para busca, trechos de grifo e peso de paginação. */
export function extractBlockText(block: ContentBlock): string {
  if (block.segments) return block.segments.map((s) => s.text).join('');
  if (block.codeContent) return `${block.codeTitle ?? ''} ${block.codeContent}`;
  if (block.tableRows) return block.tableRows.flat().join(' ');
  return '';
}
