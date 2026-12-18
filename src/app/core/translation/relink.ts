import { SegmentLink, TextSegment } from '../models';

/** Um link de texto da frase original, com o texto já traduzido sozinho. */
export interface TranslatedLink {
  readonly text: string;
  readonly link: SegmentLink;
}

/**
 * Os links de texto de um parágrafo (o código com link já fica inteiro na tradução), cada um
 * traduzido sozinho, para ser achado de novo na frase traduzida inteira.
 */
export async function translatedLinks(
  segments: readonly TextSegment[],
  translate: (text: string) => Promise<string>,
): Promise<TranslatedLink[]> {
  const out: TranslatedLink[] = [];
  for (const s of segments) {
    const text = s.text.trim();
    if (!s.link || s.code || s.glossaryTerm || !text) continue;
    try {
      out.push({ text: (await translate(text)).trim(), link: s.link });
    } catch {
      // Sem a tradução do trecho, o link só não volta: a frase traduzida continua valendo.
    }
  }
  return out;
}

/**
 * Recoloca os links na frase traduzida: cada texto traduzido do link é procurado, em ordem e
 * sem diferenciar maiúsculas, nos trechos de texto comum. O que não aparece fica sem link
 * (o original, sem tradução, continua com todos).
 */
export function relink(
  segments: readonly TextSegment[],
  links: readonly TranslatedLink[],
): TextSegment[] {
  let out = [...segments];
  for (const { text, link } of links) out = attach(out, text, link);
  return out;
}

function attach(segments: TextSegment[], text: string, link: SegmentLink): TextSegment[] {
  if (!text) return segments;
  const needle = text.toLocaleLowerCase();
  const at = segments.findIndex(
    (s) => !s.code && !s.glossaryTerm && !s.link && s.text.toLocaleLowerCase().includes(needle),
  );
  if (at < 0) return segments;
  const host = segments[at];
  const start = host.text.toLocaleLowerCase().indexOf(needle);
  const end = start + text.length;
  const pieces: TextSegment[] = [
    { ...host, text: host.text.slice(0, start) },
    { ...host, text: host.text.slice(start, end), link },
    { ...host, text: host.text.slice(end) },
  ].filter((s) => s.text !== '');
  return [...segments.slice(0, at), ...pieces, ...segments.slice(at + 1)];
}
