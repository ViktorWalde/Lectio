import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import {
  BACKUP_MAX_BYTES,
  BackupSections,
  backupFileName,
  parseBackup,
  summarizeBackup,
} from '../../core/backup/backup';
import { FileDownload } from '../../platform/file-download';
import { DataBackup } from '../../state/data-backup';
import { ToastStore } from '../../state/toast-store';
import { BackupProblem, backupItems, describeBackup, problemText } from './backup-text';

type View =
  | { readonly kind: 'idle' }
  | { readonly kind: 'preview'; readonly sections: BackupSections; readonly text: string }
  | { readonly kind: 'error'; readonly text: string };

/**
 * Backup no rodapé da estante: exportar um arquivo com os dados deste navegador e importar um
 * (o leitor confere o resumo antes; importar junta, sem apagar nada daqui).
 */
@Component({
  selector: 'lectio-data-backup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './data-backup.html',
  styleUrl: './data-backup.css',
})
export class DataBackupPanel {
  private readonly backup = inject(DataBackup);
  private readonly download = inject(FileDownload);
  private readonly toast = inject(ToastStore);
  private readonly importButton = viewChild.required<ElementRef<HTMLButtonElement>>('importBtn');

  private readonly viewState = signal<View>({ kind: 'idle' });
  protected readonly view = this.viewState.asReadonly();

  protected export(): void {
    const now = Date.now();
    const name = backupFileName(now);
    this.download.save(name, JSON.stringify(this.backup.export(now), null, 2));
    this.toast.show(`Backup salvo: ${name}`);
  }

  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // escolher o mesmo arquivo de novo dispara outra leitura
    if (!file) return;
    if (file.size > BACKUP_MAX_BYTES) return this.fail('too-large');
    const parsed = parseBackup(await file.text());
    if (!parsed.ok) return this.fail(parsed.error);
    const items = backupItems(summarizeBackup(parsed.data));
    if (items.length === 0) return this.fail('empty');
    const text = describeBackup(items, parsed.exportedAt);
    this.viewState.set({ kind: 'preview', sections: parsed.data, text });
  }

  protected confirm(sections: BackupSections): void {
    this.backup.import(sections);
    this.close();
    this.toast.show('Backup importado');
  }

  protected close(): void {
    this.viewState.set({ kind: 'idle' });
    this.importButton().nativeElement.focus();
  }

  private fail(problem: BackupProblem): void {
    this.viewState.set({ kind: 'error', text: problemText(problem) });
  }
}
