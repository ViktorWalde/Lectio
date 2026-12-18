import { expect, test } from '@playwright/test';

import { openHome, trackErrors } from './support/app';

const LICENSE_URL = 'https://creativecommons.org/licenses/by-sa/3.0/';
/** A obra tem 4.418 blocos: no servidor de desenvolvimento e numa máquina de CI, abrir demora. */
const OPEN = { timeout: 30_000 };

/** A obra gerada pelo pipeline (public/content/), lida pelo manifesto como o site a lê. */
test.describe('acervo gerado: linguagem C do cppreference', () => {
  test.describe.configure({ timeout: 90_000 });

  test('abre da estante, com os créditos da licença no começo e no fim', async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page);
    await page.locator('.book-volume', { hasText: 'C language' }).click();
    await expect(page.locator('.doc-section-title').first()).toBeVisible(OPEN);
    await expect(page).toHaveURL(/\/ler\/cppreference-c\/c-language$/);

    const credits = page.locator('.work-doc-header .work-credits');
    await expect(credits).toContainText('Por Colaboradores do cppreference.com');
    await expect(credits.getByRole('link', { name: 'Licença CC BY-SA 3.0' })).toHaveAttribute(
      'href',
      LICENSE_URL,
    );
    await expect(credits.getByRole('link', { name: /Ver na fonte/ })).toHaveAttribute(
      'href',
      'https://en.cppreference.com/w/c/language',
    );
    await expect(page.locator('.doc-license-footer')).toContainText(LICENSE_URL);
    expect(errors).toEqual([]);
  });

  test('o link de uma seção no meio da obra abre já nela', async ({ page }) => {
    await page.goto('/ler/cppreference-c/c-language-pointer');
    await expect(page.locator('#sec-c-language-pointer .doc-section-title')).toBeInViewport(OPEN);
  });

  test('no Livro Aberto, os créditos ficam logo abaixo do livro', async ({ page }) => {
    await openHome(page);
    await page.locator('.book-volume', { hasText: 'C language' }).click();
    await expect(page.locator('.doc-section-title').first()).toBeVisible(OPEN);
    await page.keyboard.press('m');
    await expect(page.locator('.book-counter')).toHaveText(/^\s*1\s*\//, OPEN);
    const credits = page.locator('.book-credits');
    await expect(credits).toContainText('cppreference, arquivo de 2025-02-09');
    await expect(credits.getByRole('link', { name: 'Licença CC BY-SA 3.0' })).toBeVisible();
  });
});
