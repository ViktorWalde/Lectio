import { Injectable, inject } from '@angular/core';

import { BackupData, BackupFile, BackupSections, createBackup } from '../core/backup/backup';
import { mergeBackup } from '../core/backup/backup-merge';
import { AnnotationsStore } from './annotations-store';
import { PreferencesStore } from './preferences-store';
import { QuickAccessStore } from './quick-access-store';
import { ReadingProgressStore } from './reading-progress-store';
import { TracksStore } from './tracks-store';

/**
 * Backup dos dados do leitor: junta o estado dos stores num arquivo e, ao importar, junta o
 * arquivo aos dados daqui (regras em core/backup/backup-merge). Cada store grava o que recebeu.
 */
@Injectable({ providedIn: 'root' })
export class DataBackup {
  private readonly prefs = inject(PreferencesStore);
  private readonly progress = inject(ReadingProgressStore);
  private readonly annotations = inject(AnnotationsStore);
  private readonly tracks = inject(TracksStore);
  private readonly quick = inject(QuickAccessStore);

  /** O arquivo, com a posição de leitura medida agora (se o leitor estiver aberto). */
  export(now: number): BackupFile {
    return createBackup(this.snapshot(), now);
  }

  /** Nada daqui é apagado: veja `mergeBackup`. */
  import(sections: BackupSections): void {
    const merged = mergeBackup(this.snapshot(), sections);
    this.prefs.replaceAll(merged.preferences);
    this.progress.replaceAll(merged.progress);
    this.annotations.replaceAll(merged.annotations);
    this.tracks.replaceCompleted(merged.completedSteps);
    this.quick.replaceAll(merged.pins, merged.recents);
  }

  private snapshot(): BackupData {
    this.progress.checkpoint();
    return {
      preferences: this.prefs.prefs(),
      progress: this.progress.records(),
      annotations: this.annotations.all(),
      completedSteps: this.tracks.completed(),
      ...this.quick.snapshot(),
    };
  }
}
