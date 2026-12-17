import { Injectable, inject } from '@angular/core';

import { AppView, ReadingMode, TrackStep } from '../core/models';
import { BookStore } from './book-store';
import { HudStore } from './hud-store';
import { NavigationStore } from './navigation-store';
import { PreferencesStore } from './preferences-store';
import { ReadingProgressStore } from './reading-progress-store';
import { ToastStore } from './toast-store';
import { TracksStore } from './tracks-store';

/**
 * Orquestrador dos fluxos de leitura: trocar de tela, abrir obra, alternar modo e saltar
 * para trechos. Cada fluxo segue o mesmo roteiro — medir a posição atual (checkpoint),
 * mudar a navegação e restaurar/posicionar a leitura no modo ativo (rolagem ou abertura).
 */
@Injectable({ providedIn: 'root' })
export class ReaderSession {
  private readonly nav = inject(NavigationStore);
  private readonly prefs = inject(PreferencesStore);
  private readonly progress = inject(ReadingProgressStore);
  private readonly book = inject(BookStore);
  private readonly hud = inject(HudStore);
  private readonly tracks = inject(TracksStore);
  private readonly toast = inject(ToastStore);

  setView(view: AppView): void {
    this.progress.checkpoint();
    this.nav.view.set(view);
    this.hud.close();
    if (view === 'reader') this.restorePosition();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }

  openWork(workId: string): void {
    this.progress.checkpoint();
    this.nav.workId.set(workId);
    const saved = this.progress.get(workId);
    this.nav.sectionId.set(saved?.lastSectionId || this.nav.currentWork().sections[0].id);
    this.nav.view.set('reader');
    this.restorePosition();
  }

  setReadingMode(mode: ReadingMode): void {
    if (this.prefs.readingMode() === mode) return;
    this.progress.checkpoint();
    this.prefs.set('readingMode', mode);
    this.restorePosition();
  }

  toggleReadingMode(): void {
    this.setReadingMode(
      this.prefs.readingMode() === 'documentation' ? 'book_spread' : 'documentation',
    );
  }

  jumpToSection(sectionId: string): void {
    const section = this.nav.currentWork().sections.find((s) => s.id === sectionId);
    if (!section) return;
    this.nav.sectionId.set(sectionId);
    if (this.isBookMode()) this.book.goTo(this.book.spreadOfBlock(section.blocks[0].id));
    else this.nav.scrollRequest.set({ kind: 'section', sectionId });
  }

  jumpToBlock(sectionId: string, blockId: string): void {
    this.nav.sectionId.set(sectionId);
    this.nav.view.set('reader');
    if (this.isBookMode()) this.book.goTo(this.book.spreadOfBlock(blockId));
    else this.nav.scrollRequest.set({ kind: 'block', blockId });
  }

  openTrackStep(trackId: string, step: TrackStep): void {
    this.progress.checkpoint();
    this.tracks.activeTrackId.set(trackId);
    this.nav.workId.set(step.workId);
    this.nav.view.set('reader');
    this.jumpToSection(step.sectionId);
  }

  restartWork(): void {
    this.progress.restart(this.nav.currentWork());
    this.book.show(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.toast.show('Leitura reiniciada para o início da obra');
  }

  private restorePosition(): void {
    if (this.isBookMode()) {
      this.book.show(this.progress.get(this.nav.workId())?.spreadIndex ?? 0);
      return;
    }
    this.nav.scrollRequest.set({ kind: 'restore' });
  }

  private isBookMode(): boolean {
    return this.prefs.readingMode() === 'book_spread';
  }
}
