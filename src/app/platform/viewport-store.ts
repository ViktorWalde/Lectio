import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';

import { TWO_PAGE_SPREAD_MIN_WIDTH } from '../core/reader/pagination';

/** A partir desta largura o HUD vira ilhas flutuantes; abaixo, barra superior + dock de polegar. */
export const DESKTOP_HUD_MIN_WIDTH = 1024;
/** Abaixo desta largura o layout é de smartphone. */
export const PHONE_MAX_WIDTH = 639;

/**
 * O que o dispositivo informa: tamanho da janela e preferência de movimento do sistema.
 * Só leitura: muda quando a janela muda (em teste, `resizeWindow` de testing/).
 */
@Injectable({ providedIn: 'root' })
export class ViewportStore {
  private readonly widthState = signal(window.innerWidth);
  private readonly heightState = signal(window.innerHeight);
  private readonly reducedMotionState = signal(false);

  readonly width = this.widthState.asReadonly();
  readonly height = this.heightState.asReadonly();
  readonly prefersReducedMotion = this.reducedMotionState.asReadonly();

  readonly isDesktopHud = computed(() => this.width() >= DESKTOP_HUD_MIN_WIDTH);
  readonly isTwoPageSpread = computed(() => this.width() >= TWO_PAGE_SPREAD_MIN_WIDTH);
  readonly isPhone = computed(() => this.width() <= PHONE_MAX_WIDTH);

  constructor() {
    const onResize = () => {
      this.widthState.set(window.innerWidth);
      this.heightState.set(window.innerHeight);
    };
    window.addEventListener('resize', onResize, { passive: true });

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
    const onMotion = (e: MediaQueryListEvent) => this.reducedMotionState.set(e.matches);
    this.reducedMotionState.set(motionQuery?.matches ?? false);
    motionQuery?.addEventListener('change', onMotion);

    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('resize', onResize);
      motionQuery?.removeEventListener('change', onMotion);
    });
  }
}
