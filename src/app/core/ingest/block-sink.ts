import { ContentBlock } from '../models';
import { Gaps } from './gaps';

export type NewBlock = Omit<ContentBlock, 'id'>;

/**
 * Recebe os blocos de uma seção e dá a cada um um id estável:
 * `<seção>.<âncora>.<n>`, com a âncora do subtítulo mais próximo acima (ou `intro`) e `n`
 * contado dentro dela. Mudar uma parte da página não mexe nos ids das outras.
 */
export class BlockSink {
  readonly blocks: ContentBlock[] = [];
  private anchor = 'intro';
  private index = 0;
  private depth = 0;
  private readonly usedAnchors = new Set(['intro']);

  constructor(
    private readonly sectionId: string,
    readonly gaps: Gaps,
    /** Linguagem dos blocos de sintaxe, que não trazem a própria. */
    readonly codeLanguage: string,
  ) {}

  /**
   * A partir daqui os ids contam a partir desta âncora (a de um subtítulo). Âncora repetida na
   * mesma seção ganha `_2`, `_3`…
   */
  startAnchor(anchor: string): void {
    const base = anchorId(anchor);
    let unique = base;
    for (let n = 2; this.usedAnchors.has(unique); n++) unique = `${base}_${n}`;
    this.usedAnchors.add(unique);
    this.anchor = unique;
    this.index = 0;
  }

  /** Os blocos que `convert` gerar saem um nível mais recuados (o `<dd>` do HTML). */
  indented(convert: () => void): void {
    this.depth++;
    try {
      convert();
    } finally {
      this.depth--;
    }
  }

  add(block: NewBlock): ContentBlock {
    return this.insert(this.blocks.length, block);
  }

  /** Põe o bloco numa posição anterior; o id segue a contagem, sem renumerar os outros. */
  insert(position: number, block: NewBlock): ContentBlock {
    const depth = block.indent ?? this.depth;
    const indent = depth > 0 && block.type !== 'heading' ? { indent: depth } : {};
    const full: ContentBlock = {
      id: `${this.sectionId}.${this.anchor}.${this.index++}`,
      ...block,
      ...indent,
    };
    this.blocks.splice(position, 0, full);
    return full;
  }
}

/**
 * Âncora segura para id de DOM, fragmento de URL e chave de grifo. Letras, dígitos, `_`, `.` e
 * `-` ficam; o resto vira `.XX` (o código do caractere), como o MediaWiki já faz: `:` e `::`
 * continuam diferentes.
 */
export function anchorId(raw: string): string {
  const safe = [...raw.trim().replace(/\s+/g, '_')]
    .map((c) =>
      /[A-Za-z0-9_.-]/.test(c) ? c : `.${(c.codePointAt(0) ?? 0).toString(16).toUpperCase()}`,
    )
    .join('');
  return safe || 'x';
}
