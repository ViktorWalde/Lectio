# 02 — Arquitetura do Frontend

Angular 22 standalone, **zoneless**, Signals e OnPush em todos os componentes; TypeScript 6 com `strict`, `strictTemplates` e `noPropertyAccessFromIndexSignature`. As regras que mantêm esta estrutura estão em [07 — Regras de engenharia](07-regras-de-engenharia.md).

## 1. Camadas

```mermaid
flowchart TB
    subgraph features["features/ — telas e áreas"]
        direction LR
        shellF["shell"] --- hud["hud"] --- bubble["bubble"] --- home["home"] --- tracks["tracks"] --- reader["reader"] --- overlays["overlays"]
    end
    app["app.ts — shell (só composição)<br/>app.routes.ts — telas por URL"] --> features
    features --> state["state/ — 15 stores + 3 orquestradores da leitura"]
    features --> shared["shared/ — ícone, código, aviso de situação, eventos de input"]
    state --> core["core/ — modelos, regras puras, dados"]
    state --> platform["platform/ — adaptadores do navegador"]
    features --> platform
    shared --> platform
    platform --> core
    features --> core
```

| Pasta | Responsabilidade | Testes |
| :--- | :--- | :--- |
| `core/models` | Tipos por domínio, espelhando as tabelas do banco | — |
| `core/content` | `ContentSource` assíncrono (manifesto + obra sob demanda), `staticContentSource`, `publishedSource`, `combineSources`, manifesto gerado e licenças | ✔ |
| `core/navigation` | Endereços do app: `/`, `/trilhas`, `/ler/:obra/:secao#bloco` | ✔ |
| `core/data` | Acervo, glossário, paletas e trilhas **de demonstração** | integridade referencial |
| `core/preferences` | `PREF_LIMITS`, padrões, sanitização, Índice de Ergonomia | ✔ |
| `core/reader` | Paginação, plano da virada, progresso, anotações, busca | ✔ |
| `core/geometry` | Transformações afins 2D e recorte de polígonos (base da dobra da página) | ✔ |
| `core/tracks`, `core/ergonomics` | Progresso de trilhas; relógio da pausa 20-20-20 | ✔ |
| `core/storage` | Leitura e gravação JSON validadas, tolerantes a falha, com migração entre versões; recebem o armazenamento por parâmetro | ✔ |
| `core/shortcuts` | Tabela única dos atalhos de teclado e o casamento tecla → comando | ✔ |
| `platform/` | Adaptadores do navegador: armazenamento (`KEY_VALUE_STORAGE`), área de transferência, ciclo de vida da página, `ViewportStore`, tradutor nativo (`NATIVE_TRANSLATOR`) | por meio dos stores |
| `state/` | Estado da aplicação em signals, um store por assunto; a ponte URL ↔ leitura. Não toca o navegador | livro, paginação, sessão, rotas, HUD e código |
| `features/` | Componentes por área | unidade (shell, texto, geometria, luz, movimento e gesto da virada) + e2e + visual |
| `shared/` | Componentes apresentacionais sem estado do app | e2e + visual |
| `testing/` | Conteúdo sintético (`buildWork`, `provideContent`), roteador com histórico simulado (`provideTestRouting`, `visit`, `goBack`), armazenamento em memória (`provideMemoryStorage`) e janela redimensionável (`resizeWindow`); fora do build do app | — |

## 2. Árvore de componentes

```mermaid
flowchart LR
    App["lectio-root"] --> Atm["atmosphere"] & Ruler["focus-ruler"]
    App --> DHud["desktop-hud"] --> NavI["hud-nav-island"] & ReadI["hud-reading-island"] & Tray["hud-tray-island"]
    App --> MHud["mobile-hud"] & Dock["mobile-dock"]
    App --> Bubble["bubble-host"]
    Bubble --> Search["search-panel"] & Toc["toc-panel"] & Notebook["notebook-panel"] & Timer["timer-panel"] & Pause["pause-panel"] & Code["code-panel"] & Keys["shortcuts-panel"] & Ergo["ergonomics-panel"]
    Ergo --> Pal["palette-picker"] & Typo["typography-controls"] & Comfort["comfort-toggles"]
    App --> Outlet{{"router-outlet"}}
    Search --> Quick["quick-places"]
    Outlet -.->|"/"| Home["home-view"] --> Hero["hero"] & Quick & Cont["continue-reading"] & ShelfC["shelf-controls"] & Shelf["bookshelf"] & Grid["catalog-grid"] & Footer["home-footer"]
    Footer --> Backup["data-backup"]
    Outlet -.->|"/trilhas"| TracksV["tracks-view"] --> Card["track-card"]
    Outlet -.->|"/ler/…"| Reader["reader-view"] --> Ctx["track-context-bar"] & Docs["docs-reader"] & Book["book-reader"]
    Docs --> Block["content-block"]
    Book --> Page["book-page"] & Turn["page-turn"] & BNav["book-nav"] & Measure["book-measure"]
    Measure --> Page
    Turn --> Page
    Page --> Block
    Block --> Inline["inline-text"] & TextB["text-block"] & CodeB["code-block"] & Cards["cards-block"] & Quiz["quiz-block"]
    CodeB --> Listing["code-listing"] & Toolbar["code-toolbar"]
    Quiz --> Listing
    App --> Gloss["glossary-popup"] & Toast["toast"]
```

As três telas (linhas tracejadas) são carregadas só quando a rota é aberta. Enquanto o conteúdo não chega, cada uma mostra `status-note` (carregando, não encontrado, falhou).

`KeyboardShortcuts` (serviço em `features/shell`) recebe o `keydown` da janela pelo `host` do `App`. Qual tecla dispara qual comando, e onde, vem da tabela `core/shortcuts/shortcuts.ts`, a mesma que o painel "?" exibe; o serviço só liga cada comando à ação dos stores.

## 3. Estado: stores e orquestrador

Cada store é `@Injectable({ providedIn: 'root' })`. O signal fica privado (`xState`) e sai por `x = xState.asReadonly()`; quem quer mudar o estado chama um método de ação do store (`nav.setSection`, `shelf.toggleTopic`). O lint recusa signal público em `state/`. Setas = "injeta"; os adaptadores de `platform/` ficam fora do grafo.

```mermaid
flowchart LR
    Session(["ReaderSession<br/>ações"]) --> Router[["Router"]] & Nav & Prefs & Progress & Placement & Tracks
    Routing(["ReaderRouting<br/>URL ↔ leitura"]) --> Router & Nav & Progress & Placement & Hud
    Placement(["ReaderPlacement<br/>posiciona o leitor"]) --> Book & Nav & Prefs & Progress & Toast & Quick

    Book["BookStore"] --> Pagination & Nav & Prefs & Progress & Viewport
    Pagination["BookPagination"] --> Nav & Prefs & Viewport
    Progress["ReadingProgressStore"] --> Library & Nav
    BackupS(["DataBackup<br/>backup"]) --> Prefs & Progress & Annot & Tracks & Quick
    Annot["AnnotationsStore"] --> Nav
    Quick["QuickAccessStore"] --> Library
    Tracks["TracksStore"] --> Library & Nav
    Search["SearchStore"] --> Library & Nav
    Shelf["ShelfStore"] --> Library & Viewport
    Gloss["GlossaryStore"] --> Library
    Nav["NavigationStore"] --> Library
    Hud["HudStore"] --> Viewport
    Prefs["PreferencesStore"] --> Viewport
    Timer["BreakTimerStore"] --> Hud & Prefs & Toast
    CodeV["CodeViewStore"] --> Hud & Toast
    RT["ReaderTranslation<br/>ícone de idioma"] --> BT & Nav & RE & Toast
    RE["ReaderEditions"] --> Nav & Progress & Toast
    BT["BrowserTranslator"] --> Nav
    Library["LibraryStore"] --> Source[("CONTENT_SOURCE")]
    Viewport["ViewportStore<br/>(platform/)"]
    Toast["ToastStore"]
```

O grafo não tem ciclos. Abrir uma obra, trocar de tela, seguir uma etapa de trilha ou voltar com o navegador seguem o mesmo roteiro: medir a posição atual antes de mudar (`checkpoint`), mudar a navegação e posicionar o leitor do jeito do modo atual (rolagem ou abertura do livro). Três orquestradores dividem esse roteiro, e nenhum store isolado conhece os outros:

| Orquestrador | Papel |
| :--- | :--- |
| `ReaderSession` | **Ações** chamadas pelas telas: trocar de tela, abrir obra, saltar para seção ou bloco, abrir um lugar do acesso rápido ou um trecho de outra obra, etapa de trilha, modo de leitura. Toda navegação vira uma URL |
| `ReaderRouting` | **Ponte URL ↔ leitura**: mede a posição antes de cada navegação, atualiza a tela quando ela termina e manda o leitor ao destino; quando o leitor muda de seção, substitui a URL |
| `ReaderPlacement` | **Posiciona** o leitor no destino (bloco, seção ou posição salva) assim que o texto da obra chega, e registra a seção nos recentes |

### Rotas e URL

A URL é a fonte da tela, da obra e da seção. Dá para compartilhar o link de uma seção, voltar com o botão do navegador e recarregar sem sair do trecho.

| Endereço | Tela |
| :--- | :--- |
| `/` | Estante |
| `/trilhas` | Trilhas guiadas |
| `/ler/:obra` | Leitor, na posição salva da obra |
| `/ler/:obra/:secao` | Leitor, na seção; se for a seção da posição salva, no bloco exato |
| `/ler/:obra/:secao#bloco` | Leitor, no bloco |
| qualquer outro | volta para `/` |

As duas formas do leitor são uma rota só (`readerMatcher`): trocar de seção ou de obra reaproveita o leitor montado.

- **Leitura → URL.** Quando o leitor passa para outra seção (rolando ou virando a página), `ReaderRouting` substitui a URL (`replaceUrl`), sem criar entrada no histórico. Essa navegação leva uma marca (`info`) para não voltar ao leitor como pedido de salto.
- **Chegar de fora × saltar dentro.** Um destino na obra que já está aberta vira a página ou rola com suavidade (`jump`). Vindo de outra tela ou obra, o leitor é posicionado direto, sem animação (`place`).
- **Rolagem é do app.** O roteador não rola a página (sem `withInMemoryScrolling`), porque o leitor desconta a altura do HUD e restaura a posição salva. O `app.config` também desliga a restauração de rolagem do navegador (`ViewportScroller.setHistoryScrollRestoration('manual')`). Com ela ligada, o Voltar rolava a página antes da medição final, e o ponto de leitura virava o topo da obra.
- **Obra atual fora do leitor.** A obra aberta continua sendo a atual na estante (caderno de grifos, busca no texto, botão Leitor). Antes de abrir alguma nesta visita, a atual é a última lida.

### Conteúdo assíncrono

`ContentSource` entrega o manifesto (`loadCatalog`: fichas das obras, sem o texto; trilhas; glossário) e cada obra quando ela é aberta (`loadWork`). `LibraryStore` carrega o manifesto com `resource()` na partida, e `NavigationStore.currentWork` é um `resource()` do `workId`. Não há obra padrão: enquanto o texto não chega, `currentWork` é `undefined`, e `workStatus` diz se está carregando, se a obra não existe (`missing`) ou se falhou (`error`). A fonte é a junção (`combineSources`) do acervo gerado pelo pipeline (`publishedSource`: `content/manifest.json` na partida, cada obra ao abrir, com `PublishedFiles`, de `platform/`, fazendo o `fetch` relativo ao `<base href>`) e do acervo de demonstração, num chunk à parte (`import()` preguiçoso). Uma obra de fonte aberta mostra os créditos na abertura (`WorkCredits`: autor, licença com link, versão e "Ver na fonte"), no cabeçalho do modo Documentação e logo abaixo do livro, e o aviso completo da licença no fim ([11 §8](11-politica-de-conteudo.md#8-créditos-no-app)).

### Links, partes recolhíveis e o guia

- **Links.** Um segmento com `link` vira link no texto (`inline-text`). Para um trecho do acervo, é um `RouterLink` para `/ler/:obra/:secao#bloco`, e a chegada segue as regras acima (salto suave na mesma obra, posicionamento direto vindo de outra); o endereço é o de verdade, então abrir em outra aba também funciona. Para fora, `target="_blank"` com `rel="noopener"` e uma seta ↗. Os cartões das apresentações (`cards-block`) e o "Rever o assunto" dos exercícios usam o mesmo caminho.
- **Partes recolhíveis** (só no modo Documentação). Cada subtítulo abre uma parte, até o próximo de nível igual ou maior (`core/reader/folds.ts`). `SectionFolds`, provido pelo `DocsReader`, guarda os subtítulos fechados; os que vêm com `collapsed` (referências à norma, relatórios de defeito) começam fechados, e trocar de obra volta a esse estado. O subtítulo vira um botão com `aria-expanded`, sem links dentro, e os blocos de uma parte fechada não são desenhados. Um pedido de rolagem para um bloco escondido (link, posição salva) abre a parte primeiro: o `afterRenderEffect` que atende os pedidos lê `hidden`, então abrir a parte redesenha e traz o pedido de volta. No Livro Aberto tudo aparece.
- **Executar.** `code-block` mostra "Executar ↗" no exemplo marcado `runnable` cuja linguagem tem compilador configurado (C: x86-64 gcc 16.2, id `cg162`). O link é `https://godbolt.org/clientstate/<estado em base64 de URL>`, montado por `core/reader/compiler-explorer.ts` com o código dentro: nada sai do app antes do toque.
- **Exercícios.** `quiz-block` guarda a escolha só no componente (nada é gravado); depois da escolha, mostra a certa, a explicação e o link para rever. No Livro Aberto, a explicação já ocupa o espaço, escondida (`visibility: hidden`), porque a página foi medida com ela.
- **Séries na estante.** `ShelfStore.groups` junta os volumes de uma série (`groupBySeries`), em ordem, sob o nome dela; as obras avulsas vêm depois. A capa diz "Volume 2 de 8".
- **Idioma e tradução.** O artigo declara o idioma da edição na tela (`lang`), e o código vai com `translate="no"` (`code-listing`, `inline-text`): o tradutor do próprio navegador sabe de onde traduz e não mexe no código. O texto da interface dentro do artigo (o aviso do topo, os rótulos dos créditos, os botões do código, a barra de grifo e as respostas dos exercícios) leva `lang="pt-BR"`, para o leitor de tela não ler o português com a pronúncia da edição em inglês. Seção com `language` próprio não passa pelo ícone de tradução ([§ 9](#9-edições-e-tradutor-nativo-do-navegador)). No resto, a frase é traduzida inteira e os links voltam ao lugar (`relink`): o texto de cada link é traduzido sozinho e procurado na frase traduzida; o que não aparece fica sem link só na tradução.

### Abrir uma obra

```mermaid
sequenceDiagram
    actor L as Leitor
    participant UI as bookshelf / busca / trilha
    participant S as ReaderSession
    participant R as Router
    participant RR as ReaderRouting
    participant RP as ReaderPlacement
    participant N as NavigationStore
    participant B as BookStore
    participant D as DocsReader

    L->>UI: escolhe a obra
    UI->>S: openWork(id)
    S->>R: navigate /ler/:obra
    R->>RR: NavigationStart
    RR->>RR: checkpoint() — mede a posição atual (probe do leitor)
    R->>RR: NavigationEnd
    RR->>N: showView('reader')
    RR->>RP: open({ obra }, 'place')
    RP->>N: workId.set(id)
    N-->>N: resource carrega o texto
    N-->>RP: currentWork pronto (effect)
    alt Modo Livro Aberto
        RP->>B: show(bloco salvo) — a abertura é calculada dele
    else Modo Documentação
        RP->>N: scrollRequest = restore
        N-->>D: afterRenderEffect consome o pedido
        D->>D: rola até o bloco salvo (ou proporção)
    end
    N-->>RR: sectionId mudou (effect)
    RR->>R: navigate /ler/:obra/:secao (replaceUrl)
```

### Acesso rápido

Três atalhos para voltar a um trecho sem passar pela estante inteira:

- **Fixados.** No Sumário, a estrela fixa uma seção, e "Fixar obra" fixa a obra (que abre onde o leitor parou). São até 9, um por tecla: `1` a `9` abrem o fixado de mesmo número em qualquer tela. Um fixado novo entra no fim, para a tecla dos outros não mudar.
- **Recentes.** As 8 últimas seções a que o leitor chegou, sem repetição. `ReaderPlacement` registra a visita ao posicionar o leitor, seja qual for o caminho (link, sumário, busca, trilha, Voltar).
- **Onde aparecem.** Na estante, entre a apresentação e "Continuar Lendo", com o botão de desafixar; na busca (`Ctrl+K`) com o campo vazio, antes da lista de obras. Sem fixados nem recentes, a seção some.
- **Caderno de todas as obras.** O caderno de grifos mostra a obra aberta, todas as obras (do grifo mais novo ao mais antigo, com o nome da obra) ou uma obra escolhida. "Ir ao trecho" abre a outra obra direto no bloco (`ReaderSession.openBlock`).

As regras ficam em `core/quick-access/quick-access.ts` (funções puras, com validação do que foi gravado), o estado em `QuickAccessStore`, e a tela em `features/quick-access/quick-places`, usada pela estante e pela busca. Fixados e recentes guardam os títulos, para aparecer sem carregar o texto da obra. Lugares de obras que saíram do acervo ficam gravados, mas não aparecem.

## 4. Livro Aberto

### Paginação

As páginas saem da **medida real**. Dentro do leitor, um molde invisível (`BookMeasure`) desenha a obra inteira numa coluna corrida, com as mesmas peças (`BookPageView`), a mesma fonte e a mesma largura das páginas reais, e mede a altura de cada bloco. Ao lado, desenha uma página vazia, que dá a altura útil do texto. Com essas medidas, `packPages` (`core/reader/pagination.ts`) monta as páginas no `BookPagination`.

```mermaid
flowchart LR
    W["obra aberta"] --> G["galley<br/>coluna corrida"]
    G --> M["BookMeasure<br/>molde invisível"]
    M -->|"altura útil e<br/>altura de cada bloco"| P["pages<br/>packPages"]
    E["estimativa pelo texto<br/>até a 1ª medida"] -.-> P
    P --> B["BookStore<br/>abertura e viradas"]
```

- **Regras da montagem.** Blocos inteiros, na ordem; a página fecha quando o próximo bloco não cabe. Um bloco maior que a página (código longo no celular) fica sozinho e estica o livro: bloco não se parte. Um subtítulo não fica sozinho no pé da página: desce com o bloco que ele abre, se os dois cabem juntos.
- **Uma geometria só.** A largura e a altura da página vêm de `book-frame.css`, usado pelo livro e pelo molde. Se divergirem, a paginação erra.
- **Quando mede de novo.** Quando a obra ou a tipografia mudam (`afterRenderEffect`) e quando o tamanho muda sem aviso (`ResizeObserver`: largura da tela, fonte da web que termina de carregar, quebra de linha do código). Medida igual à anterior não repagina.
- **Estimativa de reserva.** Antes da primeira medida, e nos testes sem layout (jsdom), vale `buildBookPages`, que estima pelo tamanho do texto com a fonte desenhada na página.
- **Fonte da página.** O livro desenha no máximo 19 px (17 px no celular), porque a página é mais estreita que a coluna da Documentação.
- Duas páginas por abertura a partir de 960 px; uma abaixo disso. No celular, a barra mostra só o contador; nas telas maiores, também uma bolinha por abertura, até 15.

Histórico e medições em [10 — Diagnóstico de arquitetura, A-13](10-diagnostico-arquitetura.md#a-13--paginação-e-página-com-fontes-diferentes-).

### Ponto de leitura

A posição no livro é um **bloco**, não um número de abertura. O número muda sempre que a paginação muda (fonte, entrelinha, largura, girar o aparelho); o bloco não. Por isso o `BookStore` guarda o bloco (`anchor`) e deriva a abertura dele com um `computed`:

```mermaid
flowchart LR
    A["anchor<br/>{ obra, bloco }"] --> S["spread = computed<br/>abertura que contém o bloco"]
    P["pages = computed<br/>medida real da página"] --> S
    S --> D["displayed<br/>páginas na tela"]
    T["virada concluída"] -->|"bloco de destino"| A
    R["restaurar / etapa de trilha"] -->|"lastBlockId / início da seção"| A
```

- Virar a página grava como ponto de leitura o primeiro bloco da abertura de destino; saltar a um trecho (sumário, busca, caderno, Voltar) grava o próprio bloco pedido. O destino é guardado quando a virada começa (`PageTurn.toBlockId`): se a tela mudar no meio da virada, o leitor ainda chega ao trecho que viu chegar.
- A seção atual (e a da URL) é a do bloco do ponto de leitura, não a do primeiro item da abertura, que pode ser o fim da seção anterior.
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
| `features/reader/book/book-height-lock.ts` | **Altura**: trava a altura do livro na maior das quatro páginas enquanto a folha vira (com fração, arredondada para cima: a trava nunca encolhe o livro) |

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
- **Bolhas** (busca, sumário, ergonomia, grifos, timer, código expandido, atalhos) abrem ancoradas à ilha de origem. Fechadas recebem `inert`; ao fechar, o foco volta ao botão de origem (`HudStore` guarda o `currentTarget` do clique como "algo que recebe foco", sem tipo do DOM).
- **Glossário** é o único pop-up flutuante. Fecha pelo ✕, pelo Esc ou sozinho 10 s depois de abrir (`GLOSSARY_VISIBLE_MS`). Com o ponteiro em cima ou o foco do teclado dentro dele, a contagem para e depois continua de onde parou; uma barra fina embaixo mostra o tempo que falta (escondida com movimento reduzido). Abrir outro termo recomeça a contagem.

## 6. Performance e ciclo de vida

- **Listeners nativos só quando úteis:** `scroll` existe enquanto o `DocsReader` está montado; `mousemove` enquanto a Régua de Foco está ligada no leitor; `pointermove` só durante um gesto de arraste. Todos passivos e coalescidos em um por quadro (`requestAnimationFrame`); fora do Angular, porque em modo zoneless cada evento de `host` agendaria uma renderização.
- **Persistência com debounce:** o progresso é gravado 400 ms após a última mudança e forçado quando a página some (`PageLifecycle.onHide`: `pagehide`/`visibilitychange`, mais confiáveis que `beforeunload` no celular).
- **Anotações:** índice bloco → grifo (`Map`) reconstruído em O(n) quando a lista muda e consultado em O(1) no render.
- **Timers:** cada store e componente cancela os seus no `DestroyRef`.
- **Obra grande no modo Documentação:** cada `.doc-section` tem `content-visibility: auto`, e o navegador só desenha as seções perto da tela; as outras ocupam uma altura estimada (1.600 px, ou a última medida). A linguagem C inteira (4.418 blocos, num arquivo só) abria em 2,2 s num celular simulado com o processador 4× mais lento, contra 5,1 s sem isso; dividida em volumes, o maior (1.365 blocos) abre em 2,1 s com o build de produção e a rede 4G ([09 §4](09-pipeline-de-conteudo.md#4-piloto-linguagem-c-do-cppreference)). Quatro cuidados acompanham a estimativa: (1) antes de rolar até um trecho, `DocsPosition` desenha a seção dele e as de cima até uma tela e meia, para a medida não mudar depois de rolar, e um salto de mais de duas telas vai direto, mesmo quando pedido suave (no caminho, as seções que entram na tela assumiriam a altura real e o destino calculado ficaria fora do lugar: um cartão da apresentação parava páginas antes do destino); (2) o ponto de leitura procura primeiro a seção e só depois os blocos dela, sem obrigar o navegador a desenhar seções longe da tela; (3) quando uma seção acima da leitura é desenhada e muda de altura, o Chrome e o Firefox compensam a rolagem sozinhos (*scroll anchoring*), e onde o navegador não faz isso (Safari) `keepReadingPlace` compensa por um `ResizeObserver`; (4) as partes recolhidas não são desenhadas. Com o processador simulado e a compensação do navegador desligada, rolar para cima pulava até 12 mil px sem `keepReadingPlace` e 0 px com ele. A contenção impede que a margem do último bloco se junte à da seção, e as margens da seção e do rodapé descontam esses 14 px.
- **Bundle:** 381 kB iniciais (99 kB transferidos), com o roteador. Telas e acervo de demonstração ficam em chunks carregados sob demanda: leitor 72 kB, estante 32 kB, acervo de demonstração 18 kB, trilhas 9 kB. As obras geradas não entram no bundle: são arquivos de `public/content/`, um por volume. Orçamento: 400 kB aviso / 500 kB erro; CSS por componente 4 kB / 8 kB.

## 7. Persistência local

Chaves versionadas em `core/storage/local-store.ts`. O prefixo `lectio.` vem do nome anterior do app (Lectio) e é o começo de Lectiolume; trocá-lo só apagaria os dados salvos. O armazenamento chega pelo token `KEY_VALUE_STORAGE` (`platform/storage.ts`): o `localStorage` no navegador, `null` quando ele está bloqueado (o app segue só em memória) e um armazenamento em memória nos testes.

| Chave | Conteúdo |
| :--- | :--- |
| `lectio.v1.prefs` | `VisualPreferences` (enums desconhecidos → padrão, números limitados a `PREF_LIMITS`) |
| `lectio.v2.progress` | `Record<workId, ReadingProgressRecord>` (registros malformados descartados, campos extras removidos, `percent` 0–100). Migrada de `v1`, que ainda guardava `spreadIndex` |
| `lectio.v1.annotations` | `AnnotationRecord[]` (só registros completos com tom conhecido) |
| `lectio.v1.trackSteps` | `Record<"trackId:ordem", true>` |
| `lectio.v1.pins` | Fixados, na ordem das teclas: obra, seção (ou `null`), títulos e data. No máximo 9, sem repetição |
| `lectio.v1.recents` | Seções visitadas, da mais nova para a mais antiga, no mesmo formato. No máximo 8 |

**Quanto os dados duram.** Fechar a aba, o navegador ou o computador não apaga nada: na próxima visita, preferências, progresso, grifos, trilhas, fixados e recentes estão lá. Os limites são do próprio armazenamento local:

- vale para um navegador num aparelho; não há conta nem sincronização entre aparelhos;
- janela anônima ou privada apaga tudo ao fechar;
- "limpar dados de navegação" (cookies e dados de sites) apaga;
- no Safari (Mac, iPhone e iPad), o WebKit apaga o armazenamento de um site depois de 7 dias de uso do Safari sem visitá-lo ([WebKit, bug 211775](https://bugs.webkit.org/show_bug.cgi?id=211775));
- o armazenamento é por origem: no GitHub Pages, todos os sites de projeto da mesma conta (`<conta>.github.io/<repo>`) dividem a mesma origem, e o prefixo `lectio.` evita colisão com eles.

**Backup.** No rodapé da estante, "Exportar backup" baixa um arquivo `lectiolume-backup-AAAA-MM-DD.json` com tudo o que está acima, e "Importar backup" lê um desses arquivos. Antes de importar, o app mostra o que o arquivo traz ("Backup de 18/12/2026, 14:32: progresso em 3 obras, 5 grifos…") e pede confirmação.

- **Formato.** `{ format: "lectiolume-backup", version: 1, exportedAt, data }`, com `data` em seções: `preferences`, `progress`, `annotations`, `completedSteps`, `pins`, `recents`. A versão do arquivo é independente das chaves do armazenamento. Arquivo de versão mais nova é recusado com aviso; seção ausente fica como está.
- **Validação.** Cada seção passa pelas mesmas regras de leitura do armazenamento: registro malformado sai, o resto entra. Arquivos acima de 5 MB (o tamanho do armazenamento local) são recusados antes da leitura.
- **Importar junta, não substitui.** De cada obra e de cada grifo fica o registro mais recente (`updatedAt`); etapas concluídas somam; os fixados daqui mantêm a tecla e os do arquivo entram depois, até 9; recentes ficam os 8 mais novos dos dois lados. As preferências visuais não têm data e passam a ser as do arquivo. Num navegador vazio, isso é uma restauração exata.
- **Onde fica.** Regras puras em `core/backup/` (`backup.ts`: formato, validação, resumo; `backup-merge.ts`: junção). `DataBackup` (`state/`) tira a foto dos stores (medindo antes a posição de leitura) e entrega a cada um o resultado da junção pelo método `replaceAll`; o progresso é gravado na hora, sem esperar o debounce. O download passa por `FileDownload` (`platform/`).

Outros passos possíveis: pedir armazenamento persistente (`navigator.storage.persist()`, que protege da limpeza automática, mas não do Safari nem do usuário) ou, com a API do [roadmap](05-roadmap.md), sincronizar com uma conta.

Ao mudar o formato persistido, crie a chave da versão seguinte e registre a migração em `core/storage/storage-migrations.ts`. Ao não encontrar a chave atual, `readJson` lê a versão anterior (as migrações se encadeiam), converte, valida, grava a chave nova e só então apaga a antiga. Assim, os dados do leitor não se perdem quando o formato muda.

## 8. Código

**Coloração.** `CodeListing` colore os tokens (palavra-chave, tipo, função, texto, número, comentário, diretiva ou anotação) com `highlightCode` (`core/code/`), escolhendo a gramática pelo `language` do bloco: C, C++, Kotlin, Java, Python, shell e JavaScript/TypeScript. Linguagem desconhecida fica sem cor.

- É um colorizador simples, feito para ler melhor, não um analisador: reconhece palavras-chave e tipos por lista, nomes com maiúscula como tipos (C++, Kotlin, Java) e um nome seguido de `(` como função.
- Comentários e textos de várias linhas são cortados por linha, para a numeração continuar valendo; o texto de todas as linhas, juntado, é sempre o código original (teste em `highlight.spec.ts`).
- O template desenha cada token como `<span class="tk-…">`, sem `innerHTML`: nada do conteúdo vira HTML.
- As cores ficam em `tokens.css` (`--code-keyword`, `--code-type`…). O fundo do código é escuro em todas as paletas, e todas as cores têm contraste de pelo menos 5:1 com ele (o comentário, mais discreto, 5,4:1; as outras, 7:1 ou mais).
- Por que não uma biblioteca: o Prism é CommonJS e colore a página sozinho ao carregar; o highlight.js devolve HTML, que teria de entrar por `innerHTML` e quebra entre linhas; o Shiki é preciso, mas pesado para rodar no navegador. Quando a documentação oficial entrar ([09](09-pipeline-de-conteudo.md)), a ingestão pode gerar os tokens com uma gramática completa, e o app só os desenha.

**Cópia.** Três níveis: `navigator.clipboard.writeText` (contexto seguro) → `textarea` + `document.execCommand('copy')` (os dois em `SystemClipboard`, `platform/clipboard.ts`) → seleção automática do bloco, feita pelo componente que mostra o código (`CodeListing.selectAll`), com instrução de `Ctrl+C`.

## 9. Edições e tradutor nativo do navegador

**Edições.** Uma obra pode ter duas edições, a tradução e o original, com as mesmas seções e os mesmos ids de bloco ([11 §7](11-politica-de-conteudo.md#7-idiomas-no-app)). A ficha do manifesto lista as duas (`editions`, `WorkEdition`: idioma, tipo e arquivo). A obra abre na edição padrão (`language` e `file` da ficha), que hoje é a tradução em português.

- **Trocar.** O aviso do topo (`TranslationNote`) diz qual edição está aberta e tem "Ver original" e "Ver tradução". O botão chama `ReaderTranslation.toggle()`, que passa a `ReaderEditions.switch()`: ele salva a posição e chama `NavigationStore.chooseEdition()`. O idioma escolhido vale enquanto o app está aberto, também para o volume seguinte da série.
- **Carregar.** `NavigationStore` pede a `loadWork(id, idioma)` o arquivo da edição. Enquanto a nova não chega, a anterior fica na tela (`linkedSignal`): o leitor não some nem perde a rolagem. Se a nova não chega (rede, arquivo), a anterior continua: `editionFailed` acusa a falha, `ReaderEditions` volta a escolha para a edição da tela e avisa "Não foi possível abrir o original em inglês…", e um novo toque tenta de novo. Progresso, grifos, links de trecho e a posição do Livro usam o id do bloco e valem nas duas edições.
- **E o ícone.** Numa obra com edições, o ícone de tradução troca de edição em vez de chamar o tradutor do navegador.

**Tradutor nativo.** Camada 2 da [política de conteúdo](11-politica-de-conteudo.md#camada-2-tradutor-nativo-do-navegador-por-um-ícone-no-leitor): um ícone no leitor traduz a obra aberta para o outro idioma (pt-BR ⇄ inglês) com o tradutor embutido no navegador (Translator API), no próprio aparelho.

```mermaid
flowchart LR
    Icon["Ícone no HUD<br/>(computador e celular)"] -->|toggle| RT["ReaderTranslation<br/>(state/)"]
    RT -->|"obra com edições: switch"| RE["ReaderEditions<br/>(state/)"]
    RE -->|chooseEdition| Nav["NavigationStore"]
    RT -->|prepare| BT["BrowserTranslator<br/>(state/)"]
    BT -->|"availability · create"| NT["NATIVE_TRANSLATOR<br/>(platform/)"]
    RT -->|"translateSection<br/>(core/translation/)"| NT
    RT -->|displayedWork| Docs["Modo Documentação"]
    RT -->|displayedWork| Book["BookPagination<br/>(o molde mede de novo)"]
```

- **Onde aparece.** `NATIVE_TRANSLATOR` é `null` onde a API não existe (Safari, Firefox, iPhone) ou fora de contexto seguro. A consulta de disponibilidade tem limite de 3 s: o Chromium dos testes expõe a API, mas nunca responde, e sem resposta o ícone não aparece. O idioma de cada obra vem do campo `language` (`WorkMeta`).
- **Três stores.** `BrowserTranslator` cuida do tradutor do navegador: se ele existe para o idioma da obra, quanto do modelo já baixou e um tradutor pronto por par de idiomas (o modelo baixa uma vez e serve as obras seguintes). `ReaderEditions` cuida das edições publicadas (qual está na tela, a outra, a troca e a falha). `ReaderTranslation` é o ícone: troca de edição numa obra com edições e, nas outras, traduz a obra aberta e diz ao leitor o que desenhar.
- **Download no gesto.** Baixar o modelo exige um gesto de quem usa, então `toggle()` chama `prepare()`, e ele `create()`, direto do clique, antes de qualquer `await`. O ícone mostra o progresso em %.
- **O que traduz.** `core/translation/translate-work.ts` traduz título de seção e blocos, um por vez (o tradutor atende em fila), a seção aberta primeiro. Um parágrafo vai inteiro, para a frase sair natural, e os trechos mantidos (código no meio do texto e termos do glossário) são recolocados no lugar; se o tradutor mexer num deles, o parágrafo é traduzido pedaço por pedaço entre eles. Blocos de código não passam pelo tradutor, e células de tabela com cara de código também não. Um bloco que falha fica no original, e um aviso conta quantos.
- **Onde aparece o texto.** `displayedWork` troca só as seções já traduzidas, com os mesmos ids de bloco: progresso, grifos, links de trecho e a posição do Livro continuam valendo. O Modo Documentação e a paginação do Livro leem `displayedWork`; o molde do Livro mede o texto traduzido e repagina. Sumário, busca e título da obra ficam no idioma original. O realce de trecho (`mark`) de um parágrafo traduzido inteiro se perde.
- **Aviso.** `TranslationNote` mostra "Traduzido pelo navegador… Tradução automática: pode conter erros" e "Ver original", dentro do artigo no Modo Documentação e acima do livro no Livro Aberto.
- **Guardado na sessão.** As seções traduzidas ficam em memória por obra e idioma enquanto o app está aberto: desligar e religar não traduz de novo. Abrir outra obra no meio para a tradução, sem deixar sessão pela metade.
