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
| `core/geometry` | Transformações afins 2D e recorte de polígonos (base da dobra da página) | ✔ |
| `core/tracks`, `core/ergonomics` | Progresso de trilhas; relógio da pausa 20-20-20 | ✔ |
| `core/storage`, `core/platform` | `localStorage` tolerante a falha, com migração entre versões; área de transferência | ✔ |
| `state/` | Estado da aplicação em signals, um store por assunto | stores de livro e sessão |
| `features/` | Componentes por área | unidade (shell, texto, geometria, luz, movimento e gesto da virada) + e2e + visual |
| `shared/` | Componentes apresentacionais sem estado do app | e2e + visual |
| `testing/` | Conteúdo sintético para testes (`buildWork`, `provideContent`); fora do build do app | — |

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
        S->>B: show(bloco salvo) — a abertura é calculada dele
    else Modo Documentação
        S->>N: scrollRequest = restore
        N-->>D: afterRenderEffect consome o pedido
        D->>D: rola até o bloco salvo (ou proporção)
    end
```

## 4. Livro Aberto

### Paginação

`buildBookPages` (`core/reader/pagination.ts`) distribui blocos inteiros em páginas por um **peso estimado** (tamanho do texto, tipo do bloco, abertura de seção) contra uma capacidade derivada de fonte, entrelinha e viewport. É determinístico e barato, sem medir o DOM, mas é heurística: página pode sobrar ou faltar. Duas páginas por abertura a partir de 960 px; uma abaixo disso.

### Ponto de leitura

A posição no livro é um **bloco**, não um número de abertura. O número muda sempre que a paginação muda (fonte, entrelinha, largura, girar o aparelho); o bloco não. Por isso o `BookStore` guarda o bloco (`anchor`) e deriva a abertura dele com um `computed`:

```mermaid
flowchart LR
    A["anchor<br/>{ obra, bloco }"] --> S["spread = computed<br/>abertura que contém o bloco"]
    P["pages = computed<br/>fonte · entrelinha · tela"] --> S
    S --> D["displayed<br/>páginas na tela"]
    T["virada concluída"] -->|"primeiro bloco da<br/>abertura de destino"| A
    R["restaurar / etapa de trilha"] -->|"lastBlockId / início da seção"| A
```

- Virar a página grava como ponto de leitura o primeiro bloco da abertura de destino, guardado quando a virada começa (`PageTurn.toBlockId`). Se a tela mudar no meio da virada, o leitor ainda chega ao trecho que viu chegar.
- O progresso salvo (`ReadingProgressRecord.lastBlockId`) vale nos dois modos: a Documentação rola até o bloco, e o Livro abre na abertura que o contém.
- Mudar a fonte e voltar ao tamanho anterior devolve exatamente a mesma abertura.

Histórico e testes em [10 — Diagnóstico de arquitetura, A-1](10-diagnostico-arquitetura.md#a-1--posição-de-leitura-presa-a-um-índice-).

### Virada de página

A folha **dobra como papel**, em vez de girar rígida em torno da lombada. O canto livre é puxado até um ponto P. A dobra é a mediatriz entre a posição original do canto e P. Tudo além da dobra é refletido por cima e mostra o verso. É o mesmo princípio de dobrar uma folha de verdade, e dá a diagonal do canto levantando, a página revelada aparecendo aos poucos e o verso deslizando sobre a página ao lado.

Peças, uma responsabilidade cada:

| Peça | Responsabilidade |
| :--- | :--- |
| `core/reader/book-turn.ts` | **Plano**: quais páginas ficam por baixo e o que vai na frente e no verso da folha |
| `core/geometry/affine.ts`, `polygon.ts` | **Álgebra**: transformações afins 2D (compor, inverter, refletir, `matrix()` do CSS); recorte de polígono por semiplano (`polygon()` do CSS) |
| `features/reader/book/page-fold.ts` | **Geometria da dobra**: canto P → reta da dobra, movimento do verso, polígono visível de cada face; o papel não estica |
| `features/reader/book/page-fold-shading.ts` | **Luz**: posição e intensidade das faixas de vinco, brilho e sombreado no verso e da sombra projetada na página revelada |
| `features/reader/book/page-turn-motion.ts` | **Movimento**: trajetória do canto no tempo (virada automática, assentar depois do arraste) e durações |
| `features/reader/book/page-fold-layers.ts` | **DOM**: acha as camadas e escreve, por quadro, só `transform`, `opacity` e `clip-path` |
| `features/reader/book/page-turn.ts` | **Orquestrador**: ciclo de vida da virada, relógio da animação e arraste; avisa quando a folha pousa |
| `features/reader/book/book-height-lock.ts` | **Altura**: trava a altura do livro na maior das quatro páginas enquanto a folha vira |

Plano da virada (duas páginas):

| Direção | Por baixo (esq. / dir.) | Frente da folha | Verso da folha |
| :--- | :--- | :--- | :--- |
| Avançar | atual.esq / próxima.dir | atual.dir | próxima.esq |
| Voltar | anterior.esq / atual.dir | atual.esq | anterior.dir |

Toda virada acontece num único **espaço da virada**: origem na lombada, folha deitada à direita, pousando à esquerda. Voltar é avançar com o tempo invertido, e por isso frente e verso trocam de papel (`foldFaces`). Na página única (celular), o "verso" é papel em branco com o texto da frente transparecendo espelhado, e a folha some pela borda esquerda como se desse a volta na lombada.

```mermaid
flowchart LR
    P["canto P<br/>(ponteiro ou trajetória)"] --> C["constrainCorner<br/>papel não estica"]
    C --> F["foldAt<br/>dobra = mediatriz(canto, P)"]
    F --> front["frente<br/>parada; clip-path até a dobra"]
    F --> flap["verso<br/>refletido pela dobra; clip-path"]
    F --> luz["luz<br/>faixas fixas movidas até a dobra"]
```

Camadas no DOM, de baixo para cima: sombra projetada → frente → sombra do verso → verso com a curvatura. Cada face recebe por quadro um `clip-path: polygon(...)` com o lado da lombada (a página cortada pela dobra). A frente não se move nem gira, então fica alinhada aos pixels e o texto continua nítido. Os gradientes de luz são fixos no CSS: por quadro, as faixas só se movem (`transform`) e esmaecem (`opacity`).

Quatro armadilhas encontradas ao medir, registradas na [regra de CSS](07-regras-de-engenharia.md#6-css). A regressão visual da virada congelada pega o borrão e o fio claro, e o e2e da virada pega a área de rolagem:

- **Contêiner girado de recorte** (`overflow: hidden` num `div` girado, com a frente girada de volta dentro): o navegador reamostra a camada, e o texto da página fica borrado e as bordas pontilhadas durante a virada. Por isso o recorte é por `clip-path` em cada face.
- **Gradientes recalculados a cada quadro** forçavam repintura. Agora são faixas fixas, movidas pelo compositor.
- **Elementos girados além do livro** estendiam a área de rolagem, que mudava a cada quadro: o documento inteiro era repintado e a barra de rolagem piscava. O `.turn-bounds` (`overflow: clip`) limita a virada, com folga acima do livro para a ponta da folha.
- **Fio claro na dobra:** duas bordas suavizadas exatamente na mesma reta deixam o fundo aparecer. As faixas de luz passam 2 px da dobra, por baixo do recorte.

Resultado medido (Chrome, CPU 4× mais lenta, duas viradas): no desktop, 2 quadros acima de 25 ms em ~190 (o mesmo da folha rígida anterior); no celular, 1.

**Movimento.** A virada automática (botão, teclado, canto) leva o canto de baixo em arco: ele sobe logo no começo (o canto "descola" e a dobra fica diagonal) e baixa até pousar, com a dobra já quase vertical. Um arco alto no meio faria a ponta da folha passar muito acima do livro. A virada dura 950 ms com duas páginas e 700 ms com uma, em `cubic-bezier(0.45, 0.05, 0.25, 1)`. O relógio é uma animação WAAPI num elemento invisível, que dá easing, pausa (os testes congelam o meio da virada) e o evento `finished`. A cada quadro, a posição do canto é lida e a dobra é recalculada. Depois de um arraste, o canto segue de onde o dedo o deixou, com duração proporcional ao que falta, em ease-out.

**Arraste.** O canto acompanha o ponteiro: arrastar na horizontal dá uma dobra vertical, e subir ou descer a mão inclina a dobra. Começar na metade de cima da página puxa o canto de cima. O papel não estica: o canto fica a no máximo uma largura de página da lombada e não passa para fora da própria borda.

**Altura.** As páginas têm alturas diferentes. Sem trava, o livro mudaria de tamanho no primeiro quadro, quando as páginas de baixo trocam. Durante a virada, a altura fica na da maior das quatro páginas. A medida soma o transbordo do conteúdo, porque o `scrollHeight` da folha não conta o que transborda só até o padding.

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
- O arraste conclui se passar de 40% da largura do livro ou se o dedo "arremessar" a folha (≥ 1,2 larguras/s nos últimos 90 ms). Com mouse, só começa nas bordas externas (22% de cada lado), para não atrapalhar a seleção de texto. `touch-action: pan-y` mantém a rolagem vertical nativa.
- No celular e no tablet, a barra Anterior/Próxima gruda logo acima do dock.

```mermaid
sequenceDiagram
    actor L as Leitor
    participant R as BookReader
    participant T as PageDragTracker
    participant B as BookStore
    participant P as PageTurn

    L->>R: pointerdown na borda (metade de baixo)
    L->>R: pointermove
    R->>T: move(x, y, t)
    T-->>R: direção 'next'
    R->>B: beginDrag('next')
    B-->>P: turn (interativo)
    loop cada quadro (rAF)
        R->>P: drag { dx, dy, canto de baixo }
        P->>P: canto = início + (dx, dy) → foldAt → camadas
    end
    L->>R: pointerup
    R->>T: release(t)
    T-->>R: { conclui: sim }
    R->>P: drag { solto, conclui }
    P->>P: canto segue de onde parou até pousar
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
- **Bundle:** 312 kB (80 kB transferidos). Orçamento: 400 kB aviso / 500 kB erro; CSS por componente 4 kB / 8 kB.

## 7. Persistência local

Chaves versionadas em `core/storage/local-store.ts`:

| Chave | Conteúdo |
| :--- | :--- |
| `lectio.v1.prefs` | `VisualPreferences` (enums desconhecidos → padrão, números limitados a `PREF_LIMITS`) |
| `lectio.v2.progress` | `Record<workId, ReadingProgressRecord>` (registros malformados descartados, campos extras removidos, `percent` 0–100). Migrada de `v1`, que ainda guardava `spreadIndex` |
| `lectio.v1.annotations` | `AnnotationRecord[]` (só registros completos com tom conhecido) |
| `lectio.v1.trackSteps` | `Record<"trackId:ordem", true>` |

Ao mudar o formato persistido, crie a chave da versão seguinte e registre a migração em `core/storage/storage-migrations.ts`. Ao não encontrar a chave atual, `readJson` lê a versão anterior (as migrações se encadeiam), converte, valida, grava a chave nova e só então apaga a antiga. Assim, os dados do leitor não se perdem quando o formato muda.

## 8. Cópia de código

Três níveis (`core/platform/clipboard.ts`): `navigator.clipboard.writeText` (contexto seguro) → `textarea` + `document.execCommand('copy')` → seleção automática do bloco com instrução de `Ctrl+C`.
