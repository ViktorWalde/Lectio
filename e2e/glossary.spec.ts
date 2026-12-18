import { expect, test } from '@playwright/test';

import { openHome, openWork } from './support/app';

test.describe('glossário', () => {
  test('o verbete some sozinho em 10 s, e espera enquanto o ponteiro está nele', async ({
    page,
  }) => {
    await page.clock.install();
    await openHome(page);
    await openWork(page, 'C++23 & Abstrações');
    const popup = page.locator('.glossary-popup');

    await page.locator('.glossary-term').first().click();
    await expect(popup).toBeVisible();
    await page.clock.fastForward(9_000);
    await expect(popup).toBeVisible();
    await page.clock.fastForward(1_500);
    await expect(popup).toBeHidden();

    // Com o ponteiro em cima, a contagem para; ao sair, continua de onde parou (5 s restantes).
    await page.locator('.glossary-term').first().click();
    await page.clock.fastForward(5_000);
    await popup.hover();
    await page.clock.fastForward(30_000);
    await expect(popup).toBeVisible();
    await page.mouse.move(5, 5);
    await page.clock.fastForward(4_000);
    await expect(popup).toBeVisible();
    await page.clock.fastForward(2_000);
    await expect(popup).toBeHidden();
  });

  test('fecha pelo botão e pelo Esc', async ({ page }) => {
    await openHome(page);
    await openWork(page, 'C++23 & Abstrações');
    const popup = page.locator('.glossary-popup');
    await page.locator('.glossary-term').first().click();
    await popup.getByRole('button', { name: 'Fechar glossário' }).click();
    await expect(popup).toBeHidden();
    await page.locator('.glossary-term').first().click();
    await expect(popup).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(popup).toBeHidden();
  });
});
