import { SegmentLink, TextSegment } from '../models';
import { sameLink, tidy } from './inline';

/**
 * A marcação do texto a traduzir (docs/11 §5): `código` (``código com ` ``) e [rótulo](n), com
 * n o número do link no bloco original, na ordem em que aparecem. É a mesma do guia.
 */

/** Hash curto e estável de um texto (cyrb53), em hexadecimal: 10 dígitos. */
export function textHash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const n = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return n.toString(16).padStart(14, '0').slice(0, 10);
}

// ---------------------------------------------------------------- marcação de um trecho

const codeMark = (text: string): string => (text.includes('`') ? `\`\`${text}\`\`` : `\`${text}\``);
const plainMark = (text: string): string => text.replace(/[\\`]/g, (c) => `\\${c}`);

/**
 * Um trecho em marcação. Os links entram em `links` (o mesmo link conta uma vez só) e são
 * citados pelo número: [rótulo](1).
 */
export function toMarkup(segments: readonly TextSegment[], links: SegmentLink[]): string {
  let out = '';
  for (let i = 0; i < segments.length;) {
    const link = segments[i].link;
    let j = i;
    let inner = '';
    while (j < segments.length && sameLink(segments[j].link, link)) {
      const s = segments[j++];
      inner += s.code ? codeMark(s.text) : plainMark(s.text);
    }
    if (link) {
      let n = links.findIndex((l) => sameLink(l, link));
      if (n < 0) n = links.push(link) - 1;
      out += `[${inner}](${n + 1})`;
    } else out += inner;
    i = j;
  }
  return out;
}

const LINK_MARK = /\[((?:``.+?``|`[^`]+`|\\.|[^\]\\`])+)\]\((\d+)\)/g;
const CODE_MARK = /``(.+?)``|`([^`]+)`|\\(.)/g;

/** Erro de marcação num trecho traduzido: crase sem par, link que o original não tem. */
export class MarkupError extends Error {}

/** O trecho traduzido em segmentos, com os links do original pelo número. */
export function fromMarkup(text: string, links: readonly SegmentLink[]): TextSegment[] {
  const out: TextSegment[] = [];
  let at = 0;
  for (const m of text.matchAll(LINK_MARK)) {
    out.push(...codeSegments(text.slice(at, m.index)));
    const link = links[Number(m[2]) - 1];
    if (!link) throw new MarkupError(`link ${m[2]} não existe no original`);
    out.push(...codeSegments(m[1]).map((s) => ({ ...s, link: { ...link } })));
    at = m.index + m[0].length;
  }
  out.push(...codeSegments(text.slice(at)));
  return tidy(out);
}

function codeSegments(text: string): TextSegment[] {
  const out: TextSegment[] = [];
  let plain = '';
  let at = 0;
  for (const m of text.matchAll(CODE_MARK)) {
    plain += text.slice(at, m.index);
    at = m.index + m[0].length;
    if (m[3] !== undefined) {
      plain += m[3];
      continue;
    }
    if (plain) out.push({ text: plain });
    plain = '';
    out.push({ text: m[1] ?? m[2], code: true });
  }
  plain += text.slice(at);
  if (/(^|[^\\])`/.test(text.slice(at))) throw new MarkupError(`crase sem par: ${text}`);
  if (plain) out.push({ text: plain });
  return out;
}

/** A tradução tem o mesmo código que o original (texto de código não se traduz). */
export function checkCode(
  original: string,
  translated: readonly TextSegment[],
  links: readonly SegmentLink[],
): void {
  const codes = (segments: readonly TextSegment[]) =>
    segments
      .filter((s) => s.code)
      .map((s) => s.text)
      .sort();
  const want = codes(fromMarkup(original, links));
  const got = codes(translated);
  if (want.join('\u0000') !== got.join('\u0000')) {
    const lost = want.filter((c) => !got.includes(c));
    const extra = got.filter((c) => !want.includes(c));
    throw new MarkupError(
      `código diferente do original (falta: ${lost.join(', ')}; sobra: ${extra.join(', ')})`,
    );
  }
}
