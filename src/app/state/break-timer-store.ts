import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';

import { EYE_PAUSE_SECONDS, formatClock } from '../core/ergonomics/clock';
import { HudStore } from './hud-store';
import { PreferencesStore } from './preferences-store';
import { ToastStore } from './toast-store';

const TICK_MS = 1000;

/**
 * Regra 20-20-20: contagem regressiva de leitura e, ao zerar, pausa ocular guiada
 * na bolha central. Orquestra preferências (duração), HUD (bolha) e toast (fim da pausa).
 */
@Injectable({ providedIn: 'root' })
export class BreakTimerStore {
  private readonly prefs = inject(PreferencesStore);
  private readonly hud = inject(HudStore);
  private readonly toast = inject(ToastStore);

  private readonly runningState = signal(false);
  readonly running = this.runningState.asReadonly();
  private readonly secondsLeftState = signal(this.fullCycle());
  readonly secondsLeft = this.secondsLeftState.asReadonly();
  private readonly pauseSecondsLeftState = signal(EYE_PAUSE_SECONDS);
  readonly pauseSecondsLeft = this.pauseSecondsLeftState.asReadonly();
  readonly display = computed(() => formatClock(this.secondsLeft()));

  private timerId: ReturnType<typeof setInterval> | undefined;
  private pauseId: ReturnType<typeof setInterval> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      clearInterval(this.timerId);
      clearInterval(this.pauseId);
    });
  }

  toggle(): void {
    if (this.running()) {
      this.stopTimer();
      return;
    }
    this.runningState.set(true);
    this.timerId = setInterval(() => this.tick(), TICK_MS);
  }

  reset(): void {
    this.stopTimer();
    this.secondsLeftState.set(this.fullCycle());
  }

  startPause(): void {
    this.pauseSecondsLeftState.set(EYE_PAUSE_SECONDS);
    this.hud.open('pause', 'center');
    clearInterval(this.pauseId);
    this.pauseId = setInterval(() => this.pauseTick(), TICK_MS);
  }

  private tick(): void {
    const next = this.secondsLeft() - 1;
    if (next > 0) {
      this.secondsLeftState.set(next);
      return;
    }
    this.reset();
    this.startPause();
  }

  private pauseTick(): void {
    // Fechar a bolha (Esc, clique fora) encerra a pausa sem o aviso de conclusão.
    if (this.hud.bubble() !== 'pause') {
      clearInterval(this.pauseId);
      return;
    }
    const left = this.pauseSecondsLeft() - 1;
    if (left > 0) {
      this.pauseSecondsLeftState.set(left);
      return;
    }
    clearInterval(this.pauseId);
    this.hud.close();
    this.toast.show('Pausa ocular concluída — bons estudos!');
  }

  private stopTimer(): void {
    clearInterval(this.timerId);
    this.timerId = undefined;
    this.runningState.set(false);
  }

  private fullCycle(): number {
    return this.prefs.prefs().breakTimerMin * 60;
  }
}
