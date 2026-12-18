import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ContentCard, QuizQuestion } from '../../../core/models';
import { CardsBlock } from './cards-block';
import { QuizBlock } from './quiz-block';

const quiz: QuizQuestion = {
  prompt: [{ text: 'Quanto vale ' }, { text: '7 / 2', code: true }, { text: '?' }],
  code: 'int r = 7 / 2;',
  codeLanguage: 'c',
  options: [[{ text: '3' }], [{ text: '3.5' }]],
  answer: 0,
  explanation: [{ text: 'Divisão inteira.' }],
  review: { label: 'Rever o assunto', link: { workId: 'w', sectionId: 'aritmetica' } },
};

describe('blocos do guia', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  async function renderQuiz(docs = true) {
    const fixture = TestBed.createComponent(QuizBlock);
    fixture.componentRef.setInput('quiz', quiz);
    fixture.componentRef.setInput('docs', docs);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const options = () => [...el.querySelectorAll<HTMLButtonElement>('.quiz-option')];
    return { fixture, el, options };
  }

  it('exercício: a resposta só aparece depois da escolha, com a certa marcada', async () => {
    const { fixture, el, options } = await renderQuiz();
    expect(el.querySelector('.quiz-feedback')?.textContent?.trim()).toBe('');
    expect(el.querySelector('.quiz-code')?.textContent).toContain('int r = 7 / 2;');

    options()[1].click();
    await fixture.whenStable();
    expect(options()[1].classList).toContain('wrong');
    expect(options()[0].classList).toContain('right');
    expect(el.querySelector('.quiz-feedback')?.textContent).toContain('Não é essa.');
    expect(el.querySelector('.quiz-review')?.getAttribute('href')).toBe('/ler/w/aritmetica');

    options()[0].click(); // depois de responder, outra escolha não muda nada
    await fixture.whenStable();
    expect(options()[1].getAttribute('aria-pressed')).toBe('true');

    el.querySelector<HTMLButtonElement>('.quiz-retry')?.click();
    await fixture.whenStable();
    expect(el.querySelector('.right, .wrong')).toBeNull();
  });

  it('no modo Livro a explicação já ocupa o espaço, escondida', async () => {
    const { el } = await renderQuiz(false);
    expect(el.querySelector('.quiz-feedback .concealed')).not.toBeNull();
  });

  it('cartões: um link por página, com a linha do guia', async () => {
    const cards: ContentCard[] = [
      { title: 'Scope', text: [{ text: 'Onde vale.' }], link: { workId: 'w', sectionId: 'scope' } },
      {
        title: 'Main',
        text: [{ text: 'Começo.' }],
        link: { workId: 'w', sectionId: 'm', blockId: 'm.x.0' },
      },
    ];
    const fixture = TestBed.createComponent(CardsBlock);
    fixture.componentRef.setInput('cards', cards);
    await fixture.whenStable();
    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a.card')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/ler/w/scope', '/ler/w/m#m.x.0']);
    expect(links[0].textContent?.replace(/\s+/g, ' ').trim()).toBe('1 Scope Onde vale.');
  });
});
