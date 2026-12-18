import { DOCUMENT, Injectable, inject } from '@angular/core';

/** O navegador ainda lê o arquivo depois do clique: libera a URL temporária só depois. */
const REVOKE_AFTER_MS = 1_000;

/** Oferece um texto gerado pelo app como arquivo para baixar. */
@Injectable({ providedIn: 'root' })
export class FileDownload {
  private readonly document = inject(DOCUMENT);

  save(fileName: string, text: string, type = 'application/json'): void {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = this.document.createElement('a');
    link.href = url;
    link.download = fileName;
    this.document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS);
  }
}
