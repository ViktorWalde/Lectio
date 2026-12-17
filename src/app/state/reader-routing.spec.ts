import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { ReadingProgressRecord } from '../core/models';
import { spreadForBlock } from '../core/reader/pagination';
import { buildWork, provideContent, settle } from '../testing/content-fixtures';
import { goBack, history, provideTestRouting, visit } from '../testing/routing-fixtures';
import { BookStore } from './book-store';
import { HudStore } from './hud-store';
import { NavigationStore } from './navigation-store';
import { PreferencesStore } from './preferences-store';
import { ReaderSession } from './reader-session';
import { ReadingProgressStore } from './reading-progress-store';
import { ToastStore } from './toast-store';
import { ViewportStore } from './viewport-store';

const docA = buildWork({ id: 'a' });
const docB = buildWork({ id: 'b' });

function saved(workId: string, lastSectionId: string, lastBlockId: string): ReadingProgressRecord {
  return {
    workId,
    percent: 50,
    lastSectionId,
    lastBlockId,
    scrollY: 0,
    scrollRatio: 0.5,
    updatedAt: 1,
  };
}

describe('ReaderRouting: a URL abre o leitor no trecho', () => {
  let nav: NavigationStore;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideContent([docA, docB]), provideTestRouting()],
    });
    TestBed.inject(ViewportStore).width.set(1280);
    TestBed.inject(ViewportStore).height.set(900);
    nav = TestBed.inject(NavigationStore);
  });

  it('link de seção: abre a obra posicionada na seção, sem animação', async () => {
    await visit('/ler/a/a-s3');
    expect(nav.view()).toBe('reader');
    expect(nav.currentWork()?.id).toBe('a');
    expect(nav.sectionId()).toBe('a-s3');
    expect(nav.scrollRequest()).toEqual({ kind: 'section', sectionId: 'a-s3', smooth: false });
  });

  it('link de bloco (#fragmento): vai ao bloco', async () => {
    await visit('/ler/a/a-s2#a-s2-b7');
    expect(nav.scrollRequest()).toEqual({ kind: 'block', blockId: 'a-s2-b7', smooth: false });
  });

  it('recarregar na seção salva restaura o bloco exato, não o início da seção', async () => {
    TestBed.inject(PreferencesStore).set('readingMode', 'book_spread');
    TestBed.inject(ReadingProgressStore).save(saved('a', 'a-s3', 'a-s3-b12'));
    await visit('/ler/a/a-s3');
    const book = TestBed.inject(BookStore);
    expect(spreadForBlock(book.pages(), 'a-s3-b0', true)).not.toBe(book.spread()); // pré-condição
    expect(book.spread()).toBe(spreadForBlock(book.pages(), 'a-s3-b12', true));
    expect(book.turn()).toBeNull();
  });

  it('a URL acompanha a leitura sem criar entradas no histórico', async () => {
    TestBed.inject(PreferencesStore).set('readingMode', 'book_spread');
    await visit('/ler/a');
    expect(TestBed.inject(Router).url).toBe('/ler/a/a-s0');
    const pushes = history().urlChanges.length;

    const book = TestBed.inject(BookStore);
    while (nav.sectionId() === 'a-s0') {
      book.next();
      book.settle(book.turn()!.id, true);
    }
    await settle();
    expect(TestBed.inject(Router).url).toBe(`/ler/a/${nav.sectionId()}`);
    expect(
      history()
        .urlChanges.slice(pushes)
        .every((c) => c.startsWith('replace:')),
    ).toBe(true);
  });

  it('Voltar do navegador leva ao trecho anterior da mesma obra, rolando até ele', async () => {
    await visit('/ler/a/a-s1');
    TestBed.inject(ReaderSession).jumpToSection('a-s5');
    await settle();
    expect(nav.scrollRequest()).toEqual({ kind: 'section', sectionId: 'a-s5', smooth: true });

    await goBack();
    expect(TestBed.inject(Router).url).toBe('/ler/a/a-s1');
    expect(nav.scrollRequest()).toEqual({ kind: 'section', sectionId: 'a-s1', smooth: true });
  });

  it('obra inexistente: o leitor diz que não encontrou, em vez de abrir outra', async () => {
    await visit('/ler/nao-existe');
    expect(nav.view()).toBe('reader');
    expect(nav.workStatus()).toBe('missing');
    expect(nav.currentWork()).toBeUndefined();
  });

  it('seção inexistente: avisa e abre onde o leitor parou', async () => {
    TestBed.inject(ReadingProgressStore).save(saved('a', 'a-s4', 'a-s4-b2'));
    await visit('/ler/a/zzz');
    expect(TestBed.inject(ToastStore).message()).toMatch(/Seção não encontrada/);
    expect(nav.sectionId()).toBe('a-s4');
    expect(TestBed.inject(Router).url).toBe('/ler/a/a-s4');
  });

  it('endereço desconhecido volta para a estante', async () => {
    await visit('/qualquer/coisa');
    expect(TestBed.inject(Router).url).toBe('/');
    expect(nav.view()).toBe('home');
  });
});

describe('ReaderRouting: trocar de tela', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideContent([docA, docB]), provideTestRouting()],
    });
  });

  it('mede a posição antes de sair do leitor, mas não a cada passo da URL', async () => {
    await visit('/ler/a');
    const probe = vi.fn();
    TestBed.inject(ReadingProgressStore).registerProbe(probe);
    TestBed.inject(NavigationStore).sectionId.set('a-s2'); // o leitor passou de seção
    await settle();
    expect(TestBed.inject(Router).url).toBe('/ler/a/a-s2');
    expect(probe).not.toHaveBeenCalled();

    await visit('/trilhas');
    expect(probe).toHaveBeenCalledTimes(1);
  });

  it('fecha a bolha ao trocar de tela e mantém a obra aberta para o botão Leitor', async () => {
    await visit('/ler/b');
    const hud = TestBed.inject(HudStore);
    hud.open('ergonomics', 'right');
    TestBed.inject(ReaderSession).setView('home');
    await settle();
    expect(hud.bubble()).toBeNull();
    expect(TestBed.inject(ReadingProgressStore).resumeWork()?.id).toBe('b');

    TestBed.inject(ReaderSession).setView('reader');
    await settle();
    expect(TestBed.inject(Router).url).toBe('/ler/b/b-s0');
  });

  it('sem obra aberta, o Leitor retoma a última obra lida', async () => {
    TestBed.inject(ReadingProgressStore).save(saved('b', 'b-s2', 'b-s2-b0'));
    await visit('/');
    expect(TestBed.inject(NavigationStore).workId()).toBe('b'); // caderno e busca no texto
    TestBed.inject(ReaderSession).setView('reader');
    await settle();
    expect(TestBed.inject(Router).url).toBe('/ler/b/b-s2');
  });
});
