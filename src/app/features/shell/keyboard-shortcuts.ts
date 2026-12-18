import { Injectable, inject } from '@angular/core';

import { shortcutFor } from '../../core/shortcuts/shortcut-match';
import { CommandId } from '../../core/shortcuts/shortcuts';
import { BookStore } from '../../state/book-store';
import { GlossaryStore } from '../../state/glossary-store';
import { HudStore } from '../../state/hud-store';
import { NavigationStore } from '../../state/navigation-store';
import { PreferencesStore } from '../../state/preferences-store';
import { QuickAccessStore } from '../../state/quick-access-store';
import { ReaderSession } from '../../state/reader-session';

const DOCS_SCROLL_STEP_PX = 140;

/**
 * Tradutor teclado → ação. Qual tecla dispara qual comando, e onde, está na tabela de
 * core/shortcuts/shortcuts.ts (a mesma que o painel "?" exibe); aqui fica só o que cada
 * comando faz. O `Record` obriga a ter uma ação para cada comando da tabela; a ação recebe a
 * tecla, para comandos de várias teclas (1 a 9).
 */
@Injectable({ providedIn: 'root' })
export class KeyboardShortcuts {
  private readonly hud = inject(HudStore);
  private readonly glossary = inject(GlossaryStore);
  private readonly nav = inject(NavigationStore);
  private readonly prefs = inject(PreferencesStore);
  private readonly book = inject(BookStore);
  private readonly session = inject(ReaderSession);
  private readonly quick = inject(QuickAccessStore);

  private readonly actions: Record<CommandId, (key: string) => void> = {
    search: () => this.hud.toggle('search', 'center'),
    dismiss: () => this.dismiss(),
    shortcuts: () => this.hud.toggle('shortcuts', 'right'),
    ergonomics: () => this.hud.toggle('ergonomics', 'right'),
    notebook: () => this.hud.toggle('notebook', 'right'),
    openPinned: (key) => this.openPinned(Number(key)),
    toc: () => this.hud.toggle('toc', 'left'),
    focusMode: () => this.hud.toggleFocusMode(),
    readingMode: () => this.session.toggleReadingMode(),
    nextPage: () => this.book.next(),
    prevPage: () => this.book.prev(),
    scrollDown: () => window.scrollBy({ top: DOCS_SCROLL_STEP_PX, behavior: 'smooth' }),
    scrollUp: () => window.scrollBy({ top: -DOCS_SCROLL_STEP_PX, behavior: 'smooth' }),
  };

  handle(e: KeyboardEvent): void {
    const shortcut = shortcutFor(e, {
      typing: isTypingTarget(e.target),
      inReader: this.nav.inReader(),
      bookMode: this.prefs.readingMode() === 'book_spread',
    });
    if (!shortcut) return;
    if (shortcut.preventDefault) e.preventDefault();
    this.actions[shortcut.command](e.key);
  }

  private openPinned(n: number): void {
    const pin = this.quick.pinAt(n);
    if (!pin) return;
    this.hud.close();
    this.session.openPlace(pin);
  }

  /** Esc fecha a camada mais próxima: glossário → bolha → Modo Foco. */
  private dismiss(): void {
    if (this.glossary.active()) this.glossary.close();
    else if (this.hud.bubble()) this.hud.close();
    else if (this.hud.focusMode()) this.hud.exitFocusMode();
  }
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable
  );
}
