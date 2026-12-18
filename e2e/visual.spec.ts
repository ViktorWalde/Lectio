import { Locator, Page, expect, test } from '@playwright/test';

import { fontsReady, openHome, openWork } from './support/app';
import { freezeTurn, openBook, releaseTurn } from './support/book';
import { seedQuickState } from './support/quick-state';
import { snap } from './support/snap';

const ISOLATE_OVERLAYS = 'e2e/support/isolate-overlays.css';
const HIDE_HUD = { stylePath: 'e2e/support/hide-hud.css' };

/*
 * Regressão visual: cada estado estável da interface tem um screenshot de referência
 * em e2e/__screenshots__. Rode sempre pela imagem oficial do Playwright
 * (npm run e2e:visual) — fora dela a renderização de fontes muda e tudo "quebra".
 * Mudança visual intencional: npm run e2e:visual:update e revise as imagens no diff.
 */

/** Botão visível entre as variantes desktop (ilha) e mobile (dock). */
function navButton(page: Page, label: string): Locator {
  return page.locator('.seg-btn:visible, .dock-btn:visible', { hasText: label }).first();
}

test.describe('estante', () => {
  test('prateleira', async ({ page }) => {
    await openHome(page);
    await snap(page, 'home-shelf', { fullPage: true });
  });

  test('backup: resumo antes de importar', async ({ page }) => {
    await openHome(page);
    const data = { annotations: [], pins: [], completedSteps: { 'cpp-essencial:1': true } };
    const buffer = Buffer.from(JSON.stringify({ format: 'lectiolume-backup', version: 1, data }));
    await page.locator('.backup input[type="file"]').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer,
    });
    await expect(page.locator('.backup-preview')).toBeVisible();
    await fontsReady(page);
    await expect(page.locator('.home-footer')).toHaveScreenshot('home-backup-preview.png');
  });

  test('grade', async ({ page }) => {
    await openHome(page);
    await page.locator('.layout-toggle .action-pill', { hasText: 'Grade' }).click();
    await snap(page, 'home-grid', { fullPage: true });
  });
});

test.describe('acesso rápido', () => {
  test.beforeEach(async ({ page }) => seedQuickState(page));

  test('estante com fixados e recentes', async ({ page }) => {
    await openHome(page);
    await snap(page, 'home-quick');
  });

  test('busca vazia: fixados e recentes', async ({ page }) => {
    await openHome(page);
    await openWork(page, 'C++23 & Abstrações');
    await page.keyboard.press('Control+k');
    await snap(page, 'bubble-search-quick');
  });

  test('caderno de todas as obras', async ({ page }) => {
    await openHome(page);
    await openWork(page, 'C++23 & Abstrações');
    await page.keyboard.press('g');
    await page.locator('.notebook-scope select').selectOption('all');
    await expect(page.locator('.note-card')).toHaveCount(2);
    await snap(page, 'bubble-notebook-all');
  });
});

test.describe('linguagem C: guia do volume', () => {
  test('apresentação com cartões', async ({ page }) => {
    await page.goto('/ler/linguagem-c-comandos/apresentacao-comandos');
    await expect(page.locator('.cards .card')).toHaveCount(11);
    await snap(page, 'guide-presentation');
  });

  test('exercício respondido e exemplo com Executar', async ({ page }) => {
    await page.goto('/ler/linguagem-c-comandos/exercicios-comandos');
    const quiz = page.locator('lectio-quiz-block').first();
    await quiz.locator('.quiz-option').nth(1).click(); // errada: mostra a certa e a explicação
    await fontsReady(page);
    await expect(quiz).toHaveScreenshot('guide-quiz.png', HIDE_HUD);
    await page.goto('/ler/linguagem-c-comandos/c-language-for');
    const runnable = page.locator('#sec-c-language-for lectio-code-block', { hasText: 'Executar' });
    const code = runnable.last();
    await expect(code).toBeVisible();
    await fontsReady(page);
    await expect(code).toHaveScreenshot('guide-runnable.png', HIDE_HUD);
  });
});

test.describe('trilhas', () => {
  test('linear e exponencial', async ({ page }) => {
    await openHome(page);
    await navButton(page, 'Trilhas').click();
    await expect(page.locator('.track-card').first()).toBeVisible();
    await snap(page, 'tracks-linear', { fullPage: true });
    await page.locator('.track-mode-toggle .action-pill').last().click();
    await expect(page.locator('.exp-tiers-grid').first()).toBeVisible();
    await snap(page, 'tracks-exponential', { fullPage: true });
  });
});

test.describe('leitor — documentação', () => {
  test.beforeEach(async ({ page }) => {
    await openHome(page);
    await openWork(page, 'C++23 & Abstrações');
  });

  test('obra inteira', async ({ page }) => {
    await snap(page, 'docs-full', { fullPage: true });
  });

  test('modo foco', async ({ page }) => {
    await page.keyboard.press('f');
    await expect(page.locator('.lectio-shell')).toHaveClass(/focus-mode/);
    await snap(page, 'docs-focus');
  });

  test('paleta sépia noturno', async ({ page }) => {
    await page.keyboard.press('e');
    await page.locator('.palette-card', { hasText: 'Sépia Noturno' }).click();
    await page.keyboard.press('Escape');
    await snap(page, 'docs-night-sepia');
  });

  test('glossário', async ({ page }) => {
    await page.locator('.glossary-term').first().click();
    await expect(page.locator('.glossary-popup')).toBeVisible();
    await snap(page, 'docs-glossary');
  });

  test('grifo, toast e caderno', async ({ page }) => {
    const block = page.locator('.doc-block').first();
    await block.click(); // toque/clique revela a barra de grifo
    await block.locator('.hl-dot.amber').click();
    const toast = page.locator('.lectio-toast');
    await expect(toast).toBeVisible();
    await expect(toast).toHaveScreenshot('toast.png', { stylePath: ISOLATE_OVERLAYS });
    await expect(toast).toBeHidden({ timeout: 5_000 });
    await page.keyboard.press('g');
    await expect(page.locator('.note-card')).toHaveCount(1);
    await snap(page, 'bubble-notebook');
  });
});

test.describe('bolhas', () => {
  test.beforeEach(async ({ page }) => {
    await openHome(page);
    await openWork(page, 'C++23 & Abstrações');
  });

  test('busca', async ({ page }) => {
    await page.keyboard.press('Control+k');
    await page.locator('.search-input').first().fill('kotlin');
    await expect(page.getByRole('option')).toHaveCount(1);
    await snap(page, 'bubble-search');
  });

  test('ergonomia', async ({ page }) => {
    await page.keyboard.press('e');
    await snap(page, 'bubble-ergonomics');
  });

  test('sumário', async ({ page }) => {
    await page.keyboard.press('t');
    await snap(page, 'bubble-toc');
  });

  test('atalhos', async ({ page }) => {
    await page.keyboard.press('?');
    await snap(page, 'bubble-shortcuts');
  });

  test('timer', async ({ page, isMobile }) => {
    test.skip(isMobile, 'o chip do timer só existe no HUD desktop');
    await page.locator('.timer-chip').click();
    await snap(page, 'bubble-timer');
  });
});

test.describe('leitor — livro aberto', () => {
  test('abertura e virada de página', async ({ page }) => {
    await openHome(page);
    await openWork(page, 'Sistemas Embarcados');
    await page.keyboard.press('m');
    const counter = page.locator('.book-counter');
    await expect(counter).toHaveText(/^\s*1\s*\//);
    await snap(page, 'book-spread-1');

    await page.locator('.book-nav-bar .action-pill-primary').click();
    await expect(counter).toHaveText(/^\s*2\s*\//);
    await expect(page.locator('.page-turn-stage')).toHaveCount(0); // virada terminou
    await snap(page, 'book-spread-2');
  });
});

test.describe('leitor — virada congelada no meio', () => {
  // Pega o que o estado parado não mostra: verso espelhado, folha fora da lombada,
  // sombras erradas. As frações são do tempo; a curva de easing define o ângulo.
  test('avançando e voltando', async ({ page }) => {
    await openBook(page);
    await fontsReady(page);
    await page.locator('.book-nav-bar .action-pill-primary').click();
    await freezeTurn(page, 0.4);
    await snap(page, 'book-turn-next-mid', { frozen: true });
    await releaseTurn(page);

    await page.locator('.book-nav-bar .action-pill').first().click();
    await freezeTurn(page, 0.6);
    await snap(page, 'book-turn-prev-mid', { frozen: true });
    await releaseTurn(page);
  });
});
