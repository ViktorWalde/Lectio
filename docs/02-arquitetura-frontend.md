# 02 — Arquitetura do Frontend

## 1. Stack e estado

- **Angular 22**, componente standalone, `ChangeDetectionStrategy.OnPush`, **zoneless** (sem `zone.js`). A renderização é disparada por Signals: todo estado exibido no template precisa ser um `signal`/`computed`.
- **TypeScript 6** com `strict`, `strictTemplates` e `noPropertyAccessFromIndexSignature`.
- Template e estilos em arquivos próprios (`app.html`, `app.css`); sem `CommonModule` — só `NgTemplateOutlet` e `FormsModule` (sliders e campos via `[ngModel]` + `(ngModelChange)`).

### Camadas

| Pasta | Responsabilidade | Testes |
| :--- | :--- | :--- |
| `core/models` | Tipos por domínio, espelhando as tabelas do banco | — |
| `core/data` | Acervo, glossário, paletas e trilhas de demonstração | integridade referencial (`catalog.spec.ts`) |
| `core/preferences` | `PREF_LIMITS`, `DEFAULT_PREFS`, `sanitizePreferences`, `typographyScore`, pilhas de fonte | `preferences.spec.ts` |
| `core/reader` | Paginação do Livro Aberto, busca na estante/no texto, texto plano de blocos | `pagination.spec.ts`, `search.spec.ts` |
| `core/storage` | `readJson`/`writeJson` tolerantes a falha + validadores de formato | `local-store.spec.ts` |
| `app.ts` | Estado da aplicação (Signals), navegação, HUD, leitor, timers | `app.spec.ts` + E2E |

`core/` contém apenas funções puras e dados — nada ali depende do Angular ou do DOM, o que permite testá-las isoladamente e reaproveitá-las numa futura API.

## 2. HUD e bolhas

- **Desktop (≥ 1024px):** três ilhas flutuantes de 48px (padding 4px, raio 16px; controles de 40px com raio 12px — `R_interno = R_externo − padding`).
  - Esquerda: marca + navegação Estante | Trilhas | Leitor + Sumário.
  - Centro: busca (`Ctrl+K`) ou, no leitor, obra atual, Docs/Livro, anel de progresso e timer 20-20-20.
  - Direita: Grifos, Ergonomia, Modo Foco, Atalhos.
- **< 1024px:** pílula superior (48px, `env(safe-area-inset-top)`) + **dock inferior** de 56px (`env(safe-area-inset-bottom)`), alturas em `100dvh`.
- **Bolhas** (busca, sumário, ergonomia, grifos, timer, código expandido, atalhos) expandem ancoradas à ilha que as abriu. Fechadas recebem `inert`; ao fechar, o foco volta ao botão de origem.
- **Glossário** é o único pop-up flutuante (canto inferior direito).

## 3. Livro Aberto

- `buildBookPages` (`core/reader/pagination.ts`) distribui blocos inteiros em páginas por um **peso estimado** (tamanho do texto, tipo do bloco, abertura de seção) contra uma capacidade derivada de fonte, entrelinha e viewport. Não mede o DOM: é determinístico e barato, mas é uma heurística — páginas podem sobrar ou faltar espaço.
- Duas páginas por abertura a partir de 960px; uma página abaixo disso.
- Virada de página: a folha é renderizada em 3 segmentos aninhados (`preserve-3d`), animando só `transform`/`opacity`. O fim é detectado por `animationend`, com `setTimeout` de segurança (`--turn-ms`: 680ms desktop / 500ms mobile, +90ms).
- O grid do livro usa `minmax(0, 1fr)`: com `1fr` puro a coluna crescia até o min-content (cabeçalho `nowrap`, blocos de código) e cortava o texto no celular. Há teste E2E de regressão.

## 4. Performance e ciclo de vida

- **Listeners nativos condicionais:** `scroll` só existe no Leitor em modo Documentação; `mousemove` só com a Régua de Foco ligada. Ambos ficam fora do Angular (em modo zoneless, um `@HostListener` agenda render a cada evento).
- **Rolagem coalescida:** a medição do bloco visível roda no máximo uma vez por frame (`requestAnimationFrame`).
- **Persistência com debounce:** o progresso é gravado 400ms após a última mudança e forçado em `pagehide`/`visibilitychange` (mais confiáveis que `beforeunload` no mobile). Preferências, grifos e trilhas gravam imediatamente (mudam raramente).
- **Anotações:** `annotationsByBlockId` é um `Map` reconstruído em O(n) quando a lista muda e consultado em O(1) por bloco durante o render.
- **Timers:** todos os `setTimeout`/`setInterval`/`requestAnimationFrame` são rastreados e cancelados em `ngOnDestroy` (os pontuais via `later()`).

## 5. Persistência local

Chaves versionadas em `core/storage/local-store.ts`:

| Chave | Conteúdo |
| :--- | :--- |
| `lectio.v1.prefs` | `VisualPreferences` (sanitizado: enums desconhecidos → padrão, números limitados a `PREF_LIMITS`) |
| `lectio.v1.progress` | `Record<workId, ReadingProgressRecord>` (registros malformados descartados, `percent` limitado a 0–100) |
| `lectio.v1.annotations` | `AnnotationRecord[]` (só registros completos com tom conhecido) |
| `lectio.v1.trackSteps` | `Record<"trackId:ordem", true>` |

Ao mudar o formato persistido, incremente o sufixo (`v2`) e, se necessário, escreva uma migração.

## 6. Cópia de código

Três níveis: `navigator.clipboard.writeText` (contexto seguro) → `textarea` + `document.execCommand('copy')` → seleção automática do bloco com instrução de `Ctrl+C`.
