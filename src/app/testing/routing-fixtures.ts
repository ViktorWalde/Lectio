import {
  ChangeDetectionStrategy,
  Component,
  EnvironmentProviders,
  Provider,
  inject,
  provideAppInitializer,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { SpyLocation, provideLocationMocks } from '@angular/common/testing';
import { Router, Routes, provideRouter } from '@angular/router';

import { routes } from '../app.routes';
import { ReaderRouting } from '../state/reader-routing';
import { settle } from './content-fixtures';

@Component({
  selector: 'lectio-empty-view',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class EmptyView {}

/** As rotas do app com telas vazias: o teste exercita URL e stores sem montar componentes. */
const STUB_ROUTES: Routes = routes.map((route) =>
  route.loadComponent ? { ...route, loadComponent: undefined, component: EmptyView } : route,
);

/** Roteador com histórico simulado (SpyLocation) e a ponte URL ↔ leitor, como em app.config. */
export function provideTestRouting(): (Provider | EnvironmentProviders)[] {
  return [
    provideRouter(STUB_ROUTES),
    provideLocationMocks(),
    provideAppInitializer(() => {
      inject(ReaderRouting);
      // No app, a navegação inicial liga o botão Voltar; o TestBed não a faz.
      inject(Router).setUpLocationChangeListener();
    }),
  ];
}

/** Navega como um link ou a barra de endereço e espera o leitor assentar. */
export async function visit(url: string): Promise<void> {
  await TestBed.inject(Router).navigateByUrl(url);
  await settle();
}

/** Botão Voltar do navegador. O roteador trata o popstate num setTimeout; espera por ele. */
export async function goBack(): Promise<void> {
  history().back();
  await new Promise((resolve) => setTimeout(resolve));
  await settle();
}

/** Histórico simulado: `urlChanges` lista cada push ('/x') e substituição ('replace: /x'). */
export function history(): SpyLocation {
  return TestBed.inject(Location) as SpyLocation;
}
