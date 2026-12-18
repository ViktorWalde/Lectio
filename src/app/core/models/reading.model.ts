import { ContentBlock } from './catalog.model';

/** Estado de leitura do usuário. Espelha `reading_progress` e `annotations` no banco. */

export type HighlightTone = 'amber' | 'sage' | 'terracotta';

/**
 * Ponto exato de leitura de uma obra. A posição é `lastBlockId`, que vale nos dois modos;
 * a abertura do Livro é derivada dele, porque depende de fonte, entrelinha e largura.
 */
export interface ReadingProgressRecord {
  workId: string;
  percent: number;
  lastSectionId: string;
  lastBlockId: string;
  scrollY: number;
  scrollRatio: number;
  updatedAt: number;
}

export interface AnnotationRecord {
  id: string;
  workId: string;
  sectionId: string;
  blockId: string;
  tone: HighlightTone;
  bookmarked: boolean;
  note: string;
  excerpt: string;
  updatedAt: number;
}

/* ---------- Modo Livro Aberto ---------- */

export interface BookPageItem {
  sectionId: string;
  sectionTitle: string;
  isSectionStart: boolean;
  block: ContentBlock;
}

export interface BookPage {
  pageNumber: number;
  sectionTitle: string;
  items: BookPageItem[];
}

export type TurnDirection = 'next' | 'prev';
