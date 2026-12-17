# 06 — Diagnóstico Técnico (17/dez/2026)

Diagnóstico do pacote original `ambarlib-projeto-completo.zip` e das correções aplicadas na reorganização para **Lectio**. Cada item foi **reproduzido** (build, navegador, banco) antes de ser corrigido; os testes que protegem cada correção estão indicados.

> Substitui o antigo `avaliacao-tecnica-frontend-ambarlib.md`, que dava notas de 7.14 → 9.28/10 a critérios "determinísticos" sem nenhuma medição registrada — e o projeto, como entregue, não compilava. Este documento só registra o que foi verificado.

## Resumo

| Área | Como entregue | Depois |
| :--- | :--- | :--- |
| Build | ❌ falhava (`@angular/forms` ausente) | ✅ Angular 22.3, 83 kB transferidos (antes 88 kB, com `zone.js`) |
| Organização | 1 arquivo de 6274 linhas fora de `src/` | `app.ts/html/css` + `core/` em 5 módulos |
| Testes | nenhum | 52 unitários · 16 E2E (8 cenários × desktop/mobile) · 1 suíte SQL |
| SQL | schema/queries rodavam; seed não idempotente; busca e trecho com falhas | `db:check` verde em PG 15 e 18 |

## Defeitos corrigidos

| # | Defeito | Evidência | Correção | Proteção |
| :--- | :--- | :--- | :--- | :--- |
| D-1 | Build quebrado: `FormsModule` importado sem `@angular/forms` no `package.json` | `ng build` → `Could not resolve "@angular/forms"` | Dependência adicionada; Angular 19 (fora de suporte) → 22.3 | `npm run build` |
| D-2 | **Livro Aberto no celular cortava o texto à direita** | Playwright/Pixel 7: página com 517px num palco de 354px | Grid `minmax(0, 1fr)` + `min-width: 0` no cabeçalho corrente (o `…` agora funciona) | E2E "turns the page" mede o transbordo |
| D-3 | Atalhos de tecla única disparavam com Ctrl/Alt/Meta (Ctrl+F ligava o Modo Foco junto com a busca do navegador; idem Ctrl+E/G/T) | E2E | Combinações com modificador são ignoradas (exceto `Ctrl/⌘+K`); `contenteditable` tratado como campo | E2E "Ctrl+F" |
| D-4 | Cada evento de `scroll` fazia `querySelectorAll` + `getBoundingClientRect` em todos os blocos **e** gravava o mapa inteiro de progresso no `localStorage`; `scroll`/`mousemove` como `@HostListener` disparavam detecção de mudanças da app inteira a cada evento | leitura do código | Listeners nativos passivos só quando úteis, medição 1×/frame (rAF), gravação com debounce de 400ms + flush em `pagehide`/`visibilitychange` | E2E "persists reading progress" |
| D-5 | `prefers-reduced-motion` do sistema ignorado (só o ajuste do app valia) | `grep` no CSS/TS | `motionReduced = ajuste do app ∨ preferência do sistema`; desliga também a virada 3D | E2E "accessibility" |
| D-6 | `localStorage` "sanitizado" só limitava 3 números; enums inválidos e registros malformados passavam | leitura do código | Validadores de formato para todas as chaves; chaves renomeadas para `lectio.v1.*` | `local-store.spec.ts`, `app.spec.ts` |
| D-7 | Limites tipográficos diferentes em 3 lugares (UI 14–26 / docs 14–28 / banco 14–28; idem entrelinha e medida); faixas "ótimas" da doc ≠ código | comparação | `PREF_LIMITS` e `COMFORT_BANDS` únicos; banco e docs alinhados; `breakTimerMin = 0` (pausa em loop) agora impossível | `preferences.spec.ts`, `db:check` |
| D-8 | Seed não idempotente: rodar 2× gerava 10 termos de glossário; Query 4 devolvia termos duplicados | `psql` | Índice único `NULLS NOT DISTINCT` | `db:check` (falha no SQL original) |
| D-9 | Busca full-text: `simple` não preserva `std::expected` (doc afirmava o contrário) e `<const std::byte>` era descartado como tag; **`ts_headline` deixava passar `<img onerror=…>`** (doc dizia "pronto para renderização segura") | `psql` | `translate('<>','‹›')` no índice e no trecho; delimitadores `⟦ ⟧`; doc com o uso correto (busca por frase, render como texto) | `db:check` |
| D-11 | Glossário do banco (5 termos, sem curiosidade, textos diferentes) ≠ frontend (8 termos) | comparação | Seed espelha `core/data/glossary.ts`; coluna `curiosity` | `db:check` |
| D-12 | Pequenos: 4 `setTimeout` não rastreados (doc dizia que todos eram); `updated_at` sem trigger; `font_family` sem `CHECK`; offsets de anotação sem validação; `pgcrypto` desnecessário; `beforeunload` (pouco confiável no mobile) | leitura | Corrigidos | — |

## Pendências (decisão do produto)

| # | Ponto | Recomendação |
| :--- | :--- | :--- |
| D-10 | O acervo de demonstração é texto original do projeto, mas traz **autores e atribuições fictícios** apresentados como licenciados (ex.: "Acervo Comunitário C++ … baseado em referências da comunidade ISO C++ (CC-BY-SA-4.0)", fonte cppreference). Num produto cuja proposta é rastreabilidade SPDX, isso contradiz a própria regra. | Atribuir as obras ao projeto Lectio ("Conteúdo de demonstração — Lectio"), com licença própria, ou substituir por obras abertas reais com atribuição correta. |
| P-1 | No celular, a barra Anterior/Próxima do Livro Aberto fica parcialmente sob o dock inferior até rolar. | Calcular a altura do palco descontando dock + `safe-area`. |
| P-2 | Espaçamento irregular entre letras nas capturas mobile (ex.: "tem po"). Provável artefato do Chromium headless com DPR 2.6 — o desktop está correto. | Conferir em aparelho real. |
| P-3 | "120FPS" aparece na interface e nas docs, mas nunca foi medido. A virada renderiza o conteúdo completo da página 6× (frente/verso × 3 segmentos) durante a animação. | Medir em aparelho intermediário; se necessário, renderizar a folha como imagem/cópia simplificada. |
| P-4 | `App` ainda concentra ~1100 linhas de estado e o template/CSS seguem únicos (1763 + 2444 linhas). | Fases 1 e 2 do [roadmap](05-roadmap.md). |

## Como reproduzir as verificações

```bash
npm run build && npm test && npm run e2e && npm run db:check
```
