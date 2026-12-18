import { ConsoleMessage, Page, expect } from '@playwright/test';

/** 6 obras de demonstração e os 8 volumes da linguagem C. */
export const WORK_COUNT = 14;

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

interface SlowFontsWindow {
  fontsArriveAt: number;
}

/**
 * Simula fontes da web lentas (rede ruim, primeira visita): depois de `delayFonts`, o
 * `document.fonts` diz que ainda está carregando e só resolve `ready` quando elas "chegam".
 */
export async function simulateSlowFonts(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const fonts = document.fonts;
    const w = window as unknown as SlowFontsWindow;
    w.fontsArriveAt = 0;
    const wait = () => Math.max(0, w.fontsArriveAt - Date.now());
    Object.defineProperty(fonts, 'status', { get: () => (wait() > 0 ? 'loading' : 'loaded') });
    Object.defineProperty(fonts, 'ready', {
      get: () => new Promise((resolve) => setTimeout(() => resolve(fonts), wait())),
    });
  });
}

/** As fontes simuladas chegam `ms` depois de agora. */
export async function delayFonts(page: Page, ms: number): Promise<void> {
  await page.evaluate((delay) => {
    (window as unknown as SlowFontsWindow).fontsArriveAt = Date.now() + delay;
  }, ms);
}
