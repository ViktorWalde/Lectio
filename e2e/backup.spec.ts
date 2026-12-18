import { readFile } from 'node:fs/promises';

import { Page, expect, test } from '@playwright/test';

import { openHome, openWork, trackErrors } from './support/app';

const backup = (page: Page) => page.locator('.backup');

/** Grifa o primeiro bloco e fixa a obra: dados para levar no backup. */
async function readSomething(page: Page): Promise<void> {
  await openHome(page);
  await openWork(page, 'C++23 & Abstrações');
  const block = page.locator('.doc-block').first();
  await block.click();
  await block.locator('.hl-dot.amber').click();
  await page.keyboard.press('t');
  await page.locator('.toc-panel').getByRole('button', { name: '☆ Fixar obra' }).click();
  await page.keyboard.press('Escape');
}

test.describe('backup', () => {
  test('exportar num navegador e importar em outro', async ({ page, browser }, testInfo) => {
    const errors = trackErrors(page);
    await readSomething(page);
    await openHome(page);
    const downloading = page.waitForEvent('download');
    await backup(page).getByRole('button', { name: 'Exportar backup' }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/^lectiolume-backup-\d{4}-\d{2}-\d{2}\.json$/);
    const file = testInfo.outputPath('backup.json');
    await download.saveAs(file);
    const saved = JSON.parse(await readFile(file, 'utf8'));
    expect(saved.format).toBe('lectiolume-backup');
    expect(saved.data.annotations).toHaveLength(1);
    expect(errors).toEqual([]);

    // Outro navegador: armazenamento vazio.
    const other = await browser.newContext(testInfo.project.use);
    const fresh = await other.newPage();
    await openHome(fresh);
    await expect(fresh.locator('.quick[data-variant="shelf"]')).toHaveCount(0);
    await backup(fresh).locator('input[type="file"]').setInputFiles(file);
    const preview = backup(fresh).locator('.backup-preview');
    await expect(preview).toContainText('1 grifo');
    await expect(preview).toContainText('1 fixado');
    await preview.getByRole('button', { name: 'Importar', exact: true }).click();
    await expect(fresh.locator('.lectio-toast')).toContainText('Backup importado');
    await expect(preview).toHaveCount(0);
    await expect(fresh.locator('.quick[data-variant="shelf"]')).toContainText(
      'C++23 & Abstrações Zero-Overhead',
    );

    // Continua lá depois de recarregar: foi gravado.
    await fresh.reload();
    await expect(fresh.locator('.quick[data-variant="shelf"] kbd')).toHaveText(['1']);
    await fresh.keyboard.press('1');
    await expect(fresh.locator('.doc-block[data-highlight="amber"]')).toHaveCount(1);
    await other.close();
  });

  test('arquivo que não é backup: aviso e nada muda', async ({ page }) => {
    await openHome(page);
    await backup(page)
      .locator('input[type="file"]')
      .setInputFiles({
        name: 'notas.json',
        mimeType: 'application/json',
        buffer: Buffer.from('[1]'),
      });
    await expect(backup(page).getByRole('alert')).toHaveText(
      'Este arquivo não é um backup do Lectiolume.',
    );
    await expect(backup(page).locator('.backup-preview')).toHaveCount(0);
  });
});
