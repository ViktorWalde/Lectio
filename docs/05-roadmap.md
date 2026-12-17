# 05 — Roadmap

## Fase 0 — Ambiente e validação ✅ (dez/2026)

- Projeto renomeado para **Lectio**, movido para a raiz do repositório, `git init`.
- Angular 19 (fora de suporte) → **22.3**, zoneless; build voltou a compilar (faltava `@angular/forms`).
- Monólito `leitor-ergonomico.ts` (6274 linhas, fora de `src/`) dividido em `app.ts` + `app.html` + `app.css` + `core/{models,data,preferences,reader,storage}`.
- Testes: unitários (Vitest), E2E (Playwright desktop + mobile), validação SQL em Docker.
- Correções listadas em [06-diagnostico-2026-12.md](06-diagnostico-2026-12.md).

## Fase 1 — Serviços de estado

Extrair de `App` (≈1100 linhas) serviços `@Injectable({ providedIn: 'root' })` baseados em Signals:

| Serviço | Estado que absorve |
| :--- | :--- |
| `PreferencesStore` | `prefs`, `updatePref`, `autoBalanceTypography`, movimento reduzido |
| `ReadingProgressStore` | `progressMap`, registro de progresso (docs/livro), restauração, debounce/flush |
| `AnnotationsStore` | `annotations`, índice por bloco, grifar/notar/remover |
| `TracksStore` | passos concluídos, percentuais |
| `BreakTimer` | timer 20-20-20 e pausa respiratória |
| `HudController` | bolha ativa, âncora, foco de retorno, atalhos de teclado |

Critério de saída: `App` só compõe; cada store com testes unitários próprios.

## Fase 2 — Componentes de feature

Dividir `app.html`/`app.css` em componentes standalone, cada um com seu CSS:
`hud-islands`, `mobile-hud`, `bubble-host`, `shelf-home`, `learning-tracks`, `reader-docs`, `reader-book`, `ergonomics-panel`, `notebook`, `glossary-popup`.

Critério de saída: o orçamento `anyComponentStyle` em `angular.json` (hoje 56/64 kB por causa do CSS único) volta ao padrão de 4/8 kB.

## Fase 3 — Backend e sincronização

- API (Supabase ou REST) sobre as 6 queries de `database/03-queries.sql`.
- **Local-first:** a UI continua gravando no `localStorage` na hora; sincroniza com debounce (Query 5) e em `pagehide`.
- Conflitos: vence o `updated_at`/`last_read_at` mais recente; anotações fundidas por `id`.
- **RLS:** `works.visibility = 'public'` legível por todos; `user_visual_preferences`, `reading_progress` e `annotations` restritos a `auth.uid() = user_id`.
- Busca por substring de código: índice `pg_trgm` em `sections.content_markdown`.
- Acervo vindo do banco; `core/data/catalog.ts` vira fixture de testes.

## Fase 4 — Qualidade contínua

- CI (GitHub Actions): `npm test`, `npm run build`, `npm run e2e`, `npm run db:check`.
- Auditoria de acessibilidade automatizada (axe) e regressão visual das 4 paletas.
- Medir a virada de página em aparelho real (Performance panel) antes de afirmar taxa de quadros.
