import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ToastStore } from '../../state/toast-store';

/** Confirmação curta e não bloqueante (lida por leitores de tela). */
@Component({
  selector: 'lectio-toast',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (toast.message(); as msg) {
      <div class="lectio-toast" role="status" aria-live="polite">{{ msg }}</div>
    }
  `,
  styleUrl: './toast.css',
})
export class Toast {
  protected readonly toast = inject(ToastStore);
}
