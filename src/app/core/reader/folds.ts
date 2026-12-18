import { ContentBlock, Section } from '../models';

/**
 * Partes recolhíveis do modo Documentação. Cada subtítulo abre uma parte: ele e os blocos até
 * o próximo subtítulo de nível igual ou maior (um subtítulo 4 fica dentro da parte do 3 acima).
 * A seção termina todas as partes.
 */

export type FoldState = 'open' | 'closed';

const levelOf = (block: ContentBlock): number => block.headingLevel ?? 3;

/** Subtítulo → blocos da parte dele (sem o próprio subtítulo), em todas as seções. */
export function foldParts(sections: readonly Section[]): Map<string, string[]> {
  const parts = new Map<string, string[]>();
  for (const section of sections) {
    const open: { id: string; level: number }[] = [];
    for (const block of section.blocks) {
      const heading = block.type === 'heading';
      while (heading && open.length > 0 && open[open.length - 1].level >= levelOf(block)) {
        open.pop();
      }
      for (const above of open) parts.get(above.id)?.push(block.id);
      if (heading) {
        open.push({ id: block.id, level: levelOf(block) });
        parts.set(block.id, []);
      }
    }
  }
  return parts;
}

/** Subtítulos que começam fechados (as partes de consulta). */
export function initiallyClosed(sections: readonly Section[]): Set<string> {
  const closed = new Set<string>();
  for (const section of sections) {
    for (const block of section.blocks) if (block.collapsed) closed.add(block.id);
  }
  return closed;
}

/** Blocos escondidos pelas partes fechadas. */
export function hiddenBlocks(
  parts: ReadonlyMap<string, readonly string[]>,
  closed: ReadonlySet<string>,
): Set<string> {
  const hidden = new Set<string>();
  for (const heading of closed) for (const id of parts.get(heading) ?? []) hidden.add(id);
  return hidden;
}

/** Subtítulos fechados que escondem o bloco: abri-los o põe à vista. */
export function closedAround(
  parts: ReadonlyMap<string, readonly string[]>,
  closed: ReadonlySet<string>,
  blockId: string,
): string[] {
  return [...closed].filter((heading) => parts.get(heading)?.includes(blockId));
}
