import { Page, expect, test } from '@playwright/test';

import { openHome, openWork, trackErrors } from './support/app';

const shot = (page: Page, name: string) =>
  page.screenshot({ path: `test-results/screens/${test.info().project.name}-${name}.png` });

test.describe('Lectiolume smoke', () => {
  test('home renders the shelf without runtime errors', async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page);
    await expect(page).toHaveTitle(/^Lectiolume/);
    await expect(page.getByText('Leitura técnica longa sem fadiga')).toBeVisible();
    await page.waitForTimeout(600); // fim da animação de entrada
    await shot(page, '01-home');
    expect(errors).toEqual([]);
  });

  test('opens a work in Documentation mode and persists reading progress', async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page);
    await page.locator('.book-volume', { hasText: 'C++23 & Abstrações' }).click();
    await expect(page.locator('.doc-section-title').first()).toHaveText(/Zero-Overhead na Prática/);
    await shot(page, '02-reader-docs');

    // Rola até ~metade: no fim da obra o progresso vira 100% e ela sai de "Continuar Lendo".
    await page.evaluate(() =>
      window.scrollTo(0, (document.documentElement.scrollHeight - window.innerHeight) / 2),
    );
    await page.waitForTimeout(800); // > debounce de persistência (400ms)
    const percent = await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('lectio.v2.progress') ?? '{}')['cpp23-moderno']?.percent,
    );
    expect(percent).toBeGreaterThan(0);
    expect(percent).toBeLessThan(100);

    // Recarregar continua no leitor, na obra; a estante lista a leitura em andamento.
    await page.reload();
    await expect(page).toHaveURL(/\/ler\/cpp23-moderno\/cpp-s\d$/);
    await expect(page.locator('.doc-section-title').first()).toHaveText(/Zero-Overhead/);
    await page.goto('/');
    await expect(page.locator('.continue-card', { hasText: 'C++23' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('switches to Open Book mode and turns the page', async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page);
    await page.locator('.book-volume', { hasText: 'Sistemas Embarcados' }).click();
    await expect(page.locator('.doc-section-title').first()).toBeVisible();

    await page.keyboard.press('m');
    const counter = page.locator('.book-counter');
    await expect(counter).toHaveText(/^\s*1\s*\/\s*\d+/);
    await expect(page.locator('.book-stage')).toBeVisible();
    await shot(page, '03-book-spread');

    // Regressão: a página não pode ser mais larga que o palco (grid blowout cortava o texto no celular).
    const overflow = await page.evaluate(() => {
      const stage = document.querySelector('.book-stage')!.getBoundingClientRect();
      return Array.from(document.querySelectorAll('.book-sheet')).map(
        (el) => el.getBoundingClientRect().right - stage.right,
      );
    });
    expect(Math.max(...overflow)).toBeLessThanOrEqual(1);

    const total = Number((await counter.innerText()).split('/')[1].trim());
    test.skip(total < 2, 'obra cabe em uma única abertura neste viewport');
    await page.locator('.book-nav-bar .action-pill-primary').click();
    await expect(counter).toHaveText(/^\s*2\s*\//);
    await expect(page.locator('.page-turn-stage')).toHaveCount(0); // a folha pousou
    await shot(page, '04-book-turned');
    expect(errors).toEqual([]);
  });

  test('Ctrl+K search opens a work with the keyboard', async ({ page }) => {
    await openHome(page);
    await page.keyboard.press('Control+k');
    const input = page.getByRole('searchbox').or(page.locator('input[type="search"]')).first();
    await expect(input).toBeFocused();
    await input.fill('kotlin');
    await expect(page.getByRole('option')).toHaveCount(1);
    await page.keyboard.press('Enter');
    await expect(page.locator('.doc-section-title').first()).toHaveText(/Escopos Estruturados/);
  });

  test('single-key shortcuts leave browser combos alone (Ctrl+F)', async ({ page }) => {
    await openHome(page);
    await page.locator('.book-volume').first().click();
    await expect(page.locator('.doc-section-title').first()).toBeVisible();
    const shell = page.locator('.lectio-shell');
    await page.keyboard.press('Control+f');
    await expect(shell).not.toHaveClass(/focus-mode/);
    await page.keyboard.press('f'); // a tecla sozinha continua funcionando
    await expect(shell).toHaveClass(/focus-mode/);
  });

  test('changes palette from the ergonomics bubble and keeps it after reload', async ({ page }) => {
    await openHome(page);
    await page.keyboard.press('e');
    await page.locator('.palette-card', { hasText: 'Sépia Noturno' }).click();
    const shell = page.locator('.lectio-shell');
    await expect(shell).toHaveAttribute('data-palette', 'night_sepia');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    await shot(page, '05-night-sepia');
    await page.reload();
    await expect(shell).toHaveAttribute('data-palette', 'night_sepia');
  });
});

test.describe('accessibility', () => {
  test('honors the OS prefers-reduced-motion setting', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openHome(page);
    await expect(page.locator('.lectio-shell')).toHaveClass(/reduced-motion/);
  });

  test('a barra de grifo aparece ao chegar nela pelo teclado', async ({ page, isMobile }) => {
    test.skip(isMobile, 'navegação por Tab: teclado físico');
    await openHome(page);
    await openWork(page, 'C++23 & Abstrações');
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press('Tab');
      const onDot = await page.evaluate(() => !!document.activeElement?.closest('.hl-dot'));
      if (onDot) break;
    }
    await expect(page.locator('.inline-hl-bar:has(.hl-dot:focus)')).toHaveCSS('opacity', '1');
  });
});

test.describe('responsive HUD', () => {
  test('uses islands on desktop and the thumb dock on mobile', async ({ page, isMobile }) => {
    await openHome(page);
    const dock = page.locator('.mobile-thumb-dock');
    const islands = page.locator('.hud-island');
    if (isMobile) {
      await expect(dock).toBeVisible();
      await expect(islands.first()).toBeHidden();
    } else {
      await expect(islands).toHaveCount(3);
      await expect(dock).toBeHidden();
    }
  });
});
