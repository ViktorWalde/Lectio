import { Injectable, inject } from '@angular/core';
import { NavigationBehaviorOptions, Router } from '@angular/router';

import { AppView, ReadingMode, TrackStep } from '../core/models';
import { TRACKS_SEGMENT, readerCommands } from '../core/navigation/reader-url';
import { QuickTarget } from '../core/quick-access/quick-access';
import { NavigationStore } from './navigation-store';
import { PreferencesStore } from './preferences-store';
import { ReaderPlacement } from './reader-placement';
import { ReadingProgressStore } from './reading-progress-store';
import { TracksStore } from './tracks-store';

/** Clicar de novo no trecho em que a URL já está ainda leva até ele (rola ao início da seção). */
const JUMP: NavigationBehaviorOptions = { onSameUrlNavigation: 'reload' };

/**
 * Orquestrador das ações de leitura: trocar de tela, abrir obra, saltar para trechos e alternar
 * o modo. Toda navegação passa pela URL — o botão Voltar e os links refazem o mesmo caminho;
 * ReaderRouting reage à rota e ReaderPlacement posiciona o leitor quando o texto chega.
 */
@Injectable({ providedIn: 'root' })
export class ReaderSession {
  private readonly router = inject(Router);
  private readonly nav = inject(NavigationStore);
  private readonly prefs = inject(PreferencesStore);
  private readonly progress = inject(ReadingProgressStore);
  private readonly placement = inject(ReaderPlacement);
  private readonly tracks = inject(TracksStore);

  setView(view: AppView): void {
    if (view === this.nav.view()) return;
    const resume = this.progress.resumeWork();
    if (view === 'home') void this.router.navigate(['/']);
    else if (view === 'tracks') void this.router.navigate(['/', TRACKS_SEGMENT]);
    else if (resume) this.openWork(resume.id);
  }

  openWork(workId: string): void {
    void this.router.navigate(readerCommands(workId));
  }

  jumpToSection(sectionId: string): void {
    const workId = this.nav.workId();
    if (workId) void this.router.navigate(readerCommands(workId, sectionId), JUMP);
  }

  jumpToBlock(sectionId: string, blockId: string): void {
    const workId = this.nav.workId();
    if (workId) this.openBlock(workId, sectionId, blockId);
  }

  /** Um trecho de qualquer obra (caderno de todas as obras). */
  openBlock(workId: string, sectionId: string, blockId: string): void {
    void this.router.navigate(readerCommands(workId, sectionId), { ...JUMP, fragment: blockId });
  }

  /** Um lugar do acesso rápido: a seção, ou a obra onde o leitor parou. */
  openPlace(target: QuickTarget): void {
    if (target.sectionId) {
      void this.router.navigate(readerCommands(target.workId, target.sectionId), JUMP);
    } else {
      this.openWork(target.workId);
    }
  }

  /** Abre a etapa. Na mesma obra, vira a página (ou rola) até ela; vindo de fora, abre direto. */
  openTrackStep(trackId: string, step: TrackStep): void {
    this.tracks.activate(trackId);
    void this.router.navigate(readerCommands(step.workId, step.sectionId), JUMP);
  }

  setReadingMode(mode: ReadingMode): void {
    if (this.prefs.readingMode() === mode) return;
    this.progress.checkpoint();
    this.prefs.set('readingMode', mode);
    this.placement.restore();
  }

  toggleReadingMode(): void {
    this.setReadingMode(
      this.prefs.readingMode() === 'documentation' ? 'book_spread' : 'documentation',
    );
  }

  restartWork(): void {
    this.placement.restart();
  }
}
