import { expect, test } from '@playwright/test';

import { openHome, trackErrors } from './support/app';

const LICENSE_URL = 'https://creativecommons.org/licenses/by-sa/3.0/';
/** No servidor de desenvolvimento e numa máquina de CI, abrir um volume grande demora. */
const OPEN = { timeout: 30_000 };

/** Os volumes gerados pelo pipeline (public/content/), lidos pelo manifesto como o site os lê. */
test.describe('acervo gerado: linguagem C do cppreference, em volumes', () => {
  test.describe.configure({ timeout: 90_000 });

  test('a estante agrupa os 8 volumes; o primeiro abre na apresentação, com os créditos', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await openHome(page);
    await expect(page.locator('.shelf-series').first()).toContainText('Linguagem C');
    const covers = page.locator('.book-volume .volume-format');
    await expect(covers.nth(0)).toHaveText('Volume 1 de 8');
    await expect(covers.nth(7)).toHaveText('Volume 8 de 8');

    await page.locator('.book-volume', { hasText: 'Conceitos básicos de C' }).click();
    await expect(page).toHaveURL(/\/ler\/linguagem-c-basicos\/apresentacao-basicos$/, OPEN);
    await expect(page.locator('.cards .card')).toHaveCount(19, OPEN);

    const credits = page.locator('.work-doc-header .work-credits');
    await expect(credits).toContainText('Por Colaboradores do cppreference.com');
    await expect(credits.getByRole('link', { name: 'Licença CC BY-SA 3.0' })).toHaveAttribute(
      'href',
      LICENSE_URL,
    );
    await expect(page.locator('.doc-license-footer')).toContainText(LICENSE_URL);
    await expect(page.locator('.doc-license-footer')).toContainText('dividido em volumes');
    expect(errors).toEqual([]);
  });

  test('cartão e link do texto levam à página certa, inclusive em outro volume', async ({
    page,
  }) => {
    await page.goto('/ler/linguagem-c-basicos/apresentacao-basicos');
    await page.locator('.cards .card', { hasText: 'Scope' }).click();
    await expect(page).toHaveURL(/\/ler\/linguagem-c-basicos\/c-language-scope$/);
    await expect(page.locator('#sec-c-language-scope .doc-section-title')).toBeInViewport(OPEN);

    await page.goto('/ler/linguagem-c-basicos/c-keyword');
    const keywords = page.locator('#sec-c-keyword');
    await keywords.getByRole('link', { name: 'break', exact: true }).click();
    await expect(page).toHaveURL(/\/ler\/linguagem-c-comandos\/c-language-break$/, OPEN);
    await expect(page.locator('#sec-c-language-break .doc-section-title')).toBeInViewport(OPEN);
  });

  test('referências começam fechadas, abrem com um toque e com um link para dentro delas', async ({
    page,
  }) => {
    await page.goto('/ler/linguagem-c-basicos/c-language-scope');
    const section = page.locator('#sec-c-language-scope');
    const refs = section.getByRole('button', { name: 'References' });
    await expect(refs).toHaveAttribute('aria-expanded', 'false', OPEN);
    const firstRef = page.locator('#blk-c-language-scope\\.References\\.1');
    await expect(firstRef).toHaveCount(0);
    await refs.click();
    await expect(refs).toHaveAttribute('aria-expanded', 'true');
    await expect(firstRef).toBeVisible();

    await page.goto('/ler/linguagem-c-basicos/c-language-scope#c-language-scope.References.1');
    await expect(page.locator('#blk-c-language-scope\\.References\\.1')).toBeInViewport(OPEN);
  });

  test('exemplo completo abre no Compiler Explorer; o exercício mostra a resposta', async ({
    page,
  }) => {
    await page.goto('/ler/linguagem-c-comandos/c-language-for');
    const run = page.locator('#sec-c-language-for').getByRole('link', { name: /Executar/ });
    await expect(run.first()).toHaveAttribute(
      'href',
      /^https:\/\/godbolt\.org\/clientstate\//,
      OPEN,
    );
    await expect(run.first()).toHaveAttribute('target', '_blank');

    await page.goto('/ler/linguagem-c-comandos/exercicios-comandos');
    const quiz = page.locator('.quiz').first();
    await quiz.locator('.quiz-option').nth(2).click(); // a certa: "dois", "três" e "outro"
    await expect(quiz.locator('.quiz-feedback')).toContainText('Certo.', OPEN);
    await expect(quiz.getByRole('link', { name: /Rever o assunto/ })).toHaveAttribute(
      'href',
      /\/ler\/linguagem-c-comandos\/c-language-switch$/,
    );
  });

  test('no Livro Aberto, os créditos ficam logo abaixo do livro', async ({ page }) => {
    await page.goto('/ler/linguagem-c-expressoes/apresentacao-expressoes');
    await expect(page.locator('.cards .card').first()).toBeVisible(OPEN);
    await page.keyboard.press('m');
    await expect(page.locator('.book-counter')).toHaveText(/^\s*1\s*\//, OPEN);
    const credits = page.locator('.book-credits');
    await expect(credits).toContainText('cppreference, arquivo de 2025-02-09');
    await expect(credits.getByRole('link', { name: 'Licença CC BY-SA 3.0' })).toBeVisible();
  });
});
