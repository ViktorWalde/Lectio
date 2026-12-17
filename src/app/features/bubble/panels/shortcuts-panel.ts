import { ChangeDetectionStrategy, Component } from '@angular/core';

import { SHORTCUT_HELP } from '../../../core/data/shortcuts';

/** Referência dos atalhos de teclado. */
@Component({
  selector: 'lectio-shortcuts-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shortcuts-grid">
      @for (item of shortcuts; track item.keys) {
        <div class="shortcut-row">
          <kbd>{{ item.keys }}</kbd><span>{{ item.description }}</span>
        </div>
      }
    </div>
  `,
  styleUrl: './shortcuts-panel.css',
})
export class ShortcutsPanel {
  protected readonly shortcuts = SHORTCUT_HELP;
}
