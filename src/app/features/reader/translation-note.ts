import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { Icon } from '../../shared/icon/icon';
import { ReaderTranslation } from '../../state/reader-translation';

/**
 * Aviso no topo da obra: numa obra com edições, qual delas está na tela (a tradução
 * automática publicada ou o original, docs/11 §4) e um toque para a outra; nas outras,
 * enquanto o tradutor do navegador está ligado, que o texto é tradução automática (docs/11 §5)
 * e um toque volta ao original. Fica dentro do artigo, no modo Documentação, e acima do
 * livro, no Livro Aberto.
 */
@Component({
  selector: 'lectio-translation-note',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './translation-note.html',
  styleUrl: './translation-note.css',
})
export class TranslationNote {
  protected readonly translation = inject(ReaderTranslation);
}
