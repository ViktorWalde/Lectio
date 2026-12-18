import { TestBed } from '@angular/core/testing';

import { buildWork, loadWork, provideContent, settle } from '../testing/content-fixtures';
import { provideMemoryStorage } from '../testing/platform-fixtures';
import {
  NATIVE_TRANSLATOR,
  NativeTranslator,
  TranslatorAvailability,
} from '../platform/native-translator';
import { NavigationStore } from './navigation-store';
import { ReaderTranslation } from './reader-translation';
import { ToastStore } from './toast-store';

/** Tradutor do navegador falso: o modelo "baixa" quando o teste manda, e a tradução marca o texto. */
function fakeEngine(availability: TranslatorAvailability = 'downloadable') {
  const calls: string[] = [];
  let finishDownload: () => void = () => undefined;
  let progress: (loaded: number) => void = () => undefined;
  const engine: NativeTranslator = {
    availability: async () => availability,
    create: (_source, _target, onProgress) => {
      progress = onProgress;
      return new Promise((resolve) => {
        finishDownload = () =>
          resolve({
            translate: async (text) => {
              calls.push(text);
              return `EN[${text}]`;
            },
            destroy: () => undefined,
          });
      });
    },
  };
  return {
    engine,
    calls,
    download: (loaded: number) => progress(loaded),
    finish: () => finishDownload(),
  };
}

function setUp(engine: NativeTranslator | null) {
  const works = [
    buildWork({ sections: 3, blocksPerSection: 2 }),
    buildWork({ id: 'outra', sections: 1 }),
  ];
  TestBed.configureTestingModule({
    providers: [
      provideContent(works),
      provideMemoryStorage(),
      { provide: NATIVE_TRANSLATOR, useValue: engine },
    ],
  });
  return TestBed.inject(ReaderTranslation);
}

/** Espera a fila de promessas da tradução andar. */
const flush = () => new Promise((resolve) => setTimeout(resolve));

describe('ReaderTranslation: tradutor nativo do navegador', () => {
  it('sem tradutor no navegador, o ícone não aparece e nada muda', async () => {
    const translation = setUp(null);
    await loadWork('obra');
    expect(translation.available()).toBe(false);
    translation.toggle();
    expect(translation.active()).toBe(false);
  });

  it('baixa o modelo, traduz a seção aberta primeiro e troca o texto exibido', async () => {
    const fake = fakeEngine();
    const translation = setUp(fake.engine);
    await loadWork('obra');
    const nav = TestBed.inject(NavigationStore);
    const [first, second] = nav.currentWork()!.sections;
    nav.setSection(second.id);
    await settle();
    expect(translation.available()).toBe(true);
    expect(translation.label()).toBe('Traduzir para o inglês com o tradutor do navegador');

    translation.toggle();
    fake.download(0.4);
    expect(translation.phase()).toBe('downloading');
    expect(translation.label()).toBe('Baixando o tradutor do navegador (40%)');

    fake.finish();
    await flush();
    await flush();
    expect(fake.calls[0]).toBe(second.title);
    while (translation.phase() === 'translating') await flush();
    expect(translation.phase()).toBe('on');
    const shown = translation.displayedWork()!;
    expect(shown.sections[0].title).toBe(`EN[${first.title}]`);
    expect(shown.sections[0].blocks.map((b) => b.id)).toEqual(first.blocks.map((b) => b.id));
    expect(translation.label()).toBe('Ver o original em português');
  });

  it('desligar volta ao original; religar usa o que já foi traduzido', async () => {
    const fake = fakeEngine('available');
    const translation = setUp(fake.engine);
    await loadWork('obra');
    translation.toggle();
    expect(translation.phase()).toBe('translating');
    fake.finish();
    while (translation.phase() !== 'on') await flush();
    const calls = fake.calls.length;

    translation.toggle();
    const original = TestBed.inject(NavigationStore).currentWork();
    expect(translation.displayedWork()).toBe(original);
    translation.toggle();
    while (translation.phase() !== 'on') await flush();
    expect(fake.calls.length).toBe(calls);
    expect(translation.displayedWork()?.sections[0].title).toMatch(/^EN\[/);
  });

  it('abrir outra obra no meio para a tradução, sem sessão pela metade', async () => {
    const fake = fakeEngine('available');
    const translation = setUp(fake.engine);
    await loadWork('obra');
    translation.toggle();
    await loadWork('outra');
    fake.finish();
    await flush();
    expect(translation.active()).toBe(false);
    expect(translation.displayedWork()?.id).toBe('outra');
  });

  it('se o navegador não prepara o tradutor, avisa e volta ao original', async () => {
    const engine: NativeTranslator = {
      availability: async () => 'downloadable',
      create: () => Promise.reject(new Error('NotAllowedError')),
    };
    const translation = setUp(engine);
    await loadWork('obra');
    translation.toggle();
    await flush();
    expect(translation.active()).toBe(false);
    expect(TestBed.inject(ToastStore).message()).toBe(
      'O navegador não conseguiu preparar o tradutor.',
    );
  });
});
