import { ViewportScroller } from '@angular/common';
import { Injectable, effect, inject, signal, untracked } from '@angular/core';

import { Section, Work } from '../core/models';
import { ReaderTarget } from '../core/navigation/reader-url';
import { BookStore } from './book-store';
import { NavigationStore } from './navigation-store';
import { PreferencesStore } from './preferences-store';
import { QuickAccessStore } from './quick-access-store';
import { ReadingProgressStore } from './reading-progress-store';
import { ToastStore } from './toast-store';

/**
 * Como chegar ao destino. `jump`: o leitor já mostra esta obra — vira a página ou rola com
 * suavidade até lá. `place`: chegou de outra tela ou obra — posiciona direto, sem animação.
 */
export type Motion = 'jump' | 'place';

interface Arrival {
  readonly target: ReaderTarget;
  readonly motion: Motion;
}

/**
 * Leva o leitor ao destino pedido pela URL assim que o texto da obra estiver carregado:
 * o bloco (#fragmento), a seção ou a posição salva. Se a seção da URL é a da posição salva
 * (recarregar a página, voltar ao leitor), restaura o bloco exato em vez do início da seção.
 * Cada seção a que o leitor chega entra nos recentes do acesso rápido.
 */
@Injectable({ providedIn: 'root' })
export class ReaderPlacement {
  private readonly nav = inject(NavigationStore);
  private readonly prefs = inject(PreferencesStore);
  private readonly progress = inject(ReadingProgressStore);
  private readonly book = inject(BookStore);
  private readonly toast = inject(ToastStore);
  private readonly scroller = inject(ViewportScroller);
  private readonly quick = inject(QuickAccessStore);
  private readonly pending = signal<Arrival | null>(null);

  constructor() {
    // A obra chegou depois do pedido (carregamento assíncrono).
    effect(() => {
      const arrival = this.pending();
      const work = this.nav.currentWork();
      if (arrival && work?.id === arrival.target.workId) untracked(() => this.apply(work, arrival));
    });
    // Outra edição da mesma obra chegou (o original no lugar da tradução, ou o contrário): o
    // texto mudou de altura, então o leitor volta ao trecho em que a pessoa estava.
    let shown: Pick<Work, 'id' | 'language'> | undefined;
    effect(() => {
      const work = this.nav.currentWork();
      untracked(() => {
        const switched = !!work && shown?.id === work.id && shown.language !== work.language;
        shown = work && { id: work.id, language: work.language };
        if (switched && this.nav.inReader() && !this.pending()) this.restore();
      });
    });
  }

  /** Destino vindo da URL. Trocar de obra zera a seção até o texto novo chegar. */
  open(target: ReaderTarget, motion: Motion): void {
    this.nav.selectWork(target.workId);
    const work = this.nav.currentWork();
    if (work?.id === target.workId) this.apply(work, { target, motion });
    else this.pending.set({ target, motion });
  }

  /** Volta à posição salva da obra aberta (troca de modo, retorno ao leitor). */
  restore(): void {
    const work = this.nav.currentWork();
    if (!work) return;
    const saved = this.progress.get(work.id);
    const section = work.sections.find((s) => s.id === saved?.lastSectionId) ?? work.sections[0];
    this.nav.setSection(section?.id ?? null);
    if (section) this.remember(work, section);
    if (this.isBookMode()) this.book.show(saved?.lastBlockId ?? null);
    else this.nav.requestScroll({ kind: 'restore' });
  }

  /** Leitura reiniciada: progresso zerado e o leitor no começo da obra. */
  restart(): void {
    const work = this.nav.currentWork();
    if (!work) return;
    this.progress.restart(work);
    this.book.show(null);
    this.nav.setSection(work.sections[0]?.id ?? null);
    this.scroller.scrollToPosition([0, 0], { behavior: 'smooth' });
    this.toast.show('Leitura reiniciada para o início da obra');
  }

  private apply(work: Work, { target, motion }: Arrival): void {
    this.pending.set(null);
    const section = work.sections.find((s) => s.id === target.sectionId);
    if (!section) {
      if (target.sectionId) this.toast.show('Seção não encontrada: abrindo onde você parou');
      this.restore();
      return;
    }
    this.remember(work, section);
    const blockId = section.blocks.find((b) => b.id === target.blockId)?.id;
    // Recarregar ou voltar ao leitor na seção onde parou: vale o bloco exato, não o início.
    const resuming = motion === 'place' && this.progress.get(work.id)?.lastSectionId === section.id;
    if (blockId) this.toBlock(section.id, blockId, motion);
    else if (resuming) this.restore();
    else this.toSection(section, motion);
  }

  private toSection(section: Section, motion: Motion): void {
    const blockId = section.blocks[0]?.id;
    if (this.isBookMode() && blockId) this.toBlock(section.id, blockId, motion);
    else {
      this.nav.setSection(section.id);
      this.nav.requestScroll({
        kind: 'section',
        sectionId: section.id,
        smooth: motion === 'jump',
      });
    }
  }

  private toBlock(sectionId: string, blockId: string, motion: Motion): void {
    this.nav.setSection(sectionId);
    if (!this.isBookMode()) {
      this.nav.requestScroll({ kind: 'block', blockId, smooth: motion === 'jump' });
    } else if (motion === 'jump') this.book.goToBlock(blockId);
    else this.book.openAt(blockId);
  }

  /** Chegar a uma seção conta como visita, para os recentes do acesso rápido. */
  private remember(work: Work, section: Section): void {
    this.quick.visit({
      workId: work.id,
      sectionId: section.id,
      workTitle: work.title,
      sectionTitle: section.title,
    });
  }

  private isBookMode(): boolean {
    return this.prefs.readingMode() === 'book_spread';
  }
}
