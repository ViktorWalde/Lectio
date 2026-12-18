import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { BreakTimerStore } from '../../../state/break-timer-store';
import { HudStore } from '../../../state/hud-store';

/** Pausa ocular guiada: contagem de 20s com círculo de respiração. */
@Component({
  selector: 'lectio-pause-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pause-panel">
      <div class="breath-circle">
        <span class="tabular">{{ timer.pauseSecondsLeft() }}s</span>
      </div>
      <p>Afaste o olhar da tela, pisque devagar e respire profundamente.</p>
      <button type="button" class="action-pill" (click)="hud.close()">Encerrar pausa</button>
    </div>
  `,
  styleUrl: './pause-panel.css',
})
export class PausePanel {
  protected readonly timer = inject(BreakTimerStore);
  protected readonly hud = inject(HudStore);
}
