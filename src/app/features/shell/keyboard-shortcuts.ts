import { Injectable, inject } from '@angular/core';

import { BookStore } from '../../state/book-store';
import { GlossaryStore } from '../../state/glossary-store';
import { HudStore } from '../../state/hud-store';
import { NavigationStore } from '../../state/navigation-store';
import { PreferencesStore } from '../../state/preferences-store';
import { ReaderSession } from '../../state/reader-session';

const DOCS_SCROLL_STEP_PX = 140;

/**
 * Tradutor teclado → ação. A ajuda exibida ao usuário fica em core/data/shortcuts.ts.
 * Teclas únicas nunca sequestram combinações do navegador (Ctrl+F, Ctrl+T…) nem campos de texto.
 */
@Injectable({ providedIn: 'root' })
export class KeyboardShortcuts {
  private readonly hud = inject(HudStore);
  private readonly glossary = inject(GlossaryStore);
  private readonly nav = inject(NavigationStore);
  private readonly prefs = inject(PreferencesStore);
  private readonly book = inject(BookStore);
  private readonly session = inject(ReaderSession);

  handle(e: KeyboardEvent): void {
    const key = e.key.toLowerCase();
    if (this.handleCommand(e, key)) return;
    if (isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (this.handleGlobalKey(e, key)) return;
    if (this.nav.inReader()) this.handleReaderKey(e, key);
  }

  /** Funcionam até dentro de campos de texto: Ctrl/⌘+K e Esc. */
  private handleCommand(e: KeyboardEvent, key: string): boolean {
    if ((e.ctrlKey || e.metaKey) && key === 'k') {
      e.preventDefault();
      this.hud.toggle('search', 'center');
      return true;
    }
    if (e.key === 'Escape') {
      this.dismiss();
      return true;
    }
    return false;
  }

  /** Esc fecha a camada mais próxima: glossário → bolha → Modo Foco. */
  private dismiss(): void {
    if (this.glossary.active()) this.glossary.close();
    else if (this.hud.bubble()) this.hud.close();
    else if (this.hud.focusMode()) this.hud.focusMode.set(false);
  }

  private handleGlobalKey(e: KeyboardEvent, key: string): boolean {
    if (e.key === '/') {
      e.preventDefault();
      this.hud.toggle('search', 'center');
    } else if (e.key === '?') {
      e.preventDefault();
      this.hud.toggle('shortcuts', 'right');
    } else if (key === 'e') {
      this.hud.toggle('ergonomics', 'right');
    } else if (key === 'g') {
      this.hud.toggle('notebook', 'right');
    } else {
      return false;
    }
    return true;
  }

  private handleReaderKey(e: KeyboardEvent, key: string): void {
    if (key === 't') this.hud.toggle('toc', 'left');
    else if (key === 'f') this.hud.toggleFocusMode();
    else if (key === 'm') this.session.toggleReadingMode();
    else if (this.prefs.readingMode() === 'book_spread') this.handleBookKey(e, key);
    else this.handleDocsKey(key);
  }

  private handleBookKey(e: KeyboardEvent, key: string): void {
    if (e.key === 'ArrowRight' || key === 'l') this.book.next();
    if (e.key === 'ArrowLeft' || key === 'h') this.book.prev();
  }

  private handleDocsKey(key: string): void {
    if (key === 'j') window.scrollBy({ top: DOCS_SCROLL_STEP_PX, behavior: 'smooth' });
    if (key === 'k') window.scrollBy({ top: -DOCS_SCROLL_STEP_PX, behavior: 'smooth' });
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
