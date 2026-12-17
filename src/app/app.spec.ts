import { TestBed } from '@angular/core/testing';

import { App } from './app';
import { CATALOG } from './core/data/catalog';
import { NavigationStore } from './state/navigation-store';
import { PreferencesStore } from './state/preferences-store';
import { ReaderSession } from './state/reader-session';

describe('App (shell)', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
  });

  async function render() {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('renders the Lectio shell with the default palette', async () => {
    const { el } = await render();
    const shell = el.querySelector('.lectio-shell');
    expect(shell?.getAttribute('data-palette')).toBe('amber_paper');
    expect(el.textContent).toContain('Lectio');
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
    expect(nav.currentWork().id).toBe(work.id);
    expect(el.querySelector('.docs-article')?.textContent).toContain(work.sections[0].title);
  });

  it('renders the open book when the reading mode is book_spread', async () => {
    const { fixture, el } = await render();
    const session = TestBed.inject(ReaderSession);
    session.openWork(CATALOG[0].id);
    session.setReadingMode('book_spread');
    await fixture.whenStable();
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
