import { Routes, UrlMatchResult, UrlSegment } from '@angular/router';

import { AppView } from './core/models';
import { TRACKS_SEGMENT, matchReaderPath } from './core/navigation/reader-url';
import { ROUTE_VIEW } from './state/reader-routing';

const view = (id: AppView) => ({ [ROUTE_VIEW]: id });

/** `ler/:workId` e `ler/:workId/:sectionId` numa rota só: trocar de seção reaproveita o leitor. */
export function readerMatcher(segments: UrlSegment[]): UrlMatchResult | null {
  const target = matchReaderPath(segments.map((s) => s.path));
  if (!target) return null;
  const posParams: Record<string, UrlSegment> = { workId: segments[1] };
  if (target.sectionId) posParams['sectionId'] = segments[2];
  return { consumed: segments, posParams };
}

/**
 * Telas do app (endereços em core/navigation/reader-url.ts). Cada uma é carregada só quando
 * aberta. O título do leitor é o da obra (ReaderView); as rotas não o fixam.
 */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Lectiolume',
    data: view('home'),
    loadComponent: () => import('./features/home/home-view').then((m) => m.HomeView),
  },
  {
    path: TRACKS_SEGMENT,
    title: 'Trilhas · Lectiolume',
    data: view('tracks'),
    loadComponent: () => import('./features/tracks/tracks-view').then((m) => m.TracksView),
  },
  {
    matcher: readerMatcher,
    data: view('reader'),
    loadComponent: () => import('./features/reader/reader-view').then((m) => m.ReaderView),
  },
  { path: '**', redirectTo: '' },
];
