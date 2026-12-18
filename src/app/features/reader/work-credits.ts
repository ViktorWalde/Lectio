import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { licenseLabel, licenseTerms } from '../../core/content/licenses';
import { WorkMeta } from '../../core/models';

/**
 * Créditos na abertura de uma obra de fonte aberta (docs/11 §8): autor, licença com link,
 * versão da fonte e o link para o original. O aviso completo (`attribution`) fica no fim da
 * obra. Obra sem licença (demonstração) não mostra nada.
 */
@Component({
  selector: 'lectio-work-credits',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './work-credits.html',
  styleUrl: './work-credits.css',
})
export class WorkCredits {
  readonly work = input.required<WorkMeta>();
  /** O modo Documentação já mostra a versão no cabeçalho. */
  readonly withVersion = input(true);

  protected readonly license = computed(() => {
    const code = this.work().licenseCode;
    return code ? { label: licenseLabel(code), url: licenseTerms(code)?.url } : null;
  });
}
