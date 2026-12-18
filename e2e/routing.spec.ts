import { Page, expect, test } from '@playwright/test';

import { openHome, openWork, trackErrors } from './support/app';

/** Distância do topo da janela até o título da seção (negativo: já passou). */
const headingTop = (page: Page, sectionId: string) =>
  page
    .locator(`#sec-${sectionId} .doc-section-title`)
    .evaluate((el) => el.getBoundingClientRect().top);

/** Ponto de leitura gravado no navegador (a gravação tem debounce de 400 ms). */
const savedBlock = (page: Page, workId: string): Promise<string | undefined> =>
  page.evaluate(
    (id) => JSON.parse(localStorage.getItem('lectio.v2.progress') ?? '{}')[id]?.lastBlockId,
    workId,
  );

test.describe('endereços: a URL é o trecho aberto', () => {
  test('o link de uma seção abre a obra já nela', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/ler/cpp23-moderno/cpp-s2');
    await expect(page.locator('#sec-cpp-s2 .doc-section-title')).toBeInViewport();
    await expect(page).toHaveTitle('C++23 & Abstrações Zero-Overhead · Lectiolume');
    // Depois de as fontes chegarem, o título fica logo abaixo do HUD (72–80 px), não sob ele,
    // e a URL continua na seção pedida: o leitor não a troca pela anterior.
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    const top = await headingTop(page, 'cpp-s2');
    expect(top).toBeGreaterThan(70);
    expect(top).toBeLessThan(130);
    expect(page.url()).toMatch(/\/ler\/cpp23-moderno\/cpp-s2$/);
    expect(errors).toEqual([]);
  });

  test('o link de um bloco (#fragmento) leva até ele', async ({ page }) => {
    await page.goto('/ler/cpp23-moderno/cpp-s2#cpp-b6');
    await expect(page.locator('#blk-cpp-b6')).toBeInViewport();
  });

  test('a URL acompanha a seção enquanto se lê', async ({ page }) => {
    await openHome(page);
    await openWork(page, 'C++23 & Abstrações');
    await expect(page).toHaveURL(/\/ler\/cpp23-moderno\/cpp-s1$/);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(page).toHaveURL(/\/ler\/cpp23-moderno\/cpp-s2$/);
  });

  test('Voltar sai do leitor para a estante, e Avançar retorna ao mesmo trecho', async ({
    page,
  }) => {
    await openHome(page);
    await openWork(page, 'C++23 & Abstrações');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(page).toHaveURL(/cpp-s2$/);
    await page.waitForTimeout(600);
    const reading = await savedBlock(page, 'cpp23-moderno');
    expect(reading).toBeTruthy();

    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.book-volume').first()).toBeVisible();
    // Sair pelo Voltar não pode trocar o ponto de leitura pelo topo da página de destino.
    await page.waitForTimeout(600);
    expect(await savedBlock(page, 'cpp23-moderno')).toBe(reading);

    await page.goForward();
    await expect(page).toHaveURL(/cpp-s2$/);
    await expect(page.locator(`#blk-${reading}`)).toBeInViewport();
  });

  test('voltar a uma obra retoma onde parou, mesmo com as fontes demorando', async ({ page }) => {
    // O leitor espera as fontes antes de se posicionar. Rolar nessa espera não pode gravar
    // o topo da página no lugar da posição salva.
    await page.addInitScript(() => {
      const fonts = document.fonts;
      Object.defineProperty(fonts, 'ready', {
        get: () => new Promise((resolve) => setTimeout(() => resolve(fonts), 1_500)),
      });
    });
    await openHome(page);
    await openWork(page, 'C++23 & Abstrações');
    await page.waitForTimeout(1_500);
    // Metade da obra: no fim, ela sai de "Continuar Lendo".
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight / 2));
    await page.waitForTimeout(600);
    const reading = await savedBlock(page, 'cpp23-moderno');
    expect(reading).not.toBe('cpp-b1');

    await page.goto('/');
    await page.locator('.continue-card').first().click();
    await page.waitForTimeout(300);
    await page.mouse.move(400, 400);
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(2_000);
    expect(await savedBlock(page, 'cpp23-moderno')).toBe(reading);
    await expect(page.locator(`#blk-${reading}`)).toBeInViewport();
  });

  test('obra inexistente: aviso e caminho de volta à estante', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/ler/obra-que-nao-existe');
    await expect(page.getByText('Obra não encontrada')).toBeVisible();
    await page.getByRole('button', { name: 'Ir para a estante' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.book-volume').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('endereço desconhecido volta para a estante', async ({ page }) => {
    await page.goto('/pagina/que/nao/existe');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('.book-volume').first()).toBeVisible();
  });
});
