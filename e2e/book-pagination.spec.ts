import { Page, expect, test } from '@playwright/test';

/** Uma página do livro visível: altura útil do texto e altura de cada item, em px. */
interface MeasuredPage {
  readonly capacity: number;
  readonly items: readonly number[];
}

/** Arredondamento do layout (px fracionários). */
const SLACK = 0.5;
/** Obras com parágrafos, destaques, código e tabela. */
const WORKS = ['cpp23-moderno', 'embarcados-determinismo'];

async function openBookAt(page: Page, workId: string, fontSizePx: number): Promise<number> {
  await page.addInitScript(
    (prefs) => localStorage.setItem('lectio.v1.prefs', JSON.stringify(prefs)),
    { readingMode: 'book_spread', fontSizePx, lineHeight: 1.7 },
  );
  await page.goto(`/ler/${workId}`);
  const counter = page.locator('.book-counter');
  await expect(counter).toHaveText(/^\s*1\s*\//);
  // Fonte da web carregada e remedida: a paginação final.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  return Number((await counter.innerText()).split('/')[1].trim());
}

/** Mede as páginas da abertura visível como o molde mede a coluna (book-measure.ts). */
function measureSpread(page: Page): Promise<MeasuredPage[]> {
  return page.evaluate(() => {
    const grid = document.querySelector<HTMLElement>('.book-stage .book-base-grid');
    if (!grid) throw new Error('livro não está na tela');
    // Um bloco maior que a página estica o livro: a altura útil é a da moldura.
    const growth = Math.max(0, grid.offsetHeight - parseFloat(getComputedStyle(grid).minHeight));
    const flows = grid.querySelectorAll<HTMLElement>('.book-page-flow');
    return Array.from(flows, (flow) => {
      const tops: number[] = [];
      let titleTop: number | null = null;
      let end = 0;
      for (const el of Array.from(flow.children)) {
        if (el.classList.contains('book-chapter-title')) {
          titleTop = el.getBoundingClientRect().top;
          continue;
        }
        const box = el.firstElementChild;
        if (!box) continue;
        const rect = box.getBoundingClientRect();
        tops.push(titleTop ?? rect.top);
        titleTop = null;
        end = rect.bottom + parseFloat(getComputedStyle(box).marginBottom);
      }
      const capacity = flow.getBoundingClientRect().height - growth;
      return { capacity, items: tops.map((top, i) => (tops[i + 1] ?? end) - top) };
    });
  });
}

async function measureBook(page: Page, spreads: number): Promise<MeasuredPage[]> {
  const pages: MeasuredPage[] = [];
  for (let s = 1; s <= spreads; s++) {
    if (s > 1) {
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('.book-counter')).toHaveText(new RegExp(`^\\s*${s}\\s*/`));
    }
    pages.push(...(await measureSpread(page)).filter((p) => p.items.length > 0));
  }
  return pages;
}

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

test.describe('livro aberto — paginação pela medida real', () => {
  test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

  for (const fontSizePx of [14, 18, 26]) {
    test(`fonte ${fontSizePx} px: cada página leva o que cabe e nada transborda`, async ({
      page,
    }) => {
      for (const workId of WORKS) {
        const pages = await measureBook(page, await openBookAt(page, workId, fontSizePx));
        expect(pages.length, workId).toBeGreaterThan(1);
        pages.forEach((p, i) => {
          const where = `${workId}, página ${i + 1}`;
          // Só um bloco maior que a página pode passar da moldura (bloco não se parte).
          if (p.items.length > 1) {
            expect(sum(p.items), where).toBeLessThanOrEqual(p.capacity + SLACK);
          }
          // A página só fecha se o primeiro item da seguinte não caberia nela.
          const next = pages[i + 1];
          if (next) expect(sum(p.items) + next.items[0], where).toBeGreaterThan(p.capacity - SLACK);
        });
      }
    });
  }
});
