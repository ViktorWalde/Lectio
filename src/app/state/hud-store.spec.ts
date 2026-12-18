import { TestBed } from '@angular/core/testing';

import { HudStore } from './hud-store';

/** Clique num botão: o currentTarget do evento é quem recebe o foco de volta. */
const clickOn = (target: object) => ({ currentTarget: target }) as unknown as Event;

describe('HudStore', () => {
  let hud: HudStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    hud = TestBed.inject(HudStore);
  });

  it('ao fechar a bolha, devolve o foco ao botão que a abriu', () => {
    const button = { focus: vi.fn() };
    hud.toggle('notebook', 'right', clickOn(button));
    expect(hud.bubble()).toBe('notebook');

    hud.close();
    expect(hud.bubble()).toBeNull();
    expect(button.focus).toHaveBeenCalledTimes(1);
  });

  it('aberta pelo teclado (sem botão), fechar não move o foco', () => {
    const button = { focus: vi.fn() };
    hud.toggle('notebook', 'right', clickOn(button));
    hud.close();
    hud.toggle('search', 'center');
    hud.close();
    expect(button.focus).toHaveBeenCalledTimes(1);
  });

  it('ignora alvos que não recebem foco', () => {
    hud.toggle('toc', 'left', clickOn({}));
    expect(() => hud.close()).not.toThrow();
  });

  it('o Modo Foco fecha a bolha aberta; exitFocusMode sai dele', () => {
    hud.open('ergonomics', 'right');
    hud.toggleFocusMode();
    expect(hud.focusMode()).toBe(true);
    expect(hud.bubble()).toBeNull();
    hud.exitFocusMode();
    expect(hud.focusMode()).toBe(false);
  });
});
