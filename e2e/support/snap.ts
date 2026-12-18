import { Page, expect } from '@playwright/test';

import { fontsReady } from './app';

/* Captura de tela para a regressão visual (e2e/visual.spec.ts). */

interface SnapOptions {
  readonly fullPage?: boolean;
  /** Animações já congeladas pelo teste (ex.: virada no meio): não adiantar até o fim. */
  readonly frozen?: boolean;
}

export async function snap(page: Page, name: string, opts: SnapOptions = {}): Promise<void> {
  await fontsReady(page);
  await page.mouse.move(0, 0); // nenhum hover acidental no screenshot
  // Entradas de painel terminadas: no meio da transição o texto fica em meio pixel.
  if (!opts.frozen) await page.waitForFunction(transitionsDone);
  // Sempre do topo: a posição de rolagem depende de cliques anteriores, e na página inteira
  // a janela rolada desloca os elementos fixos (HUD, dock) entre capturas.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(page).toHaveScreenshot(`${name}.png`, {
    fullPage: opts.fullPage ?? false,
    ...(opts.frozen ? { animations: 'allow' as const } : {}),
  });
}

/**
 * Nenhuma transição rodando. Não contam as animações infinitas (um indicador pulsando) nem as
 * longas, de mais de 2 s (a contagem do glossário): não são entrada de painel.
 */
function transitionsDone(): boolean {
  return document.getAnimations().every((a) => {
    const timing = a.effect?.getComputedTiming();
    return (
      a.playState !== 'running' ||
      timing?.iterations === Infinity ||
      Number(timing?.duration ?? 0) > 2_000
    );
  });
}
