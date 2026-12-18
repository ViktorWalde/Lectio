import { TestBed } from '@angular/core/testing';

import { ContentBlock } from '../../../core/models';
import { TextBlock } from './text-block';

describe('TextBlock', () => {
  async function render(block: ContentBlock, docs = true): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(TextBlock);
    fixture.componentRef.setInput('block', block);
    fixture.componentRef.setInput('docs', docs);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('subtítulo no nível pedido, com o código no meio do texto', async () => {
    const h3 = await render({
      id: 'h',
      type: 'heading',
      headingLevel: 3,
      segments: [{ text: 'Pointers to ' }, { text: 'void', code: true }],
    });
    expect(h3.querySelector('h3')?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Pointers to void',
    );
    expect(h3.querySelector('h3 code')?.textContent).toBe('void');

    const h4 = await render({
      id: 'h4',
      type: 'heading',
      headingLevel: 4,
      segments: [{ text: 'x' }],
    });
    expect(h4.querySelector('h4.level-4')).not.toBeNull();
  });

  it('lista simples ou numerada, um item por linha', async () => {
    const items = [[{ text: 'um' }], [{ text: 'dois' }]];
    const ul = await render({ id: 'l', type: 'list', listItems: items });
    expect([...ul.querySelectorAll('ul > li')].map((li) => li.textContent?.trim())).toEqual([
      'um',
      'dois',
    ]);
    const ol = await render({ id: 'o', type: 'list', listOrdered: true, listItems: items }, false);
    expect(ol.querySelectorAll('ol.book > li').length).toBe(2);
  });

  it('subtítulo de parte recolhível vira botão, sem links dentro, e avisa o toque', async () => {
    const fixture = TestBed.createComponent(TextBlock);
    fixture.componentRef.setInput('block', {
      id: 'h',
      type: 'heading',
      headingLevel: 3,
      segments: [{ text: 'References', link: { url: 'x' } }],
    });
    fixture.componentRef.setInput('fold', 'closed');
    let toggles = 0;
    fixture.componentInstance.foldToggle.subscribe(() => toggles++);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('h3 > button');
    expect(button?.getAttribute('aria-expanded')).toBe('false');
    expect(button?.querySelector('a')).toBeNull();
    (button as HTMLButtonElement).click();
    expect(toggles).toBe(1);
  });
});
