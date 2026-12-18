import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { PALETTES } from '../../../core/data/palettes';
import { PreferencesStore } from '../../../state/preferences-store';

/** Grade de paletas com prévia de fundo, superfície, acento e tipografia. */
@Component({
  selector: 'lectio-palette-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './palette-picker.html',
  styleUrl: './palette-picker.css',
})
export class PalettePicker {
  protected readonly prefs = inject(PreferencesStore);
  protected readonly palettes = PALETTES;
}
