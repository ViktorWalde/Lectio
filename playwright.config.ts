import { defineConfig, devices } from '@playwright/test';

const PORT = 4300;
const CI = !!process.env['CI'];

const desktop = { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } };
const mobile = devices['Pixel 7'];

/**
 * Dois grupos de projetos:
 * - desktop/mobile: testes funcionais (rodam em qualquer máquina com o Chromium do Playwright);
 * - visual-*: comparação de screenshots, só dentro da imagem oficial (scripts/playwright-docker.sh),
 *   para que fontes e antialiasing sejam idênticos localmente e na CI.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI
    ? [['list'], ['html', { open: 'never' }], ['github']]
    : [['list'], ['html', { open: 'never' }]],
  snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{arg}{ext}',
  expect: {
    toHaveScreenshot: { animations: 'disabled', caret: 'hide', scale: 'css' },
  },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', testIgnore: /visual\.spec\.ts/, use: desktop },
    { name: 'mobile', testIgnore: /visual\.spec\.ts/, use: mobile },
    { name: 'visual-desktop', testMatch: /visual\.spec\.ts/, use: desktop },
    { name: 'visual-mobile', testMatch: /visual\.spec\.ts/, use: mobile },
  ],
  webServer: {
    command: `npx ng serve --port ${PORT} --host 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !CI,
    timeout: 120_000,
  },
});
