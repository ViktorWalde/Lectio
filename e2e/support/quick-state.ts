import { Page } from '@playwright/test';

/**
 * Fixados, recentes e grifos já gravados no navegador, iguais a cada execução: a regressão
 * visual do acesso rápido não depende de cliques nem do relógio.
 */
const CPP = 'C++23 & Abstrações Zero-Overhead';
const KOTLIN = 'Kotlin Moderno & Concorrência Estruturada';
const EMB = 'Sistemas Embarcados Determinísticos';

const QUICK_STATE: Record<string, unknown> = {
  'lectio.v1.pins': [
    { workId: 'cpp23-moderno', sectionId: null, workTitle: CPP, sectionTitle: null, at: 1 },
    {
      workId: 'embarcados-determinismo',
      sectionId: 'emb-s2',
      workTitle: EMB,
      sectionTitle: 'Capítulo 2 — Orçamento de Energia e Sono Profundo',
      at: 2,
    },
  ],
  'lectio.v1.recents': [
    {
      workId: 'kotlin-desktop-concorrencia',
      sectionId: 'kt-s1',
      workTitle: KOTLIN,
      sectionTitle: '1. Escopos Estruturados e Cancelamento Cooperativo',
      at: 4,
    },
    {
      workId: 'cpp23-moderno',
      sectionId: 'cpp-s2',
      workTitle: CPP,
      sectionTitle: '2. Pipeline Monádico com std::expected',
      at: 3,
    },
  ],
  'lectio.v1.annotations': [
    annotation(
      { workId: 'kotlin-desktop-concorrencia', sectionId: 'kt-s1', blockId: 'kt-b1' },
      'sage',
      6,
    ),
    annotation({ workId: 'cpp23-moderno', sectionId: 'cpp-s1', blockId: 'cpp-b1' }, 'amber', 5),
  ],
};

interface BlockRef {
  readonly workId: string;
  readonly sectionId: string;
  readonly blockId: string;
}

function annotation(ref: BlockRef, tone: string, at: number) {
  return {
    id: `${ref.workId}:${ref.blockId}`,
    ...ref,
    tone,
    bookmarked: true,
    note: '',
    excerpt: 'Trecho grifado para a regressão visual do caderno.',
    updatedAt: at,
  };
}

/** Grava o estado antes de o app ler o armazenamento, a cada carregamento da página. */
export async function seedQuickState(page: Page): Promise<void> {
  await page.addInitScript((state) => {
    for (const [key, value] of Object.entries(state))
      localStorage.setItem(key, JSON.stringify(value));
  }, QUICK_STATE);
}
