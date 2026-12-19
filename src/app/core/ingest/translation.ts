import { ContentBlock, Section } from '../models';
import { authoredSegments } from './guide';
import type { VolumePage } from './guide';
import { applyLines, attempt } from './translation-apply';
import { textHash } from './translation-markup';
import {
  BlockSource,
  BlockTranslation,
  blockSource,
  keepsAsIs,
  translateMarks,
} from './translation-source';

/**
 * Camada 1 da tradução (docs/11 §5): a edição em português sai do original bloco a bloco, com
 * os mesmos ids. A tradução de cada bloco fica num arquivo de texto por seção
 * (content/translations/<fonte>/<idioma>/<seção>.txt) e guarda o hash do original que ela
 * traduziu: se o original muda, o bloco volta a faltar até ser traduzido de novo.
 * O texto usa a marcação de translation-markup.ts.
 */

export interface TranslationInput {
  /** Tradução de cada seção, pelo id da seção. */
  readonly sections: ReadonlyMap<string, ReadonlyMap<string, BlockTranslation>>;
  readonly dictionary: ReadonlyMap<string, string>;
  /** Blocos escritos nos dois idiomas (a nota de um exemplo): id → texto traduzido. */
  readonly authored: ReadonlyMap<string, string>;
  /** Título das notas do Lectiolume no idioma da tradução. */
  readonly noteTitle: string;
}

export interface TranslationReport {
  translated: number;
  /** Blocos sem tradução, ou com tradução de um original que mudou. */
  missing: string[];
  stale: string[];
  /** Tradução que existe mas não se aplica: marcação errada, código ou itens diferentes. */
  problems: string[];
  /** Traduções de blocos que não existem mais. */
  orphans: string[];
}

export const emptyReport = (): TranslationReport => ({
  translated: 0,
  missing: [],
  stale: [],
  problems: [],
  orphans: [],
});

/** A página traduzida: o mesmo id, os mesmos blocos; o texto que falta fica no original. */
export function translatePage(
  page: VolumePage,
  input: TranslationInput,
  report: TranslationReport,
): VolumePage {
  const own = input.sections.get(page.section.id) ?? new Map<string, BlockTranslation>();
  const used = new Set<string>(['title']);
  const ctx = { own, input, report, used };
  const blocks = page.section.blocks.map((block) => translateBlock(block, ctx));
  const title = translateTitle(page.section, ctx);
  for (const id of own.keys()) {
    if (!used.has(id)) report.orphans.push(`${page.section.id}: ${id}`);
  }
  return { ...page, section: { ...page.section, title, blocks } };
}

interface Ctx {
  readonly own: ReadonlyMap<string, BlockTranslation>;
  readonly input: TranslationInput;
  readonly report: TranslationReport;
  readonly used: Set<string>;
}

function translateTitle(section: Section, ctx: Ctx): string {
  const tr = ctx.own.get('title');
  if (tr && tr.hash === textHash(section.title)) return tr.lines.join(' ');
  const known = ctx.input.dictionary.get(section.title);
  if (known) return known;
  if (keepsAsIs(section.title)) return translateMarks(section.title);
  (tr ? ctx.report.stale : ctx.report.missing).push(`${section.id}: título`);
  return section.title;
}

function translateBlock(block: ContentBlock, ctx: Ctx): ContentBlock {
  const authored = ctx.input.authored.get(block.id);
  if (authored !== undefined) {
    ctx.report.translated++;
    return { ...block, calloutTitle: ctx.input.noteTitle, segments: authoredSegments(authored) };
  }
  const source = blockSource(block);
  return source ? translateSource(block, source, ctx) : block;
}

function translateSource(block: ContentBlock, source: BlockSource, ctx: Ctx): ContentBlock {
  const tr = ctx.own.get(block.id);
  const lines = currentLines(block.id, tr, source, ctx);
  const problems = ctx.report.problems.length;
  const out = attempt(block.id, ctx.report, () =>
    applyLines(block, source, lines, ctx.input.dictionary),
  );
  if (out) ctx.report.translated++;
  // Sem tradução, ou com a tradução em dia mas incompleta (a tabela com uma linha sem par).
  else if (!tr || (lines && ctx.report.problems.length === problems)) {
    ctx.report.missing.push(block.id);
  }
  return out ?? block;
}

/** As linhas da tradução, se ela é do original de agora; a de um original que mudou é velha. */
function currentLines(
  id: string,
  tr: BlockTranslation | undefined,
  source: BlockSource,
  ctx: Ctx,
): readonly string[] | null {
  if (!tr) return null;
  ctx.used.add(id);
  if (tr.hash === source.hash) return tr.lines;
  ctx.report.stale.push(id);
  return null;
}
