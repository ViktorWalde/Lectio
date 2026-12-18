import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Rodapé da estante: o que o visitante precisa saber antes de usar o app publicado — o
 * acervo é de demonstração, os dados ficam no navegador, e onde estão as licenças do
 * software de terceiros (o arquivo é copiado para o site por scripts/prepare-pages.mjs).
 */
@Component({
  selector: 'lectio-home-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home-footer.html',
  styleUrl: './home-footer.css',
})
export class HomeFooter {}
