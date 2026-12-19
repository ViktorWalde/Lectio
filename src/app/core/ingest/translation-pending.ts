import { ContentBlock } from '../models';
import type { VolumePage } from './guide';
import type { TranslationInput } from './translation';
import { applyLines, attempt } from './translation-apply';
import {
  BlockSource,
  BlockTranslation,
  blockSource,
  keepsAsIs,
  splitPair,
} from './translation-source';
import { textHash } from './translation-markup';

// ---------------------------------------------------------------- pendências

/**
 * O que falta traduzir numa página, no formato do arquivo de tradução, com o original no lugar
 * do texto: quem traduz troca o texto e mantém a linha `[id] hash`.
 */
export function pendingText(page: VolumePage, input: TranslationInput): string {
  const own = input.sections.get(page.section.id) ?? new Map<string, BlockTranslation>();
  const { title } = page.section;
  const titleOk =
    own.get('title')?.hash === textHash(title) || input.dictionary.has(title) || keepsAsIs(title);
  const parts = titleOk ? [] : [`[title] ${textHash(title)}\n${title}`];
  for (const block of page.section.blocks) {
    const pending = pendingBlock(block, own, input);
    if (pending) parts.push(pending);
  }
  return parts.join('\n\n');
}

/** O bloco no formato do arquivo, se ele ainda pede tradução. */
function pendingBlock(
  block: ContentBlock,
  own: ReadonlyMap<string, BlockTranslation>,
  input: TranslationInput,
): string | null {
  const source = input.authored.has(block.id) ? null : blockSource(block);
  if (!source) return null;
  const tr = own.get(block.id);
  const lines = tr?.hash === source.hash ? tr.lines : null;
  if (attempt(block.id, null, () => applyLines(block, source, lines, input.dictionary)))
    return null;
  // Texto e lista em dia que não se aplicam são um problema do relatório, não uma pendência.
  if (lines && source.kind !== 'table') return null;
  return `[${block.id}] ${source.hash}\n${pendingBody(source, input.dictionary, lines ?? [])}`;
}

/** O original do que falta; numa tabela, só as linhas sem tradução no dicionário nem no arquivo. */
function pendingBody(
  source: BlockSource,
  dictionary: ReadonlyMap<string, string>,
  done: readonly string[],
): string {
  if (source.kind === 'text') return source.lines[0];
  if (source.kind === 'list') return source.lines.map((line) => `- ${line}`).join('\n');
  const translated = new Set(done.filter((l) => l.includes(' => ')).map((l) => splitPair(l)[0]));
  return source.lines
    .filter((line) => !dictionary.has(line) && !keepsAsIs(line) && !translated.has(line))
    .map((line) => `${line} => `)
    .join('\n');
}
