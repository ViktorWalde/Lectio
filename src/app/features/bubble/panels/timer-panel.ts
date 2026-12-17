import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { BreakTimerStore } from '../../../state/break-timer-store';

/** Controles do timer 20-20-20. */
@Component({
  selector: 'lectio-timer-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="timer-panel">
      <div class="timer-display tabular">{{ timer.display() }}</div>
      <p class="muted-label">
        A cada 20 minutos, olhe para um ponto a 6 metros de distância por 20 segundos para relaxar o
        músculo ciliar.
      </p>
      <div class="timer-actions">
        <button type="button" class="action-pill action-pill-primary" (click)="timer.toggle()">
          {{ timer.running() ? 'Pausar Timer' : 'Iniciar 20-20-20' }}
        </button>
        <button type="button" class="action-pill" (click)="timer.reset()">Reiniciar</button>
        <button type="button" class="action-pill" (click)="timer.startPause()">
          Pausa de 20s Agora
        </button>
      </div>
    </div>
  `,
  styleUrl: './timer-panel.css',
})
export class TimerPanel {
  protected readonly timer = inject(BreakTimerStore);
}
