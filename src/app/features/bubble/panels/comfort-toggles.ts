import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { BooleanPreference, PreferencesStore } from '../../../state/preferences-store';

const TOGGLES: ReadonlyArray<{ key: BooleanPreference; label: string }> = [
  { key: 'atmosphereEnabled', label: 'Atmosfera & Profundidade' },
  { key: 'focusRulerEnabled', label: 'Régua de Foco' },
  { key: 'reducedMotion', label: 'Movimento Reduzido' },
  { key: 'gridInspectorEnabled', label: 'Inspetor Grade 8px' },
];

/** Chaves de conforto visual (atmosfera, régua, movimento, inspetor de grade). */
@Component({
  selector: 'lectio-comfort-toggles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="bento-toggles-grid">
      @for (toggle of toggles; track toggle.key) {
        <button
          type="button"
          class="bento-toggle"
          role="switch"
          [attr.aria-checked]="prefs.prefs()[toggle.key]"
          [class.on]="prefs.prefs()[toggle.key]"
          (click)="prefs.toggle(toggle.key)"
        >
          <span>{{ toggle.label }}</span>
          <span class="switch-track"><span class="switch-thumb"></span></span>
        </button>
      }
    </div>
  `,
  styleUrl: './comfort-toggles.css',
})
export class ComfortToggles {
  protected readonly prefs = inject(PreferencesStore);
  protected readonly toggles = TOGGLES;
}
