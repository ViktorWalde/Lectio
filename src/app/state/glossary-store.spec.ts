import { TestBed } from '@angular/core/testing';

import { buildWork, provideContent, settle } from '../testing/content-fixtures';
import { GLOSSARY_VISIBLE_MS, GlossaryStore } from './glossary-store';

const entry = (term: string) => ({ term, category: 'C++', definition: `Definição de ${term}` });

describe('GlossaryStore: o verbete some sozinho', () => {
  let glossary: GlossaryStore;
  const later = (ms: number) => vi.advanceTimersByTime(ms);

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideContent([buildWork()], [], { RAII: entry('RAII'), SFINAE: entry('SFINAE') }),
      ],
    });
    glossary = TestBed.inject(GlossaryStore);
    await settle();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  });

  afterEach(() => vi.useRealTimers());

  it(`fecha ${GLOSSARY_VISIBLE_MS / 1000} s depois de abrir`, () => {
    glossary.open('RAII');
    later(GLOSSARY_VISIBLE_MS - 1);
    expect(glossary.active()?.term).toBe('RAII');
    later(1);
    expect(glossary.active()).toBeNull();
  });

  it('com o ponteiro ou o foco nele, a contagem para e depois continua de onde parou', () => {
    glossary.open('RAII');
    later(4_000);
    glossary.hold('pointer');
    glossary.hold('focus');
    later(60_000);
    glossary.release('pointer');
    later(60_000); // o foco ainda segura
    expect(glossary.held()).toBe(true);
    glossary.release('focus');
    expect(glossary.held()).toBe(false);
    later(GLOSSARY_VISIBLE_MS - 4_000 - 1);
    expect(glossary.active()).not.toBeNull();
    later(1);
    expect(glossary.active()).toBeNull();
  });

  it('abrir outro termo (ou o mesmo) recomeça a contagem', () => {
    glossary.open('RAII');
    const first = glossary.opening();
    later(8_000);
    glossary.open('SFINAE');
    later(8_000);
    expect(glossary.active()?.term).toBe('SFINAE');
    glossary.open('SFINAE');
    expect(glossary.opening()).toBeGreaterThan(first + 1);
    later(GLOSSARY_VISIBLE_MS - 1);
    expect(glossary.active()).not.toBeNull();
  });

  it('fechar antes cancela a contagem; termo sem verbete não abre nada', () => {
    glossary.open('RAII');
    glossary.close();
    glossary.open('inexistente');
    expect(glossary.active()).toBeNull();
    glossary.hold('pointer'); // sem verbete aberto, não segura nada
    expect(glossary.held()).toBe(false);
  });
});
