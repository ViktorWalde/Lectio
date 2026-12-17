import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';

import { TWO_PAGE_SPREAD_MIN_WIDTH } from '../core/reader/pagination';

/** A partir desta largura o HUD vira ilhas flutuantes; abaixo, barra superior + dock de polegar. */
export const DESKTOP_HUD_MIN_WIDTH = 1024;
/** Abaixo desta largura o layout é de smartphone. */
export const PHONE_MAX_WIDTH = 639;

/** O que o dispositivo informa: tamanho da janela e preferência de movimento do sistema. */
@Injectable({ providedIn: 'root' })
export class ViewportStore {
  readonly width = signal(window.innerWidth);
  readonly height = signal(window.innerHeight);
  readonly prefersReducedMotion = signal(false);

  readonly isDesktopHud = computed(() => this.width() >= DESKTOP_HUD_MIN_WIDTH);
  readonly isTwoPageSpread = computed(() => this.width() >= TWO_PAGE_SPREAD_MIN_WIDTH);
  readonly isPhone = computed(() => this.width() <= PHONE_MAX_WIDTH);

  constructor() {
    const onResize = () => {
      this.width.set(window.innerWidth);
      this.height.set(window.innerHeight);
    };
    window.addEventListener('resize', onResize, { passive: true });

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
    const onMotion = (e: MediaQueryListEvent) => this.prefersReducedMotion.set(e.matches);
    this.prefersReducedMotion.set(motionQuery?.matches ?? false);
    motionQuery?.addEventListener('change', onMotion);

    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('resize', onResize);
      motionQuery?.removeEventListener('change', onMotion);
    });
  }
}
