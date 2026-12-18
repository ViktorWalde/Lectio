import { Page, expect, test } from '@playwright/test';

import { openHome, openWork, trackErrors } from './support/app';

/**
 * Troca o tradutor nativo do navegador (Translator API) por um falso: o modelo "baixa" em dois
 * passos e a tradução põe "EN " na frente do texto, sem mexer em termos e código.
 */
async function fakeBrowserTranslator(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const translator = {
      translate: async (text: string) => {
        await wait(2);
        return `EN ${text}`;
      },
      destroy: () => undefined,
    };
    Object.defineProperty(window, 'Translator', {
      configurable: true,
      value: {
        availability: async () => 'downloadable',
        create: async (options: { monitor?: (monitor: EventTarget) => void }) => {
          const monitor = new EventTarget();
          options.monitor?.(monitor);
          for (const loaded of [0.5, 1]) {
            await wait(30);
            monitor.dispatchEvent(Object.assign(new Event('downloadprogress'), { loaded }));
          }
          return translator;
        },
      },
    });
  });
}

const translateButton = (page: Page) => page.locator('.translate-btn:visible');

test.describe('tradutor nativo do navegador', () => {
  test('o ícone traduz a obra, mantém código e termos, e volta ao original', async ({ page }) => {
    const errors = trackErrors(page);
    await fakeBrowserTranslator(page);
    await openHome(page);
    await openWork(page, 'C++23 & Abstrações');
    const paragraph = page.locator('.doc-paragraph').first();
    const original = (await paragraph.textContent())?.trim() ?? '';
    const code = await page.locator('.code-pre').first().textContent();

    await expect(translateButton(page)).toHaveAttribute('title', /Traduzir para o inglês/);
    await translateButton(page).click();
    const note = page.locator('.translation-note');
    await expect(note).toContainText('Traduzido para o inglês pelo tradutor do navegador');
    await expect(translateButton(page)).toHaveAttribute('aria-pressed', 'true');
    await expect(paragraph).toHaveText(/^\s*EN /);
    await expect(page.locator('.doc-section-title').first()).toHaveText(/^EN /);
    expect(await page.locator('.code-pre').first().textContent()).toBe(code);

    // O termo do glossário continua clicável no texto traduzido.
    await page.locator('.glossary-term').first().click();
    await expect(page.locator('.glossary-popup')).toBeVisible();
    await page.keyboard.press('Escape');

    await note.getByRole('button', { name: 'Ver original' }).click();
    await expect(note).toBeHidden();
    await expect(paragraph).toHaveText(original);
    await expect(translateButton(page)).toHaveAttribute('aria-pressed', 'false');
    expect(errors).toEqual([]);
  });

  test('no Livro Aberto, as páginas mostram o texto traduzido', async ({ page }) => {
    await fakeBrowserTranslator(page);
    await openHome(page);
    await openWork(page, 'C++23 & Abstrações');
    await page.keyboard.press('m');
    await expect(page.locator('.book-stage')).toBeVisible();
    await translateButton(page).click();
    await expect(page.locator('.translation-note')).toContainText('Traduzido para o inglês');
    await expect(page.locator('.book-stage .book-paragraph').first()).toHaveText(/^\s*EN /);
    await expect(page.locator('.book-counter')).toHaveText(/^\s*1\s*\/\s*\d+/);
  });

  test('navegador que não responde ao tradutor: o ícone não aparece', async ({ page }) => {
    // O Chromium dos testes expõe a Translator API, mas a consulta nunca responde.
    await openHome(page);
    await openWork(page, 'C++23 & Abstrações');
    await page.waitForTimeout(3_500);
    await expect(page.locator('.translate-btn')).toHaveCount(0);
  });
});
