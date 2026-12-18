import { ApplicationRef, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { staticContentSource } from '../core/content/static-source';
import { ContentBlock, GlossaryEntry, LearningTrack, Section, Work } from '../core/models';
import { CONTENT_SOURCE } from '../state/library-store';
import { NavigationStore } from '../state/navigation-store';

/**
 * Conteúdo sintético para testes, independente do acervo de demonstração (que é pequeno
 * e vai sair com a ingestão da documentação oficial). Só entra na compilação dos testes.
 */
export interface WorkShape {
  readonly id?: string;
  readonly sections?: number;
  readonly blocksPerSection?: number;
  /** Parágrafos curtos (1–4 linhas) cabem vários por página; os longos, quase um por página. */
  readonly paragraphs?: 'long' | 'short';
}

const FILLER = 'texto de documentação técnica para ocupar a página ';

/** Obra do tamanho de uma documentação real; o tamanho dos parágrafos varia para as páginas não ficarem iguais. */
export function buildWork({
  id = 'obra',
  sections = 8,
  blocksPerSection = 15,
  paragraphs = 'long',
}: WorkShape = {}): Work {
  return {
    id,
    slug: id,
    title: `Obra ${id}`,
    subtitle: '',
    author: 'Teste',
    format: 'documentation',
    versionLabel: '1.0',
    language: 'pt-BR',
    spineColor: '#000',
    spineAccent: '#fff',
    topics: [],
    summary: '',
    licenseCode: null,
    sourceUrl: null,
    attribution: '',
    sections: Array.from({ length: sections }, (_, s) =>
      buildSection(id, s, blocksPerSection, paragraphs === 'short'),
    ),
  };
}

function buildSection(workId: string, s: number, blocks: number, short: boolean): Section {
  return {
    id: `${workId}-s${s}`,
    order: s,
    title: `Seção ${s}`,
    estimatedMin: 5,
    blocks: Array.from({ length: blocks }, (_, b) =>
      buildParagraph(
        `${workId}-s${s}-b${b}`,
        short ? 1 + ((s + b) % 4) : 6 + ((s * 7 + b * 3) % 13),
      ),
    ),
  };
}

function buildParagraph(id: string, repeat: number): ContentBlock {
  return { id, type: 'paragraph', segments: [{ text: FILLER.repeat(repeat) }] };
}

/** Provider do token CONTENT_SOURCE com as obras, trilhas e verbetes dados. */
export function provideContent(
  works: Work[],
  tracks: LearningTrack[] = [],
  glossary: Record<string, GlossaryEntry> = {},
): Provider {
  const source = staticContentSource(() => ({ works, glossary, tracks }));
  return { provide: CONTENT_SOURCE, useValue: source };
}

/** Espera o app assentar: conteúdo carregado, efeitos rodados e navegações concluídas. */
export function settle(): Promise<void> {
  return TestBed.inject(ApplicationRef).whenStable();
}

/** Abre a obra direto na NavigationStore, sem passar pela rota, e espera o texto chegar. */
export async function loadWork(workId: string): Promise<void> {
  TestBed.inject(NavigationStore).selectWork(workId);
  await settle();
}
