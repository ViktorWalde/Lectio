import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Fundo editorial (orbes, astrolábio, grão de papel); mais discreto durante a leitura. */
@Component({
  selector: 'lectio-atmosphere',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './atmosphere.html',
  styleUrl: './atmosphere.css',
})
export class Atmosphere {
  readonly subtle = input(false);
}
