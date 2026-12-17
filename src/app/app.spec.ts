import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { CATALOG } from './core/data/catalog';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
  });

  async function render() {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement, app: fixture.componentInstance };
  }

  it('renders the Lectio shell with the default palette', async () => {
    const { el } = await render();
    const shell = el.querySelector('.lectio-shell');
    expect(shell).not.toBeNull();
    expect(shell?.getAttribute('data-palette')).toBe('amber_paper');
    expect(el.textContent).toContain('Lectio');
  });

  it('lists every work of the catalog on the shelf', async () => {
    const { el } = await render();
    for (const w of CATALOG) expect(el.textContent).toContain(w.title);
  });

  it('opens a work in the reader and records it as the current work', async () => {
    const { fixture, app, el } = await render();
    const work = CATALOG[1];
    app.openWork(work.id);
    await fixture.whenStable();
    expect(app.activeView()).toBe('reader');
    expect(app.currentWork().id).toBe(work.id);
    expect(el.textContent).toContain(work.sections[0].title);
  });

  it('restores sanitized preferences from storage', async () => {
    localStorage.setItem(
      'lectio.v1.prefs',
      JSON.stringify({ palette: 'night_sepia', fontSizePx: 400, fontFamily: 'comic' })
    );
    const { app } = await render();
    expect(app.prefs().palette).toBe('night_sepia');
    expect(app.prefs().fontSizePx).toBe(26);
    expect(app.prefs().fontFamily).toBe('serif_ergonomic');
  });
});
