import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';

import { ContentBlock } from '../../../core/models';
import { CodeListing } from '../../../shared/code/code-listing';
import { CodeToolbar } from '../../../shared/code/code-toolbar';
import { CodeViewStore } from '../../../state/code-view-store';

/** Bloco de código expandido em largura total (aberto a partir do Livro Aberto). */
@Component({
  selector: 'lectio-code-panel',
  imports: [CodeToolbar, CodeListing],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (code.expanded(); as block) {
      <div class="expanded-code-panel">
        <lectio-code-toolbar [title]="block.codeTitle || block.language || ''">
          <button type="button" class="action-pill action-pill-sm" (click)="code.toggleWrap()">
            Quebra: {{ code.wrap() ? 'ON' : 'OFF' }}
          </button>
          <button
            type="button"
            class="action-pill action-pill-sm action-pill-primary"
            (click)="copy(block)"
          >
            {{ code.copiedBlockId() === block.id ? 'Copiado ✓' : 'Copiar' }}
          </button>
        </lectio-code-toolbar>
        <lectio-code-listing
          [code]="block.codeContent"
          [language]="block.language"
          [wrap]="code.wrap()"
        />
      </div>
    }
  `,
})
export class CodePanel {
  protected readonly code = inject(CodeViewStore);
  private readonly listing = viewChild(CodeListing);

  protected copy(block: ContentBlock): void {
    void this.code.copy(block, () => this.listing()?.selectAll());
  }
}
