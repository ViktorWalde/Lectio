/**
 * O que a normalização deixou de fora ou simplificou, por tipo: vai para o relatório da
 * ingestão, para decidir o que o leitor precisa aprender a mostrar.
 */
export class Gaps {
  private readonly counts = new Map<string, number>();

  count(kind: string, by = 1): void {
    this.counts.set(kind, (this.counts.get(kind) ?? 0) + by);
  }

  /** Em ordem alfabética, para o relatório sair igual a cada execução. */
  toRecord(): Record<string, number> {
    return Object.fromEntries([...this.counts].sort(([a], [b]) => a.localeCompare(b)));
  }

  merge(other: Readonly<Record<string, number>>): void {
    for (const [kind, n] of Object.entries(other)) this.count(kind, n);
  }
}

export const GAP = {
  link: 'link (o texto fica, o destino sai)',
  notice: 'aviso editorial do wiki',
  image: 'imagem',
  mergedCells: 'tabela com células mescladas',
  nestedList: 'lista dentro de lista (achatada)',
  blockInList: 'bloco dentro de item de lista (sai da lista)',
} as const;
