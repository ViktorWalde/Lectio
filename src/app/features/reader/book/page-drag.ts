import { TurnDirection } from '../../../core/models';

/** Deslocamento horizontal mínimo para o gesto virar arraste de página. */
const START_THRESHOLD_PX = 10;
/** O gesto precisa ser predominantemente horizontal (rolagem vertical continua livre). */
const HORIZONTAL_RATIO = 1.2;
/** Soltar além deste progresso conclui a virada… */
const COMPLETE_AT = 0.4;
/** …a menos que o dedo esteja "arremessando" a folha (progresso por segundo). */
const FLING_SPEED = 1.2;
/** Janela usada para medir a velocidade no momento de soltar. */
const VELOCITY_WINDOW_MS = 90;

interface Sample {
  readonly progress: number;
  readonly t: number;
}

export interface DragUpdate {
  /** Definida na primeira vez em que o gesto é reconhecido como arraste horizontal. */
  readonly startedDirection?: TurnDirection;
  readonly progress: number;
}

/**
 * Rastreia um gesto de arrastar página (dedo ou mouse) em números puros: quem usa
 * repassa coordenadas e tempo; aqui se decide direção, progresso e se a virada conclui.
 * Arrastar para a esquerda avança; para a direita, volta.
 */
export class PageDragTracker {
  private direction: TurnDirection | null = null;
  private samples: Sample[] = [];

  /** @param span distância horizontal que corresponde à virada completa (px). */
  constructor(
    private readonly x0: number,
    private readonly y0: number,
    private readonly span: number,
  ) {}

  get started(): boolean {
    return this.direction !== null;
  }

  move(x: number, y: number, t: number): DragUpdate | null {
    const dx = x - this.x0;
    if (!this.direction) {
      const dy = y - this.y0;
      if (Math.abs(dx) < START_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy) * HORIZONTAL_RATIO) {
        return null;
      }
      this.direction = dx < 0 ? 'next' : 'prev';
      const progress = this.progressOf(dx);
      this.samples = [{ progress, t }];
      return { startedDirection: this.direction, progress };
    }
    const progress = this.progressOf(dx);
    this.samples.push({ progress, t });
    this.samples = this.samples.filter((s) => t - s.t <= VELOCITY_WINDOW_MS);
    return { progress };
  }

  /** Decide o desfecho ao soltar: arremesso manda; sem arremesso, vale a distância. */
  release(t: number): { progress: number; complete: boolean } {
    const last = this.samples.at(-1);
    const progress = last?.progress ?? 0;
    const recent = this.samples.filter((s) => t - s.t <= VELOCITY_WINDOW_MS);
    const first = recent[0];
    const dt = last && first ? (last.t - first.t) / 1000 : 0;
    const velocity = dt > 0 && last && first ? (last.progress - first.progress) / dt : 0;
    const complete = Math.abs(velocity) >= FLING_SPEED ? velocity > 0 : progress >= COMPLETE_AT;
    return { progress, complete };
  }

  private progressOf(dx: number): number {
    const along = this.direction === 'prev' ? dx : -dx;
    return Math.min(1, Math.max(0, along / this.span));
  }
}
