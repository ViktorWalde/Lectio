import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { HudStore } from '../../../state/hud-store';
import { NavigationStore } from '../../../state/navigation-store';
import { ReaderSession } from '../../../state/reader-session';
import { ReadingProgressStore } from '../../../state/reading-progress-store';

/** Sumário da obra aberta: saltar para seções e reiniciar a leitura. */
@Component({
  selector: 'lectio-toc-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './toc-panel.html',
  styleUrl: './toc-panel.css',
})
export class TocPanel {
  protected readonly nav = inject(NavigationStore);
  protected readonly percent = inject(ReadingProgressStore).currentPercent;
  private readonly hud = inject(HudStore);
  private readonly session = inject(ReaderSession);

  protected restart(): void {
    this.session.restartWork();
    this.hud.close();
  }

  protected jump(sectionId: string): void {
    this.session.jumpToSection(sectionId);
    this.hud.close();
  }
}
