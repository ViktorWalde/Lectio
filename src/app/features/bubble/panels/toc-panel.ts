import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { Section } from '../../../core/models';
import { PinResult, sameTarget } from '../../../core/quick-access/quick-access';
import { HudStore } from '../../../state/hud-store';
import { NavigationStore } from '../../../state/navigation-store';
import { QuickAccessStore } from '../../../state/quick-access-store';
import { ReaderSession } from '../../../state/reader-session';
import { ReadingProgressStore } from '../../../state/reading-progress-store';
import { ToastStore } from '../../../state/toast-store';

/** Sumário da obra aberta: saltar para seções, fixar a obra ou uma seção e reiniciar a leitura. */
@Component({
  selector: 'lectio-toc-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './toc-panel.html',
  styleUrl: './toc-panel.css',
})
export class TocPanel {
  protected readonly nav = inject(NavigationStore);
  protected readonly percent = inject(ReadingProgressStore).currentPercent;
  private readonly quick = inject(QuickAccessStore);
  private readonly hud = inject(HudStore);
  private readonly session = inject(ReaderSession);
  private readonly toast = inject(ToastStore);

  protected restart(): void {
    this.session.restartWork();
    this.hud.close();
  }

  protected jump(sectionId: string): void {
    this.session.jumpToSection(sectionId);
    this.hud.close();
  }

  /** `section` null: a obra inteira. */
  protected isPinned(section: Section | null): boolean {
    const workId = this.nav.workId();
    return !!workId && this.quick.isPinned({ workId, sectionId: section?.id ?? null });
  }

  protected togglePin(section: Section | null): void {
    const work = this.nav.currentWork();
    if (!work) return;
    const target = { workId: work.id, sectionId: section?.id ?? null };
    const result = this.quick.togglePin({
      ...target,
      workTitle: work.title,
      sectionTitle: section?.title ?? null,
    });
    const key = this.quick.pins().findIndex((p) => sameTarget(p, target)) + 1;
    this.toast.show(pinMessage(result, key));
  }
}

function pinMessage(result: PinResult, key: number): string {
  if (result === 'pinned') return `Fixado no acesso rápido: tecla ${key}`;
  if (result === 'unpinned') return 'Removido do acesso rápido';
  return 'Já há 9 fixados: desfixe um na estante antes';
}
