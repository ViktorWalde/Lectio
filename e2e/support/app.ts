import { ConsoleMessage, Page, expect } from '@playwright/test';

export const WORK_COUNT = 6;

/** Coleta erros de console e exceções não tratadas; o teste compara com []. */
export function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  return errors;
}

/** Abre a estante e espera todos os volumes (a entrada é escalonada). */
export async function openHome(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.locator('.lectio-shell')).toBeVisible();
  await expect(page.locator('.book-volume')).toHaveCount(WORK_COUNT);
}

/** Abre uma obra pelo título visível na estante (Modo Documentação). */
export async function openWork(page: Page, title: string): Promise<void> {
  await page.locator('.book-volume', { hasText: title }).click();
  await expect(page.locator('.doc-section-title').first()).toBeVisible();
  // O leitor restaura a posição salva logo após abrir (rolagem assíncrona); interagir antes disso
  // faz a página rolar no meio do teste.
  await page.waitForTimeout(250);
}

/** Espera as webfonts: sem isso o screenshot pode pegar a fonte de fallback. */
export async function fontsReady(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}
