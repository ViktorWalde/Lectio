import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { TextSegment } from '../../../core/models';
import { InlineText } from './inline-text';

describe('InlineText', () => {
  async function render(segments: TextSegment[], allowMark = true): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(InlineText);
    fixture.componentRef.setInput('segments', segments);
    fixture.componentRef.setInput('allowMark', allowMark);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  /** Texto como o leitor vê: espaços em sequência valem um (white-space: normal). */
  const visible = (el: HTMLElement) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();

  it('keeps punctuation glued to marked, glossary and code segments', async () => {
    const el = await render([
      { text: 'garantir o ' },
      { text: 'pior caso (WCET)', mark: true },
      { text: '. Use ' },
      { text: 'DMA', glossaryTerm: 'DMA' },
      { text: ', não ' },
      { text: 'memcpy', code: true },
      { text: '.' },
    ]);
    expect(visible(el)).toBe('garantir o pior caso (WCET). Use DMA, não memcpy.');
  });

  it('renders marks as plain text where marks are not allowed (callouts)', async () => {
    const el = await render([{ text: 'ver ' }, { text: 'isto', mark: true }, { text: '!' }], false);
    expect(el.querySelector('mark')).toBeNull();
    expect(visible(el)).toBe('ver isto!');
  });

  it('link do acervo abre no leitor (com o endereço do trecho); o de fora, em outra aba', async () => {
    const el = await render([
      { text: 'Veja ' },
      { text: 'ponteiros', link: { workId: 'w', sectionId: 's', blockId: 's.Null.0' } },
      { text: ' e ' },
      { text: 'strlen', code: true, link: { url: 'https://site/strlen' } },
      { text: '.' },
    ]);
    expect(visible(el)).toBe('Veja ponteiros e strlen.');
    const [inner, outer] = [...el.querySelectorAll('a')];
    expect(inner.getAttribute('href')).toBe('/ler/w/s#s.Null.0');
    expect(inner.target).toBe('');
    expect(outer.getAttribute('href')).toBe('https://site/strlen');
    expect(outer.target).toBe('_blank');
    expect(outer.rel).toBe('noopener');
    expect(outer.classList).toContain('inline-code');
  });
});
