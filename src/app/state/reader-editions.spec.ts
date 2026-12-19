import { TestBed } from '@angular/core/testing';

import { ContentSource } from '../core/content/content-source';
import { summarizeWork } from '../core/content/static-source';
import { Work, WorkEdition } from '../core/models';
import { NATIVE_TRANSLATOR, NativeTranslator } from '../platform/native-translator';
import { buildWork, loadWork, settle } from '../testing/content-fixtures';
import { provideMemoryStorage } from '../testing/platform-fixtures';
import { fakeEngine } from '../testing/translator-fixtures';
import { CONTENT_SOURCE, LibraryStore } from './library-store';
import { NavigationStore } from './navigation-store';
import { ReaderTranslation } from './reader-translation';
import { ReadingProgressStore } from './reading-progress-store';
import { ToastStore } from './toast-store';

/** Espera a fila de promessas andar. */
const flush = () => new Promise((resolve) => setTimeout(resolve));

describe('ReaderEditions: o ícone numa obra com edições', () => {
  const editions: WorkEdition[] = [
    { language: 'pt-BR', kind: 'translation', file: 'c/um.pt-BR.json' },
    { language: 'en', kind: 'original', file: 'c/um.en.json' },
  ];
  const base = buildWork({ id: 'c-um', sections: 2, blocksPerSection: 2 });
  const translated: Work = { ...base, title: 'Um', editions };
  const original: Work = { ...base, title: 'One', language: 'en', editions };
  const other: Work = { ...buildWork({ id: 'c-dois', sections: 1 }), editions };

  /** Fonte com as duas edições; o original, na primeira vez, só chega quando o teste manda. */
  function setUpEditions(
    engine: NativeTranslator | null = fakeEngine('available').engine,
    { failFirstOriginal = false } = {},
  ) {
    let release: () => void = () => undefined;
    const requests: string[] = [];
    const source: ContentSource = {
      loadCatalog: async () => ({
        works: [translated, other].map(summarizeWork),
        glossary: {},
        tracks: [],
      }),
      loadWork: async (id, language) => {
        requests.push(`${id}:${language ?? '-'}`);
        if (id === other.id) return language === 'en' ? { ...other, language: 'en' } : other;
        if (language !== 'en') return translated;
        if (failFirstOriginal && requests.filter((r) => r === 'c-um:en').length === 1) {
          throw new Error('sem rede');
        }
        if (requests.filter((r) => r === 'c-um:en').length === 1) {
          await new Promise<void>((resolve) => (release = resolve));
        }
        return original;
      },
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: CONTENT_SOURCE, useValue: source },
        provideMemoryStorage(),
        { provide: NATIVE_TRANSLATOR, useValue: engine },
      ],
    });
    TestBed.inject(LibraryStore).works(); // carrega o catálogo
    return {
      translation: TestBed.inject(ReaderTranslation),
      nav: TestBed.inject(NavigationStore),
      requests,
      release: () => release(),
    };
  }

  it('o ícone troca de edição, não chama o tradutor do navegador e acende no original', async () => {
    const { translation, nav, release } = setUpEditions();
    await settle();
    await loadWork('c-um');
    expect(translation.available()).toBe(true);
    expect(translation.edition()?.kind).toBe('translation');
    expect(translation.label()).toBe('Ver o original em inglês');
    expect(translation.pressed()).toBeNull();
    expect(translation.displayedLanguage()).toBe('pt-BR');

    const probe = vi.fn();
    TestBed.inject(ReadingProgressStore).registerProbe(probe);
    translation.toggle();
    // A posição atual é medida antes da troca: a outra edição abre no mesmo trecho.
    expect(probe).toHaveBeenCalledTimes(1);
    await flush();
    // Até o original chegar, a tradução continua na tela, e o ícone mostra que está buscando.
    expect(nav.currentWork()).toBe(translated);
    expect(nav.workStatus()).toBe('ready');
    expect(translation.working()).toBe(true);

    release();
    await settle();
    expect(nav.currentWork()).toBe(original);
    expect(translation.active()).toBe(false);
    expect(translation.highlighted()).toBe(true);
    expect(translation.label()).toBe('Ver a tradução em português');
    expect(translation.displayedLanguage()).toBe('en');
  });

  it('a outra edição não chega: a tela fica na de antes, um aviso explica e o ícone tenta de novo', async () => {
    const { translation, nav, requests } = setUpEditions(undefined, { failFirstOriginal: true });
    await settle();
    await loadWork('c-um');
    translation.toggle();
    await settle();
    expect(nav.currentWork()).toBe(translated);
    expect(nav.workStatus()).toBe('ready');
    expect(nav.edition()).toBe('pt-BR');
    expect(translation.label()).toBe('Ver o original em inglês');
    expect(translation.working()).toBe(false);
    expect(TestBed.inject(ToastStore).message()).toBe(
      'Não foi possível abrir o original em inglês. Confira a conexão e tente de novo.',
    );

    translation.toggle();
    await settle();
    expect(nav.currentWork()).toBe(original);
    expect(requests).toEqual(['c-um:-', 'c-um:en', 'c-um:pt-BR', 'c-um:en']);
  });

  it('a escolha vale para a obra seguinte; voltar pede a edição em português', async () => {
    const { translation, nav, requests, release } = setUpEditions();
    await settle();
    await loadWork('c-um');
    translation.toggle();
    await flush();
    release();
    await settle();

    await loadWork('c-dois');
    expect(nav.currentWork()?.language).toBe('en');
    await loadWork('c-um');
    translation.toggle();
    await settle();
    expect(nav.currentWork()).toBe(translated);
    expect(requests).toEqual(['c-um:-', 'c-um:en', 'c-dois:en', 'c-um:en', 'c-um:pt-BR']);
  });
});
