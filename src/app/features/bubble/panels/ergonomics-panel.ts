import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { PreferencesStore } from '../../../state/preferences-store';
import { ComfortToggles } from './comfort-toggles';
import { PalettePicker } from './palette-picker';
import { TypographyControls } from './typography-controls';

/** Centro de ergonomia: paleta, tipografia e conforto, com o índice tipográfico atual. */
@Component({
  selector: 'lectio-ergonomics-panel',
  imports: [PalettePicker, TypographyControls, ComfortToggles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ergo-bento">
      <div class="ergo-section-head">
        <span>Paletas Âmbar (Transição Pupilar 450ms)</span>
        <span class="ergo-score-pill tabular">
          Índice Tipográfico: {{ prefs.typographyScore() }}%
        </span>
      </div>
      <lectio-palette-picker />
      <lectio-typography-controls />
      <lectio-comfort-toggles />
    </div>
  `,
  styleUrl: './ergonomics-panel.css',
})
export class ErgonomicsPanel {
  protected readonly prefs = inject(PreferencesStore);
}
