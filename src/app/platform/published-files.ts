import { DOCUMENT, Injectable, inject } from '@angular/core';

/** Arquivos publicados junto do app (public/), como o acervo gerado pelo pipeline. */
@Injectable({ providedIn: 'root' })
export class PublishedFiles {
  private readonly document = inject(DOCUMENT);

  /**
   * O caminho é relativo ao <base href>: no GitHub Pages o app mora em /Lectiolume/, e um
   * caminho começado por "/" sairia da pasta dele.
   */
  async json(path: string): Promise<unknown> {
    const response = await fetch(new URL(path, this.document.baseURI));
    if (!response.ok) throw new Error(`HTTP ${response.status} em ${path}`);
    return response.json();
  }
}
