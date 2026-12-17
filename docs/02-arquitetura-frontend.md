# 02 — Arquitetura do Frontend

Angular 22 standalone, **zoneless**, Signals e OnPush em todos os componentes; TypeScript 6 com `strict`, `strictTemplates` e `noPropertyAccessFromIndexSignature`. As regras que mantêm esta estrutura estão em [07 — Regras de engenharia](07-regras-de-engenharia.md).

## 1. Camadas

```mermaid
flowchart TB
    subgraph features["features/ — telas e áreas"]
        direction LR
        shellF["shell"] --- hud["hud"] --- bubble["bubble"] --- home["home"] --- tracks["tracks"] --- reader["reader"] --- overlays["overlays"]
    end
    app["app.ts — shell (só composição)"] --> features
    features --> state["state/ — 15 stores + ReaderSession"]
    features --> shared["shared/ — ícone, código, eventos de input"]
    state --> core["core/ — modelos, regras puras, dados"]
    features --> core
```

| Pasta | Responsabilidade | Testes |
| :--- | :--- | :--- |
| `core/models` | Tipos por domínio, espelhando as tabelas do banco | — |
| `core/content` | `ContentSource`: contrato de onde vem o conteúdo | — |
| `core/data` | Acervo, glossário, paletas e trilhas **de demonstração** | integridade referencial |
| `core/preferences` | `PREF_LIMITS`, padrões, sanitização, Índice de Ergonomia | ✔ |
| `core/reader` | Paginação, plano da virada, progresso, anotações, busca | ✔ |
| `core/tracks`, `core/ergonomics` | Progresso de trilhas; relógio da pausa 20-20-20 | ✔ |
| `core/storage`, `core/platform` | `localStorage` tolerante a falha; área de transferência | ✔ |
| `state/` | Estado da aplicação em signals, um store por assunto | stores de livro e sessão |
| `features/` | Componentes por área | unidade (shell, texto, movimento e gesto da virada) + e2e + visual |
| `shared/` | Componentes apresentacionais sem estado do app | e2e + visual |

## 2. Árvore de componentes

```mermaid
flowchart LR
    App["lectio-root"] --> Atm["atmosphere"] & Ruler["focus-ruler"]
    App --> DHud["desktop-hud"] --> NavI["hud-nav-island"] & ReadI["hud-reading-island"] & Tray["hud-tray-island"]
    App --> MHud["mobile-hud"] & Dock["mobile-dock"]
    App --> Bubble["bubble-host"]
    Bubble --> Search["search-panel"] & Toc["toc-panel"] & Notebook["notebook-panel"] & Timer["timer-panel"] & Pause["pause-panel"] & Code["code-panel"] & Keys["shortcuts-panel"] & Ergo["ergonomics-panel"]
    Ergo --> Pal["palette-picker"] & Typo["typography-controls"] & Comfort["comfort-toggles"]
    App --> Home["home-view"] --> Hero["hero"] & Cont["continue-reading"] & ShelfC["shelf-controls"] & Shelf["bookshelf"] & Grid["catalog-grid"]
    App --> TracksV["tracks-view"] --> Card["track-card"]
    App --> Reader["reader-view"] --> Ctx["track-context-bar"] & Docs["docs-reader"] & Book["book-reader"]
    Docs --> Block["content-block"]
    Book --> Page["book-page"] & Turn["page-turn"] & BNav["book-nav"]
    Turn --> Page
    Page --> Block
    Block --> Inline["inline-text"] & Listing["code-listing"] & Toolbar["code-toolbar"]
    App --> Gloss["glossary-popup"] & Toast["toast"]
```

`KeyboardShortcuts` (serviço em `features/shell`) recebe o `keydown` da janela pelo `host` do `App` e traduz teclas em ações dos stores.

## 3. Estado: stores e orquestrador

Cada store é `@Injectable({ providedIn: 'root' })`, expõe `signal`/`computed` somente leitura e métodos de ação. Setas = "injeta".

```mermaid
flowchart LR
    Session(["ReaderSession<br/>orquestrador"]) --> Book & Nav & Prefs & Progress & Hud & Toast & Tracks

    Book["BookStore"] --> Nav & Prefs & Progress & Viewport
    Progress["ReadingProgressStore"] --> Library & Nav
    Annot["AnnotationsStore"] --> Nav
    Tracks["TracksStore"] --> Library & Nav
    Search["SearchStore"] --> Library & Nav
    Shelf["ShelfStore"] --> Library & Viewport
    Gloss["GlossaryStore"] --> Library
    Nav["NavigationStore"] --> Library
    Hud["HudStore"] --> Viewport
    Prefs["PreferencesStore"] --> Viewport
    Timer["BreakTimerStore"] --> Hud & Prefs & Toast
    CodeV["CodeViewStore"] --> Hud & Toast
    Library["LibraryStore"] --> Source[("CONTENT_SOURCE")]
    Viewport["ViewportStore"]
    Toast["ToastStore"]
```

O grafo não tem ciclos. `ReaderSession` existe porque abrir uma obra, trocar de tela ou de modo de leitura e seguir uma etapa de trilha seguem o mesmo roteiro: medir a posição atual antes de mudar (`checkpoint`), mudar a navegação e restaurar o ponto salvo do jeito do modo atual (rolagem ou abertura do livro). Nenhum store isolado deveria conhecer os outros seis.

### Abrir uma obra

```mermaid
sequenceDiagram
    actor L as Leitor
    participant UI as bookshelf / busca / trilha
    participant S as ReaderSession
    participant P as ReadingProgressStore
    participant N as NavigationStore
    participant B as BookStore
    participant D as DocsReader

    L->>UI: escolhe a obra
    UI->>S: openWork(id)
    S->>P: checkpoint() — mede a posição atual (probe do leitor)
    S->>N: workId.set(id), view.set('reader')
    alt Modo Livro Aberto
        S->>B: show(spreadIndex salvo)
    else Modo Documentação
        S->>N: scrollRequest = restore
        N-->>D: afterRenderEffect consome o pedido
        D->>D: rola até o bloco salvo (ou proporção)
    end
```

## 4. Livro Aberto

### Paginação

`buildBookPages` (`core/reader/pagination.ts`) distribui blocos inteiros em páginas por um **peso estimado** (tamanho do texto, tipo do bloco, abertura de seção) contra uma capacidade derivada de fonte, entrelinha e viewport. É determinístico e barato, sem medir o DOM, mas é heurística: página pode sobrar ou faltar. Duas páginas por abertura a partir de 960 px; uma abaixo disso.

### Virada de página

Três peças com uma responsabilidade cada:

| Peça | Responsabilidade |
| :--- | :--- |
| `core/reader/book-turn.ts` | **Plano**: quais páginas ficam por baixo e o que vai na frente e no verso da folha |
| `features/reader/book/page-turn-motion.ts` | **Movimento**: função pura `turnFrame(p)` → transformações e opacidades para o progresso `p ∈ [0, 1]` |
| `features/reader/book/page-turn.ts` | **Execução**: toca o movimento com a Web Animations API ou segue o dedo; avisa quando a folha pousa |

Plano da virada (duas páginas):

| Direção | Por baixo (esq. / dir.) | Frente da folha | Verso da folha |
| :--- | :--- | :--- | :--- |
| Avançar | atual.esq / próxima.dir | atual.dir | próxima.esq |
| Voltar | anterior.esq / atual.dir | atual.esq | anterior.dir |

O movimento usa só `transform` e `opacity` (compositor da GPU): a folha gira em torno da lombada e sobe até 14 px em direção ao leitor no meio do giro. A frente escurece ao ficar de perfil para a luz e o verso clareia ao deitar. Um reflexo junto à lombada sugere a curvatura do papel, e a folha projeta sombra na página revelada e na página onde vai pousar. Na página única (celular), a folha gira pela borda esquerda e esmaece ao sair. O esmaecimento fica num contêiner plano, porque `opacity` na folha 3D achataria o `preserve-3d` (ver [07 §6](07-regras-de-engenharia.md#6-css)).

Uma virada automática (botão, teclado, canto) dura 900 ms com duas páginas e 650 ms com uma, em `cubic-bezier(0.45, 0.05, 0.25, 1)`. Depois de um arraste, o trecho restante dura proporcionalmente à distância que falta, em ease-out.

```mermaid
stateDiagram-v2
    [*] --> Parado
    Parado --> Animando: botão, teclado ou canto
    Parado --> Parado: movimento reduzido — troca na hora
    Parado --> Arrastando: arraste horizontal reconhecido (≥ 10 px)
    Arrastando --> Assentando: soltar
    Assentando --> Parado: pousou → confirma a abertura
    Assentando --> Parado: voltou → abertura não muda
    Animando --> Parado: pousou → confirma a abertura
    Animando --> Animando: nova virada → conclui a atual na hora e começa a próxima
```

- A abertura só muda (e o progresso só é gravado) quando a folha **pousa**. Enquanto isso, `BookStore.target` já mostra o destino no contador e nos pontos.
- O arraste conclui se passar de 40% da virada ou se o dedo "arremessar" a folha (≥ 1,2 viradas/s nos últimos 90 ms). Com mouse, só começa nas bordas externas (22% de cada lado), para não atrapalhar a seleção de texto. `touch-action: pan-y` mantém a rolagem vertical nativa.
- No celular e no tablet, a barra Anterior/Próxima gruda logo acima do dock.

```mermaid
sequenceDiagram
    actor L as Leitor
    participant R as BookReader
    participant T as PageDragTracker
    participant B as BookStore
    participant P as PageTurn

    L->>R: pointerdown na borda
    L->>R: pointermove
    R->>T: move(x, y, t)
    T-->>R: direção 'next', progresso 0,08
    R->>B: beginDrag('next')
    B-->>P: turn (interativo)
    loop cada quadro (rAF)
        R->>P: drag { progresso }
        P->>P: aplica turnFrame(progresso)
    end
    L->>R: pointerup
    R->>T: release(t)
    T-->>R: { progresso 0,55, conclui: sim }
    R->>P: drag { solto, conclui }
    P->>P: anima de 0,55 até 1
    P-->>R: settled { completed: true }
    R->>B: settle(id, true) → confirma abertura e grava progresso
```

## 5. HUD e bolhas

- **Desktop (≥ 1024 px):** três ilhas flutuantes de 48 px (padding 4 px, raio 16 px; controles de 40 px com raio 12 px, `R_interno = R_externo − padding`).
  - Esquerda: marca, navegação Estante | Trilhas | Leitor e Sumário.
  - Centro: busca (`Ctrl+K`) ou, no leitor, obra atual, Docs/Livro, anel de progresso e timer 20-20-20.
  - Direita: Grifos, Ergonomia, Modo Foco, Atalhos.
- **< 1024 px:** pílula superior de 48 px (`env(safe-area-inset-top)`) e **dock inferior** de 56 px (`env(safe-area-inset-bottom)`).
- **Bolhas** (busca, sumário, ergonomia, grifos, timer, código expandido, atalhos) abrem ancoradas à ilha de origem. Fechadas recebem `inert`; ao fechar, o foco volta ao botão de origem (`HudStore` guarda o gatilho).
- **Glossário** é o único pop-up flutuante.

## 6. Performance e ciclo de vida

- **Listeners nativos só quando úteis:** `scroll` existe enquanto o `DocsReader` está montado; `mousemove` enquanto a Régua de Foco está ligada no leitor; `pointermove` só durante um gesto de arraste. Todos passivos e coalescidos em um por quadro (`requestAnimationFrame`); fora do Angular, porque em modo zoneless cada evento de `host` agendaria uma renderização.
- **Persistência com debounce:** o progresso é gravado 400 ms após a última mudança e forçado em `pagehide`/`visibilitychange` (mais confiáveis que `beforeunload` no celular).
- **Anotações:** índice bloco → grifo (`Map`) reconstruído em O(n) quando a lista muda e consultado em O(1) no render.
- **Timers:** cada store e componente cancela os seus no `DestroyRef`.
- **Bundle:** 308 kB (78 kB transferidos). Orçamento: 400 kB aviso / 500 kB erro; CSS por componente 4 kB / 8 kB.

## 7. Persistência local

Chaves versionadas em `core/storage/local-store.ts`:

| Chave | Conteúdo |
| :--- | :--- |
| `lectio.v1.prefs` | `VisualPreferences` (enums desconhecidos → padrão, números limitados a `PREF_LIMITS`) |
| `lectio.v1.progress` | `Record<workId, ReadingProgressRecord>` (registros malformados descartados, `percent` 0–100) |
| `lectio.v1.annotations` | `AnnotationRecord[]` (só registros completos com tom conhecido) |
| `lectio.v1.trackSteps` | `Record<"trackId:ordem", true>` |

Ao mudar o formato persistido, incremente o sufixo (`v2`) e escreva a migração.

## 8. Cópia de código

Três níveis (`core/platform/clipboard.ts`): `navigator.clipboard.writeText` (contexto seguro) → `textarea` + `document.execCommand('copy')` → seleção automática do bloco com instrução de `Ctrl+C`.
