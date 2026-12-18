import { TestBed } from '@angular/core/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { Router } from '@angular/router';

import { App } from './app';
import { appConfig } from './app.config';
import { CATALOG } from './core/data/catalog';
import { PublishedFiles } from './platform/published-files';
import { NavigationStore } from './state/navigation-store';
import { PreferencesStore } from './state/preferences-store';
import { ReaderSession } from './state/reader-session';

/** O shell com a configuração real: rotas, telas carregadas sob demanda e acervo assíncrono. */
describe('App (shell)', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        ...appConfig.providers,
        provideLocationMocks(),
        // Sem servidor nos testes: o acervo gerado chega vazio, e a estante mostra a demonstração.
        { provide: PublishedFiles, useValue: { json: () => Promise.resolve({ works: [] }) } },
      ],
    }).compileComponents();
  });

  async function render(url = '/') {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('renders the Lectiolume shell with the default palette', async () => {
    const { el } = await render();
    const shell = el.querySelector('.lectio-shell');
    expect(shell?.getAttribute('data-palette')).toBe('amber_paper');
    expect(el.textContent).toContain('Lectiolume');
  });

  it('lists every work of the catalog on the shelf', async () => {
    const { el } = await render();
    for (const w of CATALOG) expect(el.textContent).toContain(w.title);
  });

  it('opens a work in the reader (Documentation mode)', async () => {
    const { fixture, el } = await render();
    const work = CATALOG[1];
    TestBed.inject(ReaderSession).openWork(work.id);
    await fixture.whenStable();
    const nav = TestBed.inject(NavigationStore);
    expect(nav.view()).toBe('reader');
    expect(nav.currentWork()?.id).toBe(work.id);
    expect(el.querySelector('.docs-article')?.textContent).toContain(work.sections[0].title);
    expect(document.title).toBe(`${work.title} · Lectiolume`);
  });

  it('opens a shared section link directly', async () => {
    const work = CATALOG[2];
    const section = work.sections.at(-1)!;
    const { el } = await render(`/ler/${work.id}/${section.id}`);
    expect(TestBed.inject(NavigationStore).sectionId()).toBe(section.id);
    expect(el.querySelector(`#sec-${section.id}`)).not.toBeNull();
  });

  it('tells the reader when the work does not exist', async () => {
    const { el } = await render('/ler/obra-que-nao-existe');
    expect(el.textContent).toContain('Obra não encontrada');
    expect(el.querySelector('.docs-article')).toBeNull();
  });

  it('renders the open book when the reading mode is book_spread', async () => {
    TestBed.inject(PreferencesStore).set('readingMode', 'book_spread');
    const { el } = await render(`/ler/${CATALOG[0].id}`);
    expect(el.querySelector('.book-stage')).not.toBeNull();
    expect(el.querySelector('.book-counter')?.textContent).toMatch(/1\s*\/\s*\d+/);
  });

  it('restores sanitized preferences from storage', async () => {
    localStorage.setItem(
      'lectio.v1.prefs',
      JSON.stringify({ palette: 'night_sepia', fontSizePx: 400, fontFamily: 'comic' }),
    );
    const { el } = await render();
    const prefs = TestBed.inject(PreferencesStore).prefs();
    expect(prefs).toMatchObject({
      palette: 'night_sepia',
      fontSizePx: 26,
      fontFamily: 'serif_ergonomic',
    });
    expect(el.querySelector('.lectio-shell')?.getAttribute('data-palette')).toBe('night_sepia');
  });
});
