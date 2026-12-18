import { ContentBlock, Section, TextSegment, Work } from '../models';

/** Traduz um texto; no app, o tradutor nativo do navegador; nos testes, um falso. */
export type TranslateText = (text: string) => Promise<string>;

export interface TranslationPair {
  readonly source: string;
  readonly target: string;
}

export const samePair = (a: TranslationPair | null, b: TranslationPair | null): boolean =>
  a?.source === b?.source && a?.target === b?.target;

/** Português ⇄ inglês, pelo idioma principal (pt-BR → pt). Outro idioma: sem tradução. */
export function translationPair(language: string): TranslationPair | null {
  const base = language.toLowerCase().split('-')[0];
  if (base === 'pt') return { source: 'pt', target: 'en' };
  if (base === 'en') return { source: 'en', target: 'pt' };
  return null;
}

/** Ordem de tradução: a seção aberta primeiro, depois as seguintes e, por fim, as anteriores. */
export function translationOrder(sections: readonly Section[], openId: string | null): Section[] {
  const open = Math.max(
    0,
    sections.findIndex((s) => s.id === openId),
  );
  return [...sections.slice(open), ...sections.slice(0, open)];
}

/** A obra com as seções já traduzidas no lugar das originais (mesmos ids). */
export function withTranslatedSections(work: Work, translated: ReadonlyMap<string, Section>): Work {
  if (translated.size === 0) return work;
  return { ...work, sections: work.sections.map((s) => translated.get(s.id) ?? s) };
}

/** Seção traduzida e quantos trechos ficaram no original porque o tradutor falhou neles. */
export interface TranslatedSection {
  readonly section: Section;
  readonly failed: number;
}

/**
 * Traduz o título e os blocos de uma seção, um por vez (o tradutor do navegador atende em
 * fila). Bloco que falha fica no original. Devolve null se `cancelled` virar true no meio.
 */
export async function translateSection(
  section: Section,
  translate: TranslateText,
  cancelled: () => boolean,
): Promise<TranslatedSection | null> {
  let failed = 0;
  const attempt = async <T>(original: T, work: () => Promise<T>): Promise<T> => {
    try {
      return await work();
    } catch {
      failed++;
      return original;
    }
  };
  const title = await attempt(section.title, () => translate(section.title));
  const blocks: ContentBlock[] = [];
  for (const block of section.blocks) {
    if (cancelled()) return null;
    blocks.push(await attempt(block, () => translateBlock(block, translate)));
  }
  return { section: { ...section, title, blocks }, failed };
}

/** Traduz o texto de um bloco. Código, código no meio do texto e termos do glossário não mudam. */
export async function translateBlock(
  block: ContentBlock,
  translate: TranslateText,
): Promise<ContentBlock> {
  switch (block.type) {
    case 'code':
      return block;
    case 'table':
      return {
        ...block,
        tableHeaders: block.tableHeaders && (await translateCells(block.tableHeaders, translate)),
        tableRows: block.tableRows && (await translateRows(block.tableRows, translate)),
      };
    case 'list':
      return {
        ...block,
        listItems: block.listItems && (await translateItems(block.listItems, translate)),
      };
    default:
      return {
        ...block,
        calloutTitle: block.calloutTitle && (await translatePiece(block.calloutTitle, translate)),
        segments: block.segments && (await translateSegments(block.segments, translate)),
      };
  }
}

const kept = (segment: TextSegment): boolean => !!segment.code || !!segment.glossaryTerm;

/**
 * Traduz o parágrafo inteiro, para a frase sair natural, e recoloca nele os trechos mantidos.
 * Se o tradutor mexeu em algum deles, traduz pedaço por pedaço entre os trechos mantidos.
 */
export async function translateSegments(
  segments: readonly TextSegment[],
  translate: TranslateText,
): Promise<TextSegment[]> {
  if (!segments.some((s) => !kept(s) && s.text.trim())) return [...segments];
  const whole = await translate(segments.map((s) => s.text).join(''));
  const resplit = keepSegments(whole, segments);
  if (resplit) return resplit;
  const pieces: TextSegment[] = [];
  for (const s of segments) {
    pieces.push(kept(s) ? s : { ...s, text: await translatePiece(s.text, translate) });
  }
  return pieces;
}

/** Acha, em ordem, cada trecho mantido no texto traduzido; null se algum não aparece intacto. */
export function keepSegments(
  translated: string,
  segments: readonly TextSegment[],
): TextSegment[] | null {
  const out: TextSegment[] = [];
  let from = 0;
  for (const segment of segments.filter(kept)) {
    const at = translated.indexOf(segment.text, from);
    if (at < 0) return null;
    if (at > from) out.push({ text: translated.slice(from, at) });
    out.push(segment);
    from = at + segment.text.length;
  }
  if (from < translated.length) out.push({ text: translated.slice(from) });
  return out;
}

/** O tradutor apara os espaços das pontas; eles separam o pedaço dos vizinhos. */
async function translatePiece(text: string, translate: TranslateText): Promise<string> {
  const core = text.trim();
  if (!core) return text;
  const lead = text.slice(0, text.indexOf(core));
  const trail = text.slice(lead.length + core.length);
  return lead + (await translate(core)) + trail;
}

async function translateItems(
  items: readonly TextSegment[][],
  translate: TranslateText,
): Promise<TextSegment[][]> {
  const out: TextSegment[][] = [];
  for (const item of items) out.push(await translateSegments(item, translate));
  return out;
}

async function translateRows(rows: string[][], translate: TranslateText): Promise<string[][]> {
  const out: string[][] = [];
  for (const row of rows) out.push(await translateCells(row, translate));
  return out;
}

async function translateCells(cells: string[], translate: TranslateText): Promise<string[]> {
  const out: string[] = [];
  for (const cell of cells) {
    out.push(looksLikeCode(cell) ? cell : await translatePiece(cell, translate));
  }
  return out;
}

/** Célula sem palavras, ou com cara de código (std::span, f(x), unique_ptr, Vec<T>), não muda. */
export function looksLikeCode(text: string): boolean {
  const t = text.trim();
  if (!/\p{L}{2,}/u.test(t)) return true;
  if (/::|->|[(){}[\];<>=#]/.test(t)) return true;
  return /^[\w.]+$/.test(t) && /[._]|[a-z][A-Z]/.test(t);
}
