import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';

const RULER_HALF_HEIGHT_PX = 20;

/** Faixa que acompanha o cursor para guiar a linha de leitura (atualiza no máximo 1×/frame). */
@Component({
  selector: 'lectio-focus-ruler',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div
    class="focus-ruler"
    aria-hidden="true"
    [style.transform]="'translate3d(0,' + y() + 'px,0)'"
  ></div>`,
  styleUrl: './focus-ruler.css',
})
export class FocusRuler {
  protected readonly y = signal(240);

  constructor() {
    let pendingY = this.y();
    let frame: number | null = null;
    const onMove = (e: MouseEvent) => {
      pendingY = Math.max(0, e.clientY - RULER_HALF_HEIGHT_PX);
      frame ??= requestAnimationFrame(() => {
        frame = null;
        this.y.set(pendingY);
      });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('mousemove', onMove);
      if (frame !== null) cancelAnimationFrame(frame);
    });
  }
}
