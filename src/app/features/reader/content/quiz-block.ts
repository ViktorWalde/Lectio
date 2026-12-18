import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { QuizQuestion } from '../../../core/models';
import { linkCommands } from '../../../core/navigation/reader-url';
import { CodeListing } from '../../../shared/code/code-listing';
import { InlineText } from './inline-text';

/**
 * Pergunta de exercício: tocar numa alternativa mostra a certa, a explicação e o link para
 * rever o assunto. Nada é guardado: a resposta some ao sair da página ou em "Tentar de novo".
 */
@Component({
  selector: 'lectio-quiz-block',
  imports: [RouterLink, InlineText, CodeListing],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './quiz-block.html',
  styleUrl: './quiz-block.css',
})
export class QuizBlock {
  readonly quiz = input.required<QuizQuestion>();
  readonly docs = input(true);

  protected readonly letters = 'ABCDEFGH';
  /** Alternativa escolhida; volta a null se a pergunta mudar (tradução, outra obra). */
  protected readonly chosen = linkedSignal<QuizQuestion, number | null>({
    source: this.quiz,
    computation: () => null,
  });
  protected readonly reviewRoute = computed(() => {
    const review = this.quiz().review;
    return review ? linkCommands(review.link) : null;
  });

  protected choose(option: number, event: Event): void {
    event.stopPropagation();
    if (this.chosen() === null) this.chosen.set(option);
  }

  protected retry(event: Event): void {
    event.stopPropagation();
    this.chosen.set(null);
  }
}
