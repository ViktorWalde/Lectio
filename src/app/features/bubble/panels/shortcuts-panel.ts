import { ChangeDetectionStrategy, Component } from '@angular/core';

import { SHORTCUTS } from '../../../core/shortcuts/shortcuts';

/** Referência dos atalhos de teclado: a mesma tabela que o teclado obedece. */
@Component({
  selector: 'lectio-shortcuts-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shortcuts-grid">
      @for (item of shortcuts; track item.command) {
        <div class="shortcut-row">
          <span class="shortcut-keys">
            @for (key of item.labels; track key) {
              <kbd>{{ key }}</kbd>
            }
          </span>
          <span>{{ item.description }}</span>
        </div>
      }
    </div>
    <p class="shortcuts-note">Teclas únicas não valem enquanto você digita num campo de texto.</p>
  `,
  styleUrl: './shortcuts-panel.css',
})
export class ShortcutsPanel {
  protected readonly shortcuts = SHORTCUTS;
}
