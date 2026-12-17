import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { FontFamilyId, VisualPreferences } from '../../../core/models';
import { BALANCED_TYPOGRAPHY, PREF_LIMITS } from '../../../core/preferences/preferences';
import { inputNumber } from '../../../shared/dom/input-events';
import { PreferencesStore } from '../../../state/preferences-store';
import { ToastStore } from '../../../state/toast-store';

type RangePref = keyof typeof PREF_LIMITS & keyof VisualPreferences;

const FAMILIES: ReadonlyArray<{ id: FontFamilyId; label: string }> = [
  { id: 'serif_ergonomic', label: 'Newsreader' },
  { id: 'sans_clean', label: 'Jakarta Sans' },
  { id: 'mono_tech', label: 'JetBrains' },
];

/** Família, tamanho, entrelinha e largura de coluna, com equilíbrio automático. */
@Component({
  selector: 'lectio-typography-controls',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './typography-controls.html',
  styleUrl: './typography-controls.css',
})
export class TypographyControls {
  protected readonly prefs = inject(PreferencesStore);
  private readonly toast = inject(ToastStore);
  protected readonly families = FAMILIES;
  protected readonly limits = PREF_LIMITS;

  protected setRange(key: RangePref, event: Event): void {
    this.prefs.set(key, inputNumber(event));
  }

  protected balance(): void {
    this.prefs.balanceTypography();
    const { fontSizePx, lineHeight, measureCh } = BALANCED_TYPOGRAPHY;
    this.toast.show(
      `Tipografia equilibrada (${fontSizePx}px · ${lineHeight.toFixed(2)} · ${measureCh}ch)`,
    );
  }
}
