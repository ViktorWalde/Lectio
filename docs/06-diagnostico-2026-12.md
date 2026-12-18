# 06 — Diagnóstico Técnico (17/dez/2026)

Diagnóstico do pacote original `ambarlib-projeto-completo.zip` e das correções aplicadas na reorganização para **Lectiolume**. Cada item foi **reproduzido** (build, navegador, banco) antes de ser corrigido; os testes que protegem cada correção estão indicados.

> O diagnóstico seguinte, de arquitetura e princípios de engenharia, está em [10](10-diagnostico-arquitetura.md).

> Substitui o antigo `avaliacao-tecnica-frontend-ambarlib.md`, que dava notas de 7.14 → 9.28/10 a critérios "determinísticos" sem nenhuma medição registrada — e o projeto, como entregue, não compilava. Este documento só registra o que foi verificado.

## Resumo

| Área | Como entregue | Depois |
| :--- | :--- | :--- |
| Build | ❌ falhava (`@angular/forms` ausente) | ✅ Angular 22.3, 78 kB transferidos (antes 88 kB, com `zone.js` e `FormsModule`) |
| Organização | 1 arquivo de 6274 linhas fora de `src/` | 43 componentes, 15 stores + orquestrador, `core/` puro; ESLint e orçamento por arquivo |
| Testes | nenhum | 96 unitários · 32 E2E (16 cenários × desktop/celular) · 37 screenshots de regressão visual · 1 suíte SQL (PG 15 e 18) · CI |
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
| D-13 | Espaço antes da pontuação depois de termos do glossário e destaques: "(WCET) .", "ISR . Apenas" | regressão visual | Texto colado às tags no template (o Angular colapsava a quebra de linha num espaço) | `inline-text.spec.ts` |
| D-14 | Botões de grifo recebiam foco pelo Tab mas ficavam invisíveis (`opacity: 0`) | E2E | Barra aparece com `:focus-visible` | E2E "barra de grifo pelo teclado" |
| D-15 | Virada de página: o verso da folha mostrava a frente **espelhada** em vez da próxima página (animar `opacity` na folha achatava o `preserve-3d`); a folha no celular cortava o texto à direita | quadros congelados da animação | Opacidade num contêiner plano; grid da face com `minmax(0, 1fr)` | regressão visual da virada congelada |

## Pendências

| # | Ponto | Situação |
| :--- | :--- | :--- |
| D-10 | O acervo de demonstração traz **autores e atribuições fictícios** apresentados como licenciados (ex.: "Acervo Comunitário C++ … (CC-BY-SA-4.0)"). | **Adiado por decisão do produto** (dez/2026): o acervo de demonstração sai quando a documentação oficial for indexada ([09](09-pipeline-de-conteudo.md)); licenciamento fica para depois. |
| P-1 | No celular, a barra Anterior/Próxima do Livro Aberto ficava sob o dock. | ✅ Resolvido: a barra gruda acima do dock (teste E2E mede). |
| P-2 | Espaçamento irregular entre letras nas capturas do celular (ex.: "tem po"). Provável artefato do Chromium headless com DPR 2.6. | Conferir em aparelho real. |
| P-3 | "120FPS" nunca foi medido. | Virada reescrita: só `transform`/`opacity`, duas faces (antes, 6 cópias da página). Medir em aparelho intermediário com páginas reais (Fase 3). |
| P-4 | `App` concentrava ~1100 linhas de estado e template/CSS únicos. | ✅ Resolvido (Fases 1 e 2 do [roadmap](05-roadmap.md)). |

## Como reproduzir as verificações

```bash
npm run check          # formato, lint, orçamentos, unidade, build
npm run e2e            # funcional
npm run e2e:visual     # regressão visual (Docker)
npm run db:check       # SQL (Docker)
```
