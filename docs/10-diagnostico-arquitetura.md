# 10 — Diagnóstico de Arquitetura (17/dez/2026)

Segundo diagnóstico, feito depois da reorganização registrada em [06](06-diagnostico-2026-12.md). O foco são as costuras entre as peças: erros de arquitetura e princípios de engenharia que ainda não foram aplicados e que dá para aplicar com a stack atual. Os itens marcados como **defeito confirmado** foram reproduzidos com um teste antes de entrar aqui.

**O que já está bom:** as camadas são respeitadas e nenhuma feature importa outra; as regras puras estão em `core/` com testes; `ReaderSession` é um orquestrador coeso; o leitor mede a posição por "probes" registrados (o store não conhece os componentes); nenhum conteúdo é renderizado como HTML cru.

## Resumo

| # | Problema | Princípio não aplicado | Gravidade | Situação |
| :--- | :--- | :--- | :--- | :--- |
| A-1 | Posição no Livro guardada como número da abertura, não como trecho | Fonte única da verdade; não persistir dado derivado | Alta · defeito confirmado | ✅ Corrigido |
| A-2 | Não há rotas nem URL: tela, obra e seção vivem só na memória | Endereçabilidade; não reinventar o roteador | Alta | Aberto |
| A-3 | O estado assume conteúdo síncrono e que "sempre há obra" | Projetar para a mudança já planejada; falhar cedo | Alta · bloqueia a Fase 3 | Aberto |
| A-4 | Os stores deixam qualquer tela gravar seus signals | Encapsulamento | Média | Aberto |
| A-5 | `core/` e `state/` usam DOM e `localStorage` diretamente | Inversão de dependência | Média | Aberto |
| A-6 | Os tipos de conteúdo aceitam combinações inválidas | Estados inválidos irrepresentáveis | Média | Aberto |
| A-7 | Atalhos de teclado em duas fontes; a ajuda do app já divergiu | Fonte única da verdade | Média · defeito confirmado | Aberto |
| A-8 | Modelo TS e SQL divergem; sem migrações | Contrato único; evolução versionada | Média | Parcial |
| A-9 | Testes presos ao acervo de demonstração; stores sem teste | Testes independentes dos dados reais | Baixa | Parcial |
| A-10 | O mesmo padrão repetido em vários arquivos | DRY | Baixa | Aberto |
| A-11 | Painéis, glossário e toast sem o comportamento acessível esperado | Acessibilidade por construção | Baixa | Aberto |
| A-12 | Tudo no bundle inicial; sem CSP | Carregar sob demanda; defesa em profundidade | Baixa | Aberto |
| A-13 | A paginação usa uma fonte e a página desenha com outra | Uma medida só para calcular e desenhar | Média · defeito confirmado | Aberto |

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

### A-2 · Sem roteador

**Problema.** `NavigationStore.view` e o mecanismo `ScrollRequest` fazem à mão o papel de um roteador, só que sem URL.

**Consequência.** Para um leitor de documentação oficial:

- não dá para compartilhar o link de uma seção;
- o botão Voltar do navegador sai do app;
- recarregar a página volta para a estante.

**Correção.** `@angular/router` com rotas como `/`, `/trilhas` e `/ler/:obra/:secao#bloco`, `withComponentInputBinding` e `withInMemoryScrolling` (rolagem até âncoras). `ReaderSession` passa a reagir à rota em vez de guardar a tela. De quebra, cada tela é carregada só quando aberta (A-12).

### A-3 · Conteúdo síncrono por toda parte

**Problema.** O [09](09-pipeline-de-conteudo.md) prevê carregar as obras sob demanda, mas o estado supõe que o acervo inteiro já está na memória:

- `NavigationStore` começa com `works[0].id`: com o acervo vazio, o app quebra ao iniciar;
- `currentWork` volta em silêncio para `works[0]` quando o id não existe, o que esconde erro de dado;
- `LibraryStore.topicCounts`, `TracksStore.tracks` e `SearchPanel.workCount` são calculados uma vez só e ficariam desatualizados quando o conteúdo chegasse depois.

**Correção** (antes da Fase 3):

- `ContentSource` entrega um manifesto e um `loadWork(id)`;
- `LibraryStore` usa `resource()`;
- `currentWork` passa a ser `Work | undefined`, e o leitor ganha estados de carregamento e de erro;
- os valores padrão `works[0]` saem.

## Média

### A-4 · Signals graváveis por fora

A [02 §3](02-arquitetura-frontend.md#3-estado-stores-e-orquestrador) diz que os stores expõem signals somente leitura, mas todos ficam graváveis por fora. Há 9 escritas diretas vindas das telas: `docs-reader.ts` grava `nav.sectionId` e `nav.scrollRequest`, `keyboard-shortcuts.ts` grava `hud.focusMode`, e `shelf-controls` e `tracks-view` gravam filtros direto.

**Correção.** O signal fica privado, o store expõe `asReadonly()` e métodos de ação. O script de orçamento pode acusar `readonly x = signal(` público em `state/`.

### A-5 · Plataforma acessada diretamente

A [07 §2](07-regras-de-engenharia.md#2-camadas-e-fronteiras) proíbe DOM em `core/`, mas o ESLint só barra imports do Angular. Os casos:

- `core/platform/clipboard.ts` usa `document` e `navigator`;
- `core/storage/local-store.ts` usa `localStorage`;
- na camada de estado, `ReaderSession` chama `window.scrollTo`, `CodeViewStore` procura um seletor do template (`pre[data-code-id]`) e `HudStore` guarda um `HTMLElement` para devolver o foco.

**Consequência.** O pipeline não vai conseguir reaproveitar `core/` no Node, como o [09](09-pipeline-de-conteudo.md) planeja, e os stores só podem ser testados com jsdom e o `localStorage` real.

**Correção.**

- `no-restricted-globals` no ESLint para `core/` e `state/`;
- adaptadores injetáveis (`InjectionToken`) para armazenamento, rolagem e área de transferência, numa camada `platform/`;
- devolução de foco no componente.

### A-6 · Tipos que aceitam estados inválidos

- `ContentBlock` é um conjunto de campos opcionais: um bloco `code` sem `codeContent` compila, e `extractBlockText` decide pelo campo presente em vez do `type`.
- Os ids são `string` soltas, então trocar a ordem em `jumpToBlock(sectionId, blockId)` passa despercebido.
- Os modelos são mutáveis.

**Correção.** União discriminada por `type`, ids com tipo próprio (`WorkId`, `SectionId`, `BlockId`) e `readonly`. O normalizador do pipeline vai produzir esses dados, então o compilador passa a pegar os erros dele.

### A-7 · Atalhos com duas fontes

O painel de ajuda (`core/data/shortcuts.ts`) não mostra 6 atalhos que funcionam em `features/shell/keyboard-shortcuts.ts`: `/`, `?`, `h`, `l`, `j` e `k`. O README tem a lista completa, à mão: é uma terceira cópia.

**Correção.** Uma tabela única de comandos (teclas, descrição, quando vale, ação), da qual saem o tratamento do teclado e a ajuda.

### A-8 · Contrato TS ↔ SQL e migrações

Os modelos dizem "espelhar" o banco, mas divergem:

- grifos: 1 por bloco com cor, marcador e nota, contra linhas tipadas com início e fim do trecho;
- progresso: `scrollRatio` não existe no banco;
- ids: slugs contra UUID;
- conteúdo: blocos contra Markdown.

`CREATE TABLE IF NOT EXISTS` sem migrações ignora em silêncio as mudanças num volume de banco que já existe.

**Feito em A-1.** Migrações do `localStorage` (`core/storage/storage-migrations.ts`), em vez de trocar a chave e descartar os dados.

**Falta.** Migrações numeradas do banco ao iniciar a Fase 4, e um contrato único (esquema ou tipos gerados) entre o pipeline, o app e o banco.

### A-13 · Paginação e página com fontes diferentes

`BookStore.pages` pagina com a fonte das preferências, mas `BookStore.fontSizePx` desenha a página com a fonte limitada a 17 px (celular) ou 19 px. Com o texto desenhado sempre em 19 px, "Sistemas Embarcados" tem 3 páginas com a preferência em 19 px e 4 com 26 px.

**Consequência.** Acima do limite, cabe menos texto em cada página do que o espaço comporta: até ~27% a menos no desktop (19/26) e ~35% no celular (17/26).

**Correção.** Paginar com `fontSizePx()` do próprio `BookStore`.

## Baixa

- **A-9 · Testes.** Dos 15 stores, só o `BookStore` tem teste próprio (além do orquestrador `ReaderSession`). Ficam sem teste, por exemplo, a gravação com debounce do progresso, os temporizadores da pausa e os grifos, e a cobertura não é medida no CI. Os testes usam o acervo de demonstração, cujas obras são pequenas: no desktop, a maior tem 2 aberturas, e por isso A-1 nunca apareceu. Os testes ponta a ponta e visuais também dependem desse acervo, que sai na Fase 3.
  - **Feito em A-1:** `src/app/testing/content-fixtures.ts` (`buildWork`, `provideContent`) monta obras de qualquer tamanho.
  - **Falta:** testes dos stores e meta de cobertura para `core/` e `state/`.
- **A-10 · Duplicação.**
  - 4 stores gravam no `localStorage` do mesmo jeito, e as preferências gravam a cada passo do controle deslizante;
  - o listener agrupado por quadro (rAF) aparece em 4 componentes;
  - `readingMode() === 'book_spread'` aparece em 5 lugares.

  Resolvem: um helper `persistedSignal` com debounce, um utilitário para o listener e um `computed` `isBookMode` no store.

- **A-11 · Acessibilidade.**
  - A bolha é `region`, sem prender o foco do teclado nem tratar o foco como num diálogo.
  - O glossário declara `role="dialog"`, mas não move o foco para si.
  - O toast cria a região `aria-live` junto com a mensagem, e muitos leitores de tela não anunciam.

  Resolvem: o módulo de acessibilidade do Angular CDK ou os elementos nativos `<dialog>`/popover, mais o axe no CI (já está no [roadmap](05-roadmap.md)).

- **A-12 · Carregamento e segurança.** Os 312 kB iniciais carregam as 3 telas, os 8 painéis e o acervo de demonstração; `@defer` ou rotas preguiçosas (A-2) resolvem. Também não há CSP, e o app vai passar a exibir conteúdo de terceiros. Hoje tudo é renderizado por interpolação, o que é seguro; a CSP é defesa em profundidade.

## Ordem sugerida

1. ~~A-1, com a migração do `localStorage`~~ ✅
2. A-2 e A-3 juntos, antes do pipeline: rotas e carregamento assíncrono mexem nos mesmos lugares.
3. A-13: correção de uma linha, com teste.
4. A-4, A-5 e A-7: mecânicos e verificáveis por lint.
5. A-6 antes de escrever o normalizador do pipeline. O restante entra quando a área for mexida.
