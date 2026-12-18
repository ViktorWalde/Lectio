import { Locator, Page, expect } from '@playwright/test';

import { openHome, openWork } from './app';

/** Abre uma obra direto no Modo Livro Aberto, na primeira abertura. */
export async function openBook(page: Page, title = 'Sistemas Embarcados'): Promise<Locator> {
  await openHome(page);
  await openWork(page, title);
  await page.keyboard.press('m');
  const counter = page.locator('.book-counter');
  await expect(counter).toHaveText(/^\s*1\s*\//);
  return counter;
}

export async function spreadCount(counter: Locator): Promise<number> {
  return Number((await counter.innerText()).split('/')[1].trim());
}

/**
 * Congela a virada em andamento numa fração do tempo (0–1). As demais animações vão para
 * o estado final (ou inicial, se infinitas) — como o `animations: 'disabled'` do Playwright,
 * que não dá para usar aqui porque adiantaria a virada até o fim.
 */
export async function freezeTurn(page: Page, fraction: number): Promise<void> {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .some((a) => !!(a.effect as KeyframeEffect | null)?.target?.closest('.page-turn-stage')),
  );
  await page.evaluate((f) => {
    for (const a of document.getAnimations()) {
      const effect = a.effect as KeyframeEffect | null;
      if (effect?.target?.closest('.page-turn-stage')) {
        a.pause();
        a.currentTime = Number(effect.getTiming().duration) * f;
      } else if (effect?.getComputedTiming().endTime === Infinity) {
        a.cancel();
      } else {
        a.finish();
      }
    }
  }, fraction);
}

/** Retoma a virada congelada e espera ela terminar. */
export async function releaseTurn(page: Page): Promise<void> {
  await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
  await expect(page.locator('.page-turn-stage')).toHaveCount(0);
}
