import { Page, expect, test } from '@playwright/test';

import { trackErrors } from './support/app';
import { openBook, spreadCount } from './support/book';

/** Geometria do palco do livro (onde os gestos acontecem). */
async function stageBox(page: Page) {
  const box = await page.locator('.book-stage').boundingBox();
  if (!box) throw new Error('palco do livro não está visível');
  return box;
}

/** Arrasta com o mouse de `fromX` até `toX` (px) e, opcionalmente, segura antes de soltar. */
async function drag(page: Page, fromX: number, toX: number, y: number, holdMs = 200) {
  await page.mouse.move(fromX, y);
  await page.mouse.down();
  await page.mouse.move(toX, y, { steps: 12 });
  await page.waitForTimeout(holdMs); // sem "arremesso": vale a distância percorrida
  await page.mouse.up();
}

test.describe('livro aberto — virada de página', () => {
  test('o botão vira com a folha 3D e só confirma a abertura no fim', async ({ page }) => {
    const errors = trackErrors(page);
    const counter = await openBook(page);
    test.skip((await spreadCount(counter)) < 2, 'obra cabe em uma abertura neste viewport');

    await page.locator('.book-nav-bar .action-pill-primary').click();
    await expect(page.locator('.page-turn-stage .leaf')).toBeVisible();
    await expect(counter).toHaveText(/^\s*2\s*\//); // o contador mostra o destino na hora
    await expect(page.locator('.page-turn-stage')).toHaveCount(0);
    await expect(page.locator('.book-nav-bar .action-pill').first()).toBeEnabled();
    expect(errors).toEqual([]);
  });

  test('arrastar a borda externa vira a página; arraste curto devolve a folha', async ({
    page,
  }) => {
    const errors = trackErrors(page);
    const counter = await openBook(page);
    test.skip((await spreadCount(counter)) < 2, 'obra cabe em uma abertura neste viewport');
    const box = await stageBox(page);
    const y = box.y + box.height / 2;
    const edge = box.x + box.width - 12;

    // Curto (15% da largura) e parado antes de soltar: cancela.
    await drag(page, edge, edge - box.width * 0.15, y);
    await expect(page.locator('.page-turn-stage')).toHaveCount(0);
    await expect(counter).toHaveText(/^\s*1\s*\//);

    // Durante o arraste a folha acompanha o ponteiro.
    await page.mouse.move(edge, y);
    await page.mouse.down();
    await page.mouse.move(edge - box.width * 0.35, y, { steps: 10 });
    const transform = await page
      .locator('.page-turn-stage .leaf')
      .evaluate((el) => (el as HTMLElement).style.transform);
    expect(transform).toMatch(/rotateY\(-\d+(\.\d+)?deg\)/);
    expect(transform).not.toContain('rotateY(-0.00deg)');

    // Além de 40%: conclui ao soltar.
    await page.mouse.move(edge - box.width * 0.6, y, { steps: 6 });
    await page.waitForTimeout(200);
    await page.mouse.up();
    await expect(page.locator('.page-turn-stage')).toHaveCount(0);
    await expect(counter).toHaveText(/^\s*2\s*\//);
    expect(errors).toEqual([]);
  });

  test('com o mouse, arrastar no meio da página não vira (seleção de texto continua livre)', async ({
    page,
  }) => {
    const counter = await openBook(page);
    const box = await stageBox(page);
    const middle = box.x + box.width * 0.5;
    await drag(page, middle, middle - box.width * 0.4, box.y + box.height / 2);
    await expect(page.locator('.page-turn-stage')).toHaveCount(0);
    await expect(counter).toHaveText(/^\s*1\s*\//);
  });

  test('na primeira abertura, arrastar para voltar não faz nada', async ({ page }) => {
    const counter = await openBook(page);
    const box = await stageBox(page);
    const edge = box.x + 12;
    await drag(page, edge, edge + box.width * 0.6, box.y + box.height / 2);
    await expect(page.locator('.page-turn-stage')).toHaveCount(0);
    await expect(counter).toHaveText(/^\s*1\s*\//);
  });

  test('cliques rápidos concluem a virada em curso e seguem em frente', async ({ page }) => {
    const counter = await openBook(page);
    const total = await spreadCount(counter);
    test.skip(total < 3, 'precisa de três aberturas');
    const next = page.locator('.book-nav-bar .action-pill-primary');
    await next.click();
    await next.click();
    await expect(counter).toHaveText(/^\s*3\s*\//);
    await expect(page.locator('.page-turn-stage')).toHaveCount(0);
    await expect(counter).toHaveText(/^\s*3\s*\//);
  });

  test('com movimento reduzido a página troca na hora, sem folha', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const counter = await openBook(page);
    test.skip((await spreadCount(counter)) < 2, 'obra cabe em uma abertura neste viewport');
    await page.keyboard.press('ArrowRight');
    await expect(counter).toHaveText(/^\s*2\s*\//);
    await expect(page.locator('.page-turn-stage')).toHaveCount(0);
  });
});
