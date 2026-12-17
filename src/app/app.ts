import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { BubbleHost } from './features/bubble/bubble-host';
import { DesktopHud } from './features/hud/desktop-hud';
import { MobileDock } from './features/hud/mobile-dock';
import { MobileHud } from './features/hud/mobile-hud';
import { HomeView } from './features/home/home-view';
import { GlossaryPopup } from './features/overlays/glossary-popup';
import { Toast } from './features/overlays/toast';
import { ReaderView } from './features/reader/reader-view';
import { Atmosphere } from './features/shell/atmosphere';
import { FocusRuler } from './features/shell/focus-ruler';
import { KeyboardShortcuts } from './features/shell/keyboard-shortcuts';
import { TracksView } from './features/tracks/tracks-view';
import { HudStore } from './state/hud-store';
import { NavigationStore } from './state/navigation-store';
import { PreferencesStore } from './state/preferences-store';

/**
 * Shell (orquestrador de layout): aplica paleta e estados globais, compõe HUD, bolha,
 * tela ativa e overlays, e encaminha o teclado. Nenhuma regra de negócio mora aqui.
 */
@Component({
  selector: 'lectio-root',
  imports: [
    Atmosphere,
    FocusRuler,
    DesktopHud,
    MobileHud,
    MobileDock,
    BubbleHost,
    HomeView,
    TracksView,
    ReaderView,
    GlossaryPopup,
    Toast,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.css',
  host: { '(window:keydown)': 'shortcuts.handle($event)' },
})
export class App {
  protected readonly shortcuts = inject(KeyboardShortcuts);
  protected readonly prefsStore = inject(PreferencesStore);
  protected readonly prefs = this.prefsStore.prefs;
  protected readonly hud = inject(HudStore);
  protected readonly nav = inject(NavigationStore);
}
