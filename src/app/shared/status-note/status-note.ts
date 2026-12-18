import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

/**
 * Aviso de situação no lugar de uma tela: carregando, não encontrado, falhou. As ações vêm
 * por projeção de conteúdo. `waiting` só aparece se a espera passar de um instante — um
 * carregamento rápido não pisca na tela.
 */
@Component({
  selector: 'lectio-status-note',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="status-note"
      [class.waiting]="waiting()"
      [attr.role]="waiting() ? 'status' : 'alert'"
    >
      <strong>{{ title() }}</strong>
      @if (detail()) {
        <p>{{ detail() }}</p>
      }
      <div class="status-actions"><ng-content /></div>
    </div>
  `,
  styleUrl: './status-note.css',
})
export class StatusNote {
  readonly title = input.required<string>();
  readonly detail = input('');
  readonly waiting = input(false, { transform: booleanAttribute });
}
