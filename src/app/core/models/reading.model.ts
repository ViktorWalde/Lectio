import { ContentBlock } from './catalog.model';

/** Estado de leitura do usuário. Espelha `reading_progress` e `annotations` no banco. */

export type HighlightTone = 'amber' | 'sage' | 'terracotta';

export interface ReadingProgressRecord {
  workId: string;
  percent: number;
  lastSectionId: string;
  lastBlockId: string;
  scrollY: number;
  scrollRatio: number;
  spreadIndex: number;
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

export interface TurnSnapshot {
  nonce: number;
  direction: TurnDirection;
  fromLeft: BookPage | null;
  fromRight: BookPage | null;
  toLeft: BookPage | null;
  toRight: BookPage | null;
  leafFront: BookPage | null;
  leafBack: BookPage | null;
}
