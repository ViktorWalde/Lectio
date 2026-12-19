import { Injectable, computed, effect, inject, untracked } from '@angular/core';

import { WorkEdition } from '../core/models';
import { editionFailedNotice, languageName } from '../core/translation/translator-label';
import { NavigationStore } from './navigation-store';
import { ReadingProgressStore } from './reading-progress-store';
import { ToastStore } from './toast-store';

/**
 * As edições publicadas da obra aberta (docs/11 §7): a tradução e o original, com as mesmas
 * seções e os mesmos ids de bloco. O ícone de idioma e o aviso do topo trocam de edição por
 * aqui (ReaderTranslation). A edição que não chega devolve a escolha à da tela, com um aviso.
 */
@Injectable({ providedIn: 'root' })
export class ReaderEditions {
  private readonly nav = inject(NavigationStore);
  private readonly progress = inject(ReadingProgressStore);
  private readonly toast = inject(ToastStore);

  /** Edições da obra aberta, se ela tem mais de uma; vazio nas outras. */
  readonly editions = computed<readonly WorkEdition[]>(() => {
    const editions = this.nav.currentWork()?.editions ?? [];
    return editions.length > 1 ? editions : [];
  });
  /** A edição na tela; undefined numa obra sem edições. */
  readonly edition = computed(() =>
    this.editions().find((e) => e.language === this.nav.currentWork()?.language),
  );
  /** A outra edição, a que o ícone abre. */
  readonly other = computed(() =>
    this.editions().find((e) => e.language !== this.edition()?.language),
  );
  /** Nome do idioma do original ("inglês"). */
  readonly originalName = computed(() => {
    const original = this.editions().find((e) => e.kind === 'original');
    return languageName(original?.language.split('-')[0].toLowerCase());
  });

  constructor() {
    // A outra edição não chegou: a tela segue com a de antes, a escolha volta para ela (o
    // ícone e o aviso continuam certos, e um toque tenta de novo) e um aviso explica.
    effect(() => {
      const failed = this.nav.editionFailed();
      if (!failed) return;
      untracked(() => {
        this.nav.chooseEdition(this.nav.currentWork()?.language ?? null);
        this.toast.show(editionFailedNotice(this.editions().find((e) => e.language === failed)));
      });
    });
  }

  /** Abre a outra edição no trecho em que a pessoa está. */
  switch(): void {
    const other = this.other();
    if (!other) return;
    // A outra edição abre no trecho salvo: mede onde a pessoa está antes de trocar.
    this.progress.checkpoint();
    this.nav.chooseEdition(other.language);
  }
}
