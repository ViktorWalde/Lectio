import { ViewportScroller } from '@angular/common';
import { DestroyRef, Injectable, effect, inject, untracked } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  Navigation,
  NavigationEnd,
  NavigationStart,
  Router,
} from '@angular/router';

import { AppView } from '../core/models';
import { ReaderTarget, readerCommands } from '../core/navigation/reader-url';
import { HudStore } from './hud-store';
import { NavigationStore } from './navigation-store';
import { ReaderPlacement } from './reader-placement';
import { ReadingProgressStore } from './reading-progress-store';

/** Chave do `data` de cada rota com a tela que ela mostra (app.routes.ts). */
export const ROUTE_VIEW = 'view';

/** Marca as navegações que só acompanham a leitura: a rota muda, o leitor não se move. */
const FOLLOW_READING = Symbol('lectio.follow-reading');

const isFollow = (nav: Navigation | null) => nav?.extras.info === FOLLOW_READING;

/**
 * Ponte entre a URL e a leitura, nos dois sentidos:
 * - URL → leitor: cada navegação concluída atualiza a tela e leva o leitor ao destino da rota
 *   (links, botão Voltar, recarregar). Antes de sair, mede a posição atual (checkpoint) —
 *   por isso app.config desliga a restauração de rolagem do navegador.
 * - leitura → URL: quando o leitor passa para outra seção, a URL é substituída (sem nova
 *   entrada no histórico), então o endereço compartilhado ou recarregado é o trecho atual.
 */
@Injectable({ providedIn: 'root' })
export class ReaderRouting {
  private readonly router = inject(Router);
  private readonly nav = inject(NavigationStore);
  private readonly progress = inject(ReadingProgressStore);
  private readonly placement = inject(ReaderPlacement);
  private readonly hud = inject(HudStore);
  private readonly scroller = inject(ViewportScroller);

  constructor() {
    const events = this.router.events.subscribe((e) => {
      if (e instanceof NavigationStart && !isFollow(this.router.currentNavigation())) {
        this.progress.checkpoint();
      } else if (e instanceof NavigationEnd && !isFollow(this.router.lastSuccessfulNavigation())) {
        this.arrive();
      }
    });
    inject(DestroyRef).onDestroy(() => events.unsubscribe());

    effect(() => {
      const workId = this.nav.workId();
      const sectionId = this.nav.sectionId();
      const idle = !this.router.currentNavigation();
      if (idle && workId && sectionId && this.nav.inReader()) {
        untracked(() => this.follow(workId, sectionId));
      }
    });
  }

  private arrive(): void {
    const route = this.leafRoute();
    const view = (route.data[ROUTE_VIEW] as AppView | undefined) ?? 'home';
    const from = this.nav.view();
    const fromWorkId = this.nav.workId();
    this.nav.showView(view);
    if (view !== from) {
      this.hud.close();
      if (view !== 'reader') this.scroller.scrollToPosition([0, 0], { behavior: 'instant' });
    }
    const target = readerTargetOf(route);
    if (view === 'reader' && target) {
      const sameWork = from === 'reader' && fromWorkId === target.workId;
      this.placement.open(target, sameWork ? 'jump' : 'place');
    } else if (!fromWorkId) {
      // Fora do leitor, a obra atual (caderno de grifos, busca no texto) é a última lida.
      this.nav.selectWork(this.progress.lastReadWorkId() ?? null);
    }
  }

  private follow(workId: string, sectionId: string): void {
    const at = readerTargetOf(this.leafRoute());
    if (at?.workId === workId && at.sectionId === sectionId) return;
    void this.router.navigate(readerCommands(workId, sectionId), {
      replaceUrl: true,
      info: FOLLOW_READING,
    });
  }

  private leafRoute(): ActivatedRouteSnapshot {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    return route;
  }
}

function readerTargetOf(route: ActivatedRouteSnapshot): ReaderTarget | null {
  const { workId, sectionId } = route.params as Partial<Record<string, string>>;
  if (!workId) return null;
  return { workId, sectionId, blockId: route.fragment ?? undefined };
}
