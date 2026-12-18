/**
 * Acesso rápido: lugares fixados pelo leitor e seções visitadas há pouco. Guardam os títulos
 * para aparecer na estante e na busca sem carregar o texto da obra.
 */

/** Um lugar do acervo: a obra inteira (abre onde o leitor parou) ou uma seção dela. */
export interface QuickTarget {
  readonly workId: string;
  /** null: a obra, na posição salva. */
  readonly sectionId: string | null;
}

export interface QuickEntry extends QuickTarget {
  readonly workTitle: string;
  readonly sectionTitle: string | null;
  readonly at: number;
}

/** Um por tecla, de 1 a 9. */
export const MAX_PINS = 9;
export const MAX_RECENTS = 8;

export type PinResult = 'pinned' | 'unpinned' | 'full';

export const sameTarget = (a: QuickTarget, b: QuickTarget): boolean =>
  a.workId === b.workId && a.sectionId === b.sectionId;

/**
 * Fixa ou desfixa. O novo entra no fim, para a tecla de cada fixado não mudar; com
 * MAX_PINS fixados, não entra.
 */
export function togglePin(
  pins: readonly QuickEntry[],
  entry: QuickEntry,
): { pins: QuickEntry[]; result: PinResult } {
  if (pins.some((p) => sameTarget(p, entry))) {
    return { pins: pins.filter((p) => !sameTarget(p, entry)), result: 'unpinned' };
  }
  if (pins.length >= MAX_PINS) return { pins: [...pins], result: 'full' };
  return { pins: [...pins, entry], result: 'pinned' };
}

/** A seção visitada sobe para o topo, sem repetir; ficam as MAX_RECENTS mais novas. */
export function visit(recents: readonly QuickEntry[], entry: QuickEntry): QuickEntry[] {
  return [entry, ...recents.filter((r) => !sameTarget(r, entry))].slice(0, MAX_RECENTS);
}

/** Só os lugares de obras que existem no acervo atual. */
export function inCatalog(
  entries: readonly QuickEntry[],
  workIds: ReadonlySet<string>,
): QuickEntry[] {
  return entries.filter((e) => workIds.has(e.workId));
}

const isStr = (v: unknown): v is string => typeof v === 'string';

function isEntry(v: unknown): v is QuickEntry {
  if (typeof v !== 'object' || v === null) return false;
  const e = v as Record<string, unknown>;
  return (
    isStr(e['workId']) &&
    (e['sectionId'] === null || isStr(e['sectionId'])) &&
    isStr(e['workTitle']) &&
    (e['sectionTitle'] === null || isStr(e['sectionTitle'])) &&
    typeof e['at'] === 'number' &&
    Number.isFinite(e['at'])
  );
}

/** Lista gravada → entradas válidas, sem repetição, no máximo `max`; campos extras saem. */
export function sanitizeQuickEntries(raw: unknown, max: number): QuickEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: QuickEntry[] = [];
  for (const v of raw) {
    if (!isEntry(v) || out.some((e) => sameTarget(e, v))) continue;
    const { workId, sectionId, workTitle, sectionTitle, at } = v;
    out.push({ workId, sectionId, workTitle, sectionTitle, at });
    if (out.length === max) break;
  }
  return out;
}
