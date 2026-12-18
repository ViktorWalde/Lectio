import { ChangeDetectionStrategy, Component } from '@angular/core';

import { DataBackupPanel } from './data-backup';

/**
 * Rodapé da estante: o que o visitante precisa saber antes de usar o app publicado — o
 * acervo é de demonstração, os dados ficam no navegador (com backup para levá-los), e onde
 * estão as licenças do software de terceiros (copiadas para o site por scripts/prepare-pages.mjs).
 */
@Component({
  selector: 'lectio-home-footer',
  imports: [DataBackupPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home-footer.html',
  styleUrl: './home-footer.css',
})
export class HomeFooter {}
