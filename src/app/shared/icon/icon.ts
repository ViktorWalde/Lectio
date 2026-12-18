import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  | 'menu'
  | 'search'
  | 'bookmark'
  | 'gear'
  | 'focus'
  | 'help'
  | 'shelf'
  | 'tracks'
  | 'book'
  | 'translate';

/** Ícones de traço (24×24, currentColor). Decorativos: o rótulo fica no botão. */
@Component({
  selector: 'lectio-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './icon.html',
  styles: ':host { display: contents; }',
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(18);
  readonly stroke = input(1.8);
}
