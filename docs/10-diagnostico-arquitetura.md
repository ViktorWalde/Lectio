# 10 — Diagnóstico de Arquitetura (17/dez/2026)

Segundo diagnóstico, feito depois da reorganização registrada em [06](06-diagnostico-2026-12.md). O foco são as costuras entre as peças: erros de arquitetura e princípios de engenharia que ainda não foram aplicados e que dá para aplicar com a stack atual. Os itens marcados como **defeito confirmado** foram reproduzidos com um teste antes de entrar aqui.

**O que já está bom:** as camadas são respeitadas e nenhuma feature importa outra; as regras puras estão em `core/` com testes; `ReaderSession` é um orquestrador coeso; o leitor mede a posição por "probes" registrados (o store não conhece os componentes); nenhum conteúdo é renderizado como HTML cru.

## Resumo

| # | Problema | Princípio não aplicado | Gravidade | Situação |
| :--- | :--- | :--- | :--- | :--- |
| A-1 | Posição no Livro guardada como número da abertura, não como trecho | Fonte única da verdade; não persistir dado derivado | Alta · defeito confirmado | ✅ Corrigido |
| A-2 | Não há rotas nem URL: tela, obra e seção vivem só na memória | Endereçabilidade; não reinventar o roteador | Alta | ✅ Corrigido |
| A-3 | O estado assume conteúdo síncrono e que "sempre há obra" | Projetar para a mudança já planejada; falhar cedo | Alta · bloqueia a Fase 3 | ✅ Corrigido |
| A-4 | Os stores deixam qualquer tela gravar seus signals | Encapsulamento | Média | ✅ Corrigido |
| A-5 | `core/` e `state/` usam DOM e `localStorage` diretamente | Inversão de dependência | Média | ✅ Corrigido |
| A-6 | Os tipos de conteúdo aceitam combinações inválidas | Estados inválidos irrepresentáveis | Média | Aberto |
| A-7 | Atalhos de teclado em duas fontes; a ajuda do app já divergiu | Fonte única da verdade | Média · defeito confirmado | ✅ Corrigido |
| A-8 | Modelo TS e SQL divergem; sem migrações | Contrato único; evolução versionada | Média | Parcial |
| A-9 | Testes presos ao acervo de demonstração; stores sem teste | Testes independentes dos dados reais | Baixa | Parcial |
| A-10 | O mesmo padrão repetido em vários arquivos | DRY | Baixa | Aberto |
| A-11 | Painéis, glossário e toast sem o comportamento acessível esperado | Acessibilidade por construção | Baixa | Aberto |
| A-12 | Tudo no bundle inicial; sem CSP | Carregar sob demanda; defesa em profundidade | Baixa | Parcial |
| A-13 | A paginação estima o espaço da página em vez de medir, e com outra fonte | Uma medida só para calcular e desenhar | Média · defeito confirmado | ✅ Corrigido |

## Alta

### A-1 · Posição de leitura presa a um índice ✅

**Problema.** O Livro Aberto guardava `spreadIndex`, o número da abertura. Esse número depende da fonte, da entrelinha e da largura da tela. O trecho real (`lastBlockId`) já era gravado, mas não era usado para voltar ao lugar.

**Evidência** (obra de 8 seções × 15 blocos, 1280×900 px):

| Cenário | Estava em | Foi para |
| :--- | :--- | :--- |
| Fonte 18 → 22 px | `s1-b11` | `s1-b7` |
| Girar o tablet, 1280 → 800 px | `s1-b11` | `s0-b13` (seção anterior) |
| Reabrir a obra em 400 px | `s1-b11` | `s0-b10` |
| Abrir etapa de trilha de outra obra | abertura 12 da obra A | virada animada da "abertura 12" da obra B até o destino |

**Correção.**

- O ponto de leitura do `BookStore` é um bloco (`anchor`), e a abertura é um `computed` dele na paginação atual. Mudar fonte ou largura repagina sem tirar o leitor do trecho, e voltar ao tamanho anterior devolve exatamente a mesma abertura.
- A virada guarda o bloco de destino (`toBlockId`): se a tela mudar no meio da virada, o leitor chega ao trecho que viu chegar.
- Restaurar usa `lastBlockId`. O registro do Livro é montado por `bookProgressRecord` (`core/reader/progress.ts`), uma função pura.
- Uma etapa de trilha de outra obra (ou vinda de outra tela) abre direto na seção, sem animação. Na mesma obra, a página continua virando.
- O leitor de Documentação deixou de depender do `BookStore`; antes, ele só o usava para calcular `spreadIndex`.
- `spreadIndex` saiu do modelo, do `localStorage` e do banco (`last_spread_index`, Query 5).

**Migração.** O progresso foi para a chave `lectio.v2.progress`. Na primeira leitura, `readJson` encontra a `v1`, converte com `progressV1toV2` (`core/storage/storage-migrations.ts`), grava a `v2` e só então apaga a `v1`. Nenhum leitor perde o lugar salvo. Se a `v1` estiver corrompida, ela é mantida e o app segue sem progresso. O mesmo mecanismo vale para as próximas mudanças de formato.

**Proteção.**

- `book-store.spec.ts`: fonte, giro, reabertura em outra largura e mudança de tela no meio da virada;
- `reader-session.spec.ts`: etapa de trilha de outra obra e da mesma obra;
- `local-store.spec.ts` e `storage-migrations.spec.ts`: a migração;
- `progress.spec.ts`: o registro do Livro.

Os cenários falham no código anterior e passam no novo. O CI verifica o banco com `db:check`.

### A-2 · Sem roteador ✅

**Problema.** `NavigationStore.view` e o mecanismo `ScrollRequest` faziam à mão o papel de um roteador, só que sem URL. Para um leitor de documentação oficial, isso quer dizer que não dava para compartilhar o link de uma seção, que o botão Voltar do navegador saía do app e que recarregar a página voltava para a estante.

**Correção.**

- `@angular/router` com `/`, `/trilhas`, `/ler/:obra`, `/ler/:obra/:secao` e `/ler/:obra/:secao#bloco`; endereço desconhecido volta para `/`. As duas formas do leitor são uma rota só (`readerMatcher`), então trocar de seção reaproveita o leitor montado.
- Toda ação de navegação (`ReaderSession`) vira uma URL. `ReaderRouting` reage à rota: mede a posição antes de sair e, ao chegar, atualiza a tela e manda `ReaderPlacement` posicionar o leitor. Links, Voltar e recarregar fazem o mesmo caminho que um clique.
- A URL acompanha a leitura: ao passar para outra seção, ela é substituída sem criar entrada no histórico.
- Recarregar na seção da posição salva volta ao bloco exato, não ao início da seção.
- Cada tela é carregada só quando aberta (ver A-12), e o título da aba é o da obra aberta.

**Diferenças do plano.** O plano citava `withComponentInputBinding` e `withInMemoryScrolling`. Nenhum dos dois entrou:

- A reação à rota precisa saber *por que* a URL mudou (salto pedido × acompanhamento da leitura), e isso não chega por input de componente.
- O leitor já faz a rolagem descontando a altura do HUD. A rolagem do roteador iria ao topo a cada troca de seção da URL.

**Defeito encontrado no caminho.** O teste ponta a ponta do Voltar mostrou que o navegador restaura sozinho a rolagem da entrada de destino antes de o app medir a posição. Sair do leitor pelo Voltar gravava o topo da obra como ponto de leitura (`cpp-b5` virava `cpp-b1`). O `app.config` agora desliga essa restauração (`history.scrollRestoration = 'manual'`), porque a rolagem é do app. O teste falha sem a correção e passa com ela.

**Proteção.**

- `reader-routing.spec.ts`: link de seção e de bloco, recarregar na seção salva, a URL acompanhando a leitura sem criar entradas no histórico, Voltar dentro da obra, obra e seção inexistentes, endereço desconhecido, medição antes de sair (e não a cada passo da URL), obra atual fora do leitor;
- `reader-session.spec.ts`: cada ação vira a URL certa e posiciona o leitor;
- `e2e/routing.spec.ts`, no desktop e no celular: link de seção e de bloco no navegador, a URL seguindo a rolagem, Voltar e Avançar preservando o trecho, obra inexistente;
- `e2e/smoke.spec.ts`: recarregar continua no leitor.

**Defeito achado ao preparar a publicação.** O link de uma seção abria a obra, mas a URL voltava para a seção anterior, e no desktop o título ficava sob o HUD (43 px do topo, com o HUD ocupando 80). Eram duas causas:

- o leitor considerava "bloco sendo lido" o último cujo topo passou da linha de leitura; com a seção posicionada no topo, essa linha cai no título, que não é bloco, e o último bloco acima dela é o fim da seção anterior;
- a rolagem até a seção acontecia antes de as fontes da web chegarem, e o texto acima encolhia 49 px depois.

Agora o bloco lido é o primeiro que ainda não terminou acima da linha (`DocsPosition.blockAtTop`), e o leitor se posiciona de novo quando as fontes chegam (detalhes abaixo). O teste `o link de uma seção abre a obra já nela` passou a exigir o título logo abaixo do HUD e a URL na seção pedida: falha sem a correção, no desktop e no celular, e passa com ela.

**Fontes lentas: duas tentativas até acertar.** A primeira correção fazia o leitor esperar `document.fonts.ready` antes de se posicionar. Isso abriu uma janela em que a página ainda estava no lugar errado:

- primeiro, a rolagem nessa espera era gravada, e quem voltava a uma obra e rolava perdia a posição salva (o topo da obra era gravado no lugar dela);
- a correção disso (ignorar a rolagem na espera) criou o oposto: quem rolava antes de as fontes chegarem era puxado de volta ao topo ou à posição salva, e a rolagem não era gravada. O CI mostrou isso como teste instável (`persists reading progress` falhou na primeira tentativa e passou na repetição, já com as fontes em cache).

A solução final não espera: o leitor se posiciona na hora, como antes, e, se as fontes do texto ainda estão carregando, posiciona de novo quando elas chegam, a menos que a página já tenha sido rolada; nesse caso vale onde a pessoa está. O estado das fontes é lido depois do primeiro posicionamento, porque é a medição do destino que calcula o layout e faz o navegador começar a baixar as fontes do texto (antes dela, `document.fonts.status` ainda diz `loaded`).

Os testes simulam fontes lentas (`simulateSlowFonts` em `e2e/support/app.ts`, que controla `ready` e `status`):

- `o link de uma seção abre a obra já nela`: sem o segundo posicionamento, o título fica a 43 px do topo, sob o HUD;
- `voltar a uma obra retoma onde parou, mesmo com as fontes demorando`: falhava com a primeira correção (a posição `cpp-b5` virava `cpp-b1`);
- `rolar antes de as fontes chegarem: o leitor fica onde a pessoa rolou`: falhava com a segunda (a página voltava a `scrollY = 0`).

**A janela de 160 ms.** Mesmo assim, o teste `persists reading progress` voltou a falhar uma vez no CI. Depois de posicionar, o leitor ignora a rolagem por 160 ms (`RESTORE_SETTLE_MS`), para não gravar o movimento que ele mesmo fez; uma rolagem de quem lê nesse intervalo nunca era gravada. A janela já existia antes da publicação (o teste novo falha também com o leitor de `1507da0`); o segundo posicionamento, quando as fontes chegam, abria uma segunda janela e tornava o caso mais provável. Agora, no fim da janela, se a página saiu de onde o leitor a deixou, a posição é gravada. O teste `rolar logo depois de a obra abrir também é gravado` rola no quadro seguinte ao da abertura: falhava em 6 de 6 execuções e passa.

### A-3 · Conteúdo síncrono por toda parte ✅

**Problema.** O [09](09-pipeline-de-conteudo.md) prevê carregar as obras sob demanda, mas o estado supunha que o acervo inteiro estava na memória:

- `NavigationStore` começava com `works[0].id`: com o acervo vazio, o app quebrava ao iniciar;
- `currentWork` voltava em silêncio para `works[0]` quando o id não existia, o que escondia erro de dado;
- `LibraryStore.topicCounts`, `TracksStore.tracks` e `SearchPanel.workCount` eram calculados uma vez só e ficariam desatualizados quando o conteúdo chegasse depois.

**Correção.**

- `ContentSource` entrega o manifesto (`loadCatalog`: `WorkSummary`, sem o texto, mais trilhas e glossário) e `loadWork(id)`, que rejeita com `WorkNotFoundError`. `staticContentSource` adapta um conteúdo completo: o acervo de demonstração, os testes ou um JSON gerado pelo pipeline.
- `LibraryStore` carrega o manifesto com `resource()`. Obras, temas, trilhas e contagens são `computed`, então acompanham o conteúdo quando ele chega.
- `NavigationStore.currentWork` é um `resource()` do `workId`, do tipo `Work | undefined`. `workStatus` distingue carregando, pronto, não encontrada e erro. O leitor mostra cada caso, com "tentar de novo" e "ir para a estante"; a estante e as trilhas têm o mesmo tratamento para o manifesto. Esperas curtas não piscam: o aviso só surge depois de 300 ms.
- Saíram os padrões `works[0]`. Fora do leitor, sem obra aberta nesta visita, a obra atual é a última lida (caderno de grifos, busca no texto, botão Leitor). Sem histórico, o "Continuar" e o botão Leitor sugerem a primeira obra da estante: é escolha da interface (`ReadingProgressStore.resumeWork`), não um valor escondido no estado.
- O acervo de demonstração saiu do bundle inicial para um chunk carregado por `import()`, pelo mesmo caminho assíncrono que a fonte real terá.

**Proteção.**

- `static-source.spec.ts`: o manifesto não leva o texto, a obra vem sob demanda, uma obra inexistente é rejeitada e o carregamento é preguiçoso, único e repetido depois de uma falha;
- `app.spec.ts`: o shell com a configuração real (rotas, telas sob demanda, acervo assíncrono), incluindo "obra não encontrada".

## Média

### A-4 · Signals graváveis por fora ✅

**Problema.** A [02 §3](02-arquitetura-frontend.md#3-estado-stores-e-orquestrador) dizia que os stores expõem signals somente leitura, mas 32 signals, em 14 stores, ficavam graváveis por fora. Havia 10 escritas diretas vindas das telas (`docs-reader.ts` gravava `nav.sectionId` e `nav.scrollRequest`, `keyboard-shortcuts.ts` gravava `hud.focusMode`, e `shelf-controls`, `notebook-panel` e `tracks-view` gravavam filtros direto do template) e mais 12 de um store em outro (a maior parte em `ReaderPlacement`, sobre `NavigationStore`).

**Correção.**

- Cada signal de store é privado (`xState`) e sai por `x = xState.asReadonly()`, o formato que `NavigationStore.view` já usava desde A-2. Quem lê continua chamando `store.x()`.
- Quem precisa mudar chama um método com nome de intenção: `NavigationStore.selectWork` (trocar de obra zera a seção, regra que antes ficava em quem chamava), `setSection`, `requestScroll` e `clearScrollRequest`; `ShelfStore.setQuery`, `setFormat`, `setLayout`, `setTopic` e `toggleTopic`; `TracksStore.setMode` e `activate`; `AnnotationsStore.setToneFilter`; `HudStore.exitFocusMode`.
- `ViewportStore` não tem nenhum método de escrita: muda só quando a janela muda. Os testes redimensionam a janela do jsdom (`resizeWindow` em `testing/platform-fixtures.ts`) em vez de gravar a largura.

**Proteção.** Uma regra de ESLint (`no-restricted-syntax` em `state/`) acusa qualquer `signal(`, `linkedSignal(` ou `model(` que não seja `private`. Foi conferida plantando um signal público no `ToastStore`.

### A-5 · Plataforma acessada diretamente ✅

**Problema.** A [07 §2](07-regras-de-engenharia.md#2-camadas-e-fronteiras) proibia DOM em `core/`, mas o ESLint só barrava imports do Angular. Os casos:

- `core/platform/clipboard.ts` usava `document` e `navigator`;
- `core/storage/local-store.ts` usava `localStorage`;
- na camada de estado, `ViewportStore` e `ReadingProgressStore` escutavam `window` e `document`, `ReaderRouting` e `ReaderPlacement` chamavam `window.scrollTo`, `CodeViewStore` procurava um seletor do template (`pre[data-code-id]`) e `HudStore` guardava um `HTMLElement` para devolver o foco.

Com isso, o pipeline não conseguiria reaproveitar `core/` no Node, como o [09](09-pipeline-de-conteudo.md) planeja, e os stores só podiam ser testados com jsdom e o `localStorage` real.

**Correção.** Uma camada nova, `platform/`, adapta o navegador. Ela só importa `core/`.

| Adaptador | Substitui | Em teste |
| :--- | :--- | :--- |
| `KEY_VALUE_STORAGE` (`platform/storage.ts`, `InjectionToken`) | `globalThis.localStorage` dentro de `core/storage`; `readJson`/`writeJson` recebem o armazenamento como parâmetro | `provideMemoryStorage()` |
| `SystemClipboard` (`platform/clipboard.ts`) | `copyText` em `core/platform` | um falso que aceita ou recusa a cópia |
| `PageLifecycle` (`platform/page-lifecycle.ts`) | `pagehide` e `visibilitychange` no `ReadingProgressStore` | — |
| `ViewportStore` (movido para `platform/`) | `window.innerWidth`, `resize` e `matchMedia` em `state/` | `resizeWindow()` |
| `ViewportScroller` do Angular | `window.scrollTo` e `history.scrollRestoration` | o do `@angular/common` |

O que era do componente voltou para ele:

- **Cópia, plano C.** `CodeViewStore.copy(bloco, selectByHand)` recebe de quem mostra o código a função que seleciona o trecho na tela (`CodeListing.selectAll`). O seletor `pre[data-code-id]` e o input `codeId` saíram.
- **Foco.** `HudStore` guarda só "algo que recebe foco" (`{ focus(): void }`), tirado do `currentTarget` do clique, sem `instanceof HTMLElement`.

**Proteção.**

- `no-restricted-globals` em `core/` e `state/`: `window`, `document`, `navigator`, `localStorage`, `location`, `history`, `matchMedia`, `getComputedStyle`, `requestAnimationFrame`, `CSS`, `scrollTo` e afins. Tipos como `Event` continuam livres.
- `core/` não importa `platform/`; `platform/` não importa `state/`, `features/` nem `shared/`.
- Testes novos que só ficaram possíveis com os adaptadores: armazenamento bloqueado e cota excedida (`local-store.spec.ts`), plano C da cópia (`code-view-store.spec.ts`) e devolução do foco (`hud-store.spec.ts`).

### A-6 · Tipos que aceitam estados inválidos

- `ContentBlock` é um conjunto de campos opcionais: um bloco `code` sem `codeContent` compila, e `extractBlockText` decide pelo campo presente em vez do `type`.
- Os ids são `string` soltas, então trocar a ordem em `jumpToBlock(sectionId, blockId)` passa despercebido.
- Os modelos são mutáveis.

**Correção.** União discriminada por `type`, ids com tipo próprio (`WorkId`, `SectionId`, `BlockId`) e `readonly`. O normalizador do pipeline vai produzir esses dados, então o compilador passa a pegar os erros dele.

### A-7 · Atalhos com duas fontes ✅

**Problema.** O painel de ajuda (`core/data/shortcuts.ts`) não mostrava 6 atalhos que funcionavam em `features/shell/keyboard-shortcuts.ts`: `/`, `?`, `h`, `l`, `j` e `k`. O README tinha a lista completa, à mão: era uma terceira cópia.

**Correção.**

- **Uma tabela** (`core/shortcuts/shortcuts.ts`): para cada comando, as teclas, onde vale (qualquer tela, leitor, Livro Aberto ou Documentação), como aparece na ajuda e a descrição.
- **Casamento puro** (`core/shortcuts/shortcut-match.ts`): `shortcutFor(tecla, contexto)` decide o comando. A regra "tecla única não vale enquanto se digita nem com Ctrl/Alt" ficou num lugar só.
- **O tradutor** (`KeyboardShortcuts`) só liga cada comando à ação, num `Record<CommandId, (key: string) => void>`: comando novo na tabela sem ação não compila. A ação recebe a tecla porque um comando pode ter várias (`openPinned`, de `1` a `9`).
- **O painel "?"** desenha a mesma tabela. O README aponta para ele em vez de repetir a lista.

**Proteção.** `shortcut-match.spec.ts`: nenhuma tecla repetida no mesmo contexto, a regra dos campos de texto, a mesma tecla com papéis diferentes por modo (`k` rola na Documentação e não faz nada no Livro) e os 6 atalhos que faltavam na ajuda. As 2 imagens de referência do painel de atalhos (desktop e celular) foram atualizadas e revisadas; as outras 35 não mudaram.

### A-8 · Contrato TS ↔ SQL e migrações

Os modelos dizem "espelhar" o banco, mas divergem:

- grifos: 1 por bloco com cor, marcador e nota, contra linhas tipadas com início e fim do trecho;
- progresso: `scrollRatio` não existe no banco;
- ids: slugs contra UUID;
- conteúdo: blocos contra Markdown.

`CREATE TABLE IF NOT EXISTS` sem migrações ignora em silêncio as mudanças num volume de banco que já existe.

**Feito em A-1.** Migrações do `localStorage` (`core/storage/storage-migrations.ts`), em vez de trocar a chave e descartar os dados.

**Falta.** Migrações numeradas do banco ao iniciar a Fase 4, e um contrato único (esquema ou tipos gerados) entre o pipeline, o app e o banco.

### A-13 · Paginação e página com fontes diferentes ✅

**Problema.** `BookStore.pages` paginava com a fonte das preferências, mas a página desenha com a fonte limitada a 17 px (celular) ou 19 px. No desktop 1440×900, as obras de demonstração somavam 12 páginas com a preferência em 19 px e 15 com 26 px, com o texto desenhado em 19 px nos dois casos.

**O que a medição mostrou.** A correção prevista, paginar com a fonte desenhada, não bastava. Medido no navegador, o erro maior era da própria estimativa: na preferência padrão, o texto ocupava de 86% a 114% do espaço da página, conforme a tela. Acima de 100%, a página passa da moldura e o livro cresce. No celular, a fonte limitada escondia parte desse erro, e corrigir só a fonte faria celular, tablet e telas grandes transbordarem mais.

| Tela, preferência padrão (18 px) | Antes: texto ÷ espaço, em média | Antes: páginas além da moldura | Depois: páginas além da moldura |
| :--- | ---: | ---: | ---: |
| 1366×768 | 86% | 3 de 13 | 1 de 14 |
| 1440×900 | 93% | 4 de 12 | 1 de 14 |
| 1920×1080 | 102% | 4 de 11 | 1 de 14 |
| iPad mini | 114% | 6 de 11 | 3 de 15 |
| Pixel 7 (17 px desenhados) | 113% | 9 de 15 | 3 de 21 |
| iPhone SE (17 px desenhados) | 110% | 8 de 20 | 7 de 21 |

Totais das 6 obras de demonstração. Depois da correção, toda página além da moldura tem um bloco só, maior que a página (bloco não se parte). No desktop, a paginação é a mesma nas três larguras, e a partir de 19 px a preferência não muda mais as páginas.

**Correção.**

- **A paginação mede.** `BookMeasure` (`features/reader/book/book-measure.ts`) é um molde invisível dentro do leitor. Ele desenha uma página vazia, que dá a altura útil do texto, e a obra inteira numa coluna corrida, que dá a altura de cada bloco. Usa as mesmas peças (`BookPageView`) e a mesma geometria (`book-frame.css`) das páginas reais.
- **Montagem pela altura.** `packPages` (`core/reader/pagination.ts`) monta as páginas com essas alturas: blocos inteiros, na ordem, e a página fecha quando o próximo não cabe.
- **Quando mede de novo.** Quando a obra ou a tipografia mudam (`afterRenderEffect`), e quando o tamanho muda sem aviso (`ResizeObserver`: largura, fonte da web que termina de carregar, quebra de linha do código). Medida igual à anterior não repagina. O leitor fica no trecho porque a posição é o bloco (A-1).
- **Store próprio.** A paginação saiu do `BookStore` para o `BookPagination` (`state/book-pagination.ts`). A estimativa pelo tamanho do texto fica como reserva até a primeira medida e nos testes sem layout, agora com a fonte desenhada.

**Achados no caminho.**

- **Trava de altura da virada.** `book-height-lock.ts` media as páginas com `offsetHeight` e `scrollHeight`, que arredondam. Quando um bloco grande esticava o livro a 593,14 px, a virada o encolhia para 593 px. Agora mede com fração e arredonda a trava para cima.
- **Bolinhas da barra.** Com páginas do tamanho certo, as obras ganharam aberturas no celular, e as bolinhas (uma por abertura) quebravam a barra de navegação em duas linhas. No iPhone SE, já quebravam antes, com 4. No celular fica só o contador; nas telas maiores, as bolinhas aparecem até 15 aberturas.

**Proteção.**

- `book-pagination.spec.ts`:
  - a estimativa usa a fonte desenhada (falha no código anterior: 42 páginas contra 26);
  - a medida real substitui a estimativa, e a de outra obra é ignorada;
  - uma medida nova repagina sem tirar o leitor do trecho.
- `page-measure.spec.ts` e `pagination.spec.ts`: montagem pela altura, bloco maior que a página e ruído de subpixel.
- `e2e/book-pagination.spec.ts`, no desktop e no celular, com fontes de 14, 18 e 26 px: percorre todas as aberturas e verifica que nenhuma página com mais de um bloco passa da moldura e que nenhuma fecha enquanto o primeiro item da seguinte caberia. Com a paginação antiga, falha nos 6 casos.
- As 8 imagens de referência do Livro foram atualizadas e revisadas. As outras 21 não mudaram.

**Falta.**

- Partir parágrafos longos entre páginas, como num livro impresso. Hoje um bloco que não cabe no fim da página deixa espaço em branco, e um bloco maior que a página estica o livro.
- Medir por seção nas obras muito grandes (Fase 3): hoje cada mudança mede a obra inteira, o que custa um layout dela.

## Baixa

- **A-9 · Testes.** Dos 15 stores, só o `BookStore` tem teste próprio (além do orquestrador `ReaderSession`). Ficam sem teste, por exemplo, a gravação com debounce do progresso, os temporizadores da pausa e os grifos, e a cobertura não é medida no CI. Os testes usam o acervo de demonstração, cujas obras são pequenas: no desktop, a maior tem 2 aberturas, e por isso A-1 nunca apareceu. Os testes ponta a ponta e visuais também dependem desse acervo, que sai na Fase 3.
  - **Feito em A-1:** `src/app/testing/content-fixtures.ts` (`buildWork`, `provideContent`) monta obras de qualquer tamanho.
  - **Feito em A-2:** `src/app/testing/routing-fixtures.ts` (`provideTestRouting`, `visit`, `goBack`) roda as rotas reais com histórico simulado, sem montar componentes. Os testes de `BookStore`, `ReaderSession` e das rotas não dependem mais do acervo de demonstração.
  - **Feito em A-13:** obras sintéticas de parágrafos curtos (`buildWork({ paragraphs: 'short' })`) e um teste ponta a ponta que confere a paginação no navegador.
  - **Feito em A-5:** testes de `HudStore` e `CodeViewStore`; os testes dos stores usam armazenamento em memória e janela redimensionada, sem o `localStorage` real.
  - **Falta:** testes dos demais stores e meta de cobertura para `core/` e `state/`.
- **A-10 · Duplicação.**
  - 4 stores gravam no armazenamento do mesmo jeito, e as preferências gravam a cada passo do controle deslizante;
  - o listener agrupado por quadro (rAF) aparece em 4 componentes;
  - `readingMode() === 'book_spread'` aparece em 5 lugares.

  Resolvem: um helper `persistedSignal` com debounce, um utilitário para o listener e um `computed` `isBookMode` no store.

- **A-11 · Acessibilidade.**
  - A bolha é `region`, sem prender o foco do teclado nem tratar o foco como num diálogo.
  - O glossário declara `role="dialog"`, mas não move o foco para si.
  - O toast cria a região `aria-live` junto com a mensagem, e muitos leitores de tela não anunciam.

  Resolvem: o módulo de acessibilidade do Angular CDK ou os elementos nativos `<dialog>`/popover, mais o axe no CI (já está no [roadmap](05-roadmap.md)).

- **A-12 · Carregamento e segurança.** Os 312 kB iniciais carregavam as 3 telas, os 8 painéis e o acervo de demonstração. Também não há CSP, e o app vai passar a exibir conteúdo de terceiros. Hoje tudo é renderizado por interpolação, o que é seguro; a CSP é defesa em profundidade.
  - **Feito em A-2 e A-3:** telas e acervo em chunks sob demanda (leitor 44 kB, estante 20 kB, acervo 18 kB, trilhas 9 kB). O bundle inicial foi a 331 kB (86 kB transferidos), porque agora inclui o roteador.
  - **Falta:** `@defer` nos 8 painéis da bolha e a CSP.

## Ordem sugerida

1. ~~A-1, com a migração do `localStorage`~~ ✅
2. ~~A-2 e A-3 juntos, antes do pipeline~~ ✅
3. ~~A-13~~ ✅ (virou paginação pela medida real)
4. ~~A-4, A-5 e A-7: mecânicos e verificáveis por lint~~ ✅
5. A-6 antes de escrever o normalizador do pipeline. O restante entra quando a área for mexida.
