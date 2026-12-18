import { TestBed } from '@angular/core/testing';

import { WorkMeta } from '../../core/models';
import { buildWork } from '../../testing/content-fixtures';
import { WorkCredits } from './work-credits';

describe('WorkCredits', () => {
  async function render(work: WorkMeta, withVersion = true): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(WorkCredits);
    fixture.componentRef.setInput('work', work);
    fixture.componentRef.setInput('withVersion', withVersion);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const licensed: WorkMeta = {
    ...buildWork(),
    author: 'Colaboradores do cppreference.com',
    licenseCode: 'CC-BY-SA-3.0',
    versionLabel: 'arquivo de 2025-02-09',
    sourceUrl: 'https://en.cppreference.com/w/c/language',
  };

  it('autor, licença com link, versão e link para a fonte', async () => {
    const el = await render(licensed);
    const links = [...el.querySelectorAll('a')].map((a) => [a.textContent?.trim(), a.href]);
    expect(links).toEqual([
      ['Licença CC BY-SA 3.0', 'https://creativecommons.org/licenses/by-sa/3.0/'],
      ['Ver na fonte ↗', 'https://en.cppreference.com/w/c/language'],
    ]);
    expect(el.textContent).toContain('Por Colaboradores do cppreference.com');
    expect(el.textContent).toContain('arquivo de 2025-02-09');
    expect((await render(licensed, false)).textContent).not.toContain('arquivo de');
  });

  it('obra de demonstração, sem licença: nada', async () => {
    const el = await render({ ...licensed, licenseCode: null });
    expect(el.querySelector('.work-credits')).toBeNull();
  });
});
