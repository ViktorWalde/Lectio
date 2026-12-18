import { Page, expect, test } from '@playwright/test';

import { trackErrors } from './support/app';
import { freezeTurn, openBook, releaseTurn, spreadCount } from './support/book';

/** Geometria do palco do livro (onde os gestos acontecem). */
async function stageBox(page: Page) {
  const box = await page.locator('.book-stage').boundingBox();
  if (!box) throw new Error('palco do livro não está visível');
  return box;
}

interface Drag {
  readonly fromX: number;
  readonly toX: number;
  readonly y: number;
  /** Pausa antes de soltar: sem "arremesso", vale a distância percorrida. */
  readonly holdMs?: number;
}

/** Arrasta com o mouse na horizontal. */
async function drag(page: Page, { fromX, toX, y, holdMs = 200 }: Drag) {
  await page.mouse.move(fromX, y);
  await page.mouse.down();
  await page.mouse.move(toX, y, { steps: 12 });
  await page.waitForTimeout(holdMs);
  await page.mouse.up();
}

test.describe('livro aberto — virada de página', () => {
  test('o botão vira a folha dobrando e só confirma a abertura no fim', async ({ page }) => {
    const errors = trackErrors(page);
    const counter = await openBook(page);
    test.skip((await spreadCount(counter)) < 2, 'obra cabe em uma abertura neste viewport');

    await page.locator('.book-nav-bar .action-pill-primary').click();
    await expect(page.locator('.page-turn-stage .flap')).toBeAttached();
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
    await drag(page, { fromX: edge, toX: edge - box.width * 0.15, y });
    await expect(page.locator('.page-turn-stage')).toHaveCount(0);
    await expect(counter).toHaveText(/^\s*1\s*\//);

    // Durante o arraste o canto da folha acompanha o ponteiro: arrastando na horizontal,
    // a dobra fica vertical e a borda do verso fica onde o canto foi parar.
    await page.mouse.move(edge, y);
    await page.mouse.down();
    await page.mouse.move(edge - box.width * 0.35, y, { steps: 10 });
    const flap = page.locator('.page-turn-stage .flap');
    await expect
      .poll(async () => Math.round((await flap.boundingBox())?.x ?? NaN))
      .toBeCloseTo(box.x + box.width * 0.65, -1);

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
    await drag(page, { fromX: middle, toX: middle - box.width * 0.4, y: box.y + box.height / 2 });
    await expect(page.locator('.page-turn-stage')).toHaveCount(0);
    await expect(counter).toHaveText(/^\s*1\s*\//);
  });

  test('na primeira abertura, arrastar para voltar não faz nada', async ({ page }) => {
    const counter = await openBook(page);
    const box = await stageBox(page);
    const edge = box.x + 12;
    await drag(page, { fromX: edge, toX: edge + box.width * 0.6, y: box.y + box.height / 2 });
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

  test('durante a virada nenhuma página fica cortada, o livro não encolhe e a rolagem não cresce', async ({
    page,
  }) => {
    const counter = await openBook(page);
    test.skip((await spreadCount(counter)) < 2, 'obra cabe em uma abertura neste viewport');
    const stage = page.locator('.book-stage');
    const before = (await stage.boundingBox())?.height ?? 0;
    // Área de rolagem além do livro: a folha girada não pode estendê-la.
    const extraScroll = () =>
      stage.evaluate((el) => {
        const doc = document.documentElement;
        return {
          below: doc.scrollHeight - el.getBoundingClientRect().height,
          sideways: doc.scrollWidth - doc.clientWidth,
        };
      });
    const rest = await extraScroll();

    await page.locator('.book-nav-bar .action-pill-primary').click();
    await freezeTurn(page, 0.3);
    expect((await stage.boundingBox())?.height).toBeGreaterThanOrEqual(before);
    const turning = await extraScroll();
    expect(Math.abs(turning.below - rest.below)).toBeLessThanOrEqual(1); // arredondamento
    expect(turning.sideways).toBe(rest.sideways);
    // Páginas da folha e de baixo: o conteúdo cabe inteiro (rodapé com o número incluído).
    const overflow = await page
      .locator('.book-stage .book-page-inner')
      .evaluateAll((els) => els.map((el) => el.scrollHeight - el.clientHeight));
    expect(overflow.length).toBeGreaterThan(1);
    expect(Math.max(...overflow)).toBeLessThanOrEqual(0);
    await releaseTurn(page);
  });

  test('com movimento reduzido a página troca na hora, sem folha', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const counter = await openBook(page);
    test.skip((await spreadCount(counter)) < 2, 'obra cabe em uma abertura neste viewport');
    await page.keyboard.press('ArrowRight');
    await expect(counter).toHaveText(/^\s*2\s*\//);
    await expect(page.locator('.page-turn-stage')).toHaveCount(0);
  });

  test('no celular, a navegação do livro fica inteira acima do dock', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'o dock só existe no celular');
    await openBook(page);
    const nav = await page.locator('.book-nav-bar').boundingBox();
    const dock = await page.locator('.mobile-thumb-dock').boundingBox();
    expect(nav && dock).toBeTruthy();
    expect(nav!.y + nav!.height).toBeLessThanOrEqual(dock!.y);
  });
});
