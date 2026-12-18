import { SegmentLink } from '../models';

/**
 * Endereços do app. A URL é a fonte da tela, da obra e da seção abertas: dá para compartilhar o
 * link de uma seção, voltar com o botão do navegador e recarregar sem perder o lugar.
 *
 *   /                      estante
 *   /trilhas               trilhas guiadas
 *   /ler/:obra             leitor, na posição salva da obra
 *   /ler/:obra/:secao      leitor, na seção (ou na posição salva, se ela estiver nessa seção)
 *   /ler/:obra/:secao#id   leitor, no bloco
 */
export const TRACKS_SEGMENT = 'trilhas';
export const READER_SEGMENT = 'ler';

/** Destino de uma navegação até o leitor. */
export interface ReaderTarget {
  readonly workId: string;
  readonly sectionId?: string;
  readonly blockId?: string;
}

/** Reconhece `ler/:obra` e `ler/:obra/:secao`; null se o caminho não é do leitor. */
export function matchReaderPath(paths: readonly string[]): ReaderTarget | null {
  const [head, workId, sectionId, ...rest] = paths;
  if (head !== READER_SEGMENT || !workId || rest.length > 0) return null;
  return sectionId ? { workId, sectionId } : { workId };
}

/** Comandos do roteador para abrir o leitor na obra (e na seção, se houver). */
export function readerCommands(workId: string, sectionId?: string | null): string[] {
  return sectionId ? ['/', READER_SEGMENT, workId, sectionId] : ['/', READER_SEGMENT, workId];
}

/** Comandos do roteador para um link do texto que leva a um trecho do acervo. */
export function linkCommands(link: SegmentLink): string[] {
  return readerCommands(link.workId ?? '', link.sectionId);
}
