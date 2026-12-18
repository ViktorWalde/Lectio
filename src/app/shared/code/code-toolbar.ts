import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Barra de título de um bloco de código; os botões de ação vêm por projeção. */
@Component({
  selector: 'lectio-code-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="code-toolbar">
      <span class="code-title">{{ title() }}</span>
      <div class="code-btns"><ng-content /></div>
    </div>
  `,
  styleUrl: './code-toolbar.css',
})
export class CodeToolbar {
  readonly title = input('');
}
