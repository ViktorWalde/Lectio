# 07 — Regras de Engenharia

Regras para o código continuar pequeno, legível e fácil de mudar. As que dá para verificar por máquina são verificadas: ESLint (`eslint.config.js`), orçamento de arquivos (`scripts/check-file-budgets.mjs`) e CI ([08](08-qualidade-e-ci.md)). O resto vale na revisão de PR.

## 1. Um arquivo, uma responsabilidade

Todo arquivo tem uma razão para mudar, que cabe numa frase do comentário de topo. Se a frase precisa de "e", são dois arquivos.

Há dois tipos de peça:

| Tipo | Faz | Exemplos |
| :--- | :--- | :--- |
| **Especializada** | Uma coisa só: uma regra pura, um pedaço de estado, um elemento de tela | `core/reader/progress.ts`, `ToastStore`, `BookNav`, `PageDragTracker` |
| **Orquestradora** | Coordena especializadas num fluxo coeso. Não tem regra própria: delega | `ReaderSession` (ações de leitura), `ReaderRouting` (URL ↔ leitura), `ReaderPlacement` (posicionar o leitor), `BookReader` (livro + gesto + virada), `HomeView` |

Um orquestrador pode coordenar 2, 3… N peças, desde que todas sirvam ao **mesmo fluxo**. A sessão de leitura já foi um orquestrador só; quando ganhou rotas, o script de orçamento acusou 9 `inject()` em `ReaderSession` e ela foi dividida em três, uma por etapa do mesmo roteiro: a ação vira URL, a URL vira destino, o destino vira posição. Se um deles começar a cuidar de algo fora da leitura (por exemplo, exportar grifos), isso vira outro orquestrador.

Sinais de que um arquivo juntou responsabilidades demais:

- passou de ~85% do orçamento do seu papel (o script avisa);
- tem mais de 7 `inject()` (o script avisa);
- testes dele precisam montar cenários que não têm relação entre si;
- duas pessoas mexeriam nele, no mesmo PR, por motivos diferentes.

## 2. Camadas e fronteiras

```mermaid
flowchart TB
    shell["app.ts — shell<br/>(composição, sem regra)"]
    features["features/<br/>componentes por tela e área"]
    shared["shared/<br/>apresentacionais reutilizáveis"]
    state["state/<br/>stores com signals + orquestradores"]
    platform["platform/<br/>adaptadores do navegador"]
    core["core/<br/>TypeScript puro: modelos, regras, dados"]

    shell --> features
    features --> state
    features --> shared
    features --> core
    state --> core
    state --> platform
    shared --> core
    shared --> platform
    platform --> core
```

| Camada | Pode importar | Não pode | Verificado por |
| :--- | :--- | :--- | :--- |
| `core/` | só `core/` | Angular, globais do navegador, `platform/`, `state/`, `features/`, `shared/` | ESLint (`no-restricted-syntax`, `no-restricted-globals`, `no-restricted-imports`) |
| `platform/` | `core/`, Angular, navegador | `state/`, `features/`, `shared/` | ESLint |
| `state/` | `core/`, `platform/`, Angular | `features/`, `shared/`, globais do navegador, signal público | ESLint (`no-restricted-globals`, `no-restricted-syntax`) |
| `shared/` | `core/`, Angular | `state/`, `features/` (recebe dados por `input()`) | ESLint |
| `features/` | tudo acima | outra feature para usar estado dela (vá pelo store) | revisão |

Por quê: `core/` testa sem TestBed e vai ser reaproveitado no pipeline de conteúdo ([09](09-pipeline-de-conteudo.md)); `state/` testa sem renderizar; componentes ficam finos.

- **O navegador entra por `platform/`.** `core/` e `state/` não tocam `window`, `document`, `navigator`, `localStorage` e afins: o que precisam do ambiente chega por um adaptador injetável (`KEY_VALUE_STORAGE`, `SystemClipboard`, `PageLifecycle`, `ViewportStore`) ou pelo `ViewportScroller` do Angular. Em teste, troca-se o adaptador (`provideMemoryStorage`, `resizeWindow`). O que depende de um elemento da tela (selecionar um trecho, devolver o foco) fica no componente, que passa ao store uma função ou um objeto com `focus()`.
- **Store encapsulado.** Signal de store é privado (`xState`) e sai por `asReadonly()`; a mudança passa por um método do próprio store, com nome de intenção (`selectWork`, `toggleTopic`). Assim a regra de cada mudança (trocar de obra zera a seção) mora num lugar só.

## 3. Onde colocar código novo

```mermaid
flowchart TD
    Q{"O que é?"}
    Q -->|"regra, cálculo, transformação de dados"| C["core/&lt;domínio&gt;/arquivo.ts<br/>função pura + .spec.ts"]
    Q -->|"estado compartilhado entre telas"| S["state/&lt;nome&gt;-store.ts<br/>signals privados + asReadonly() + métodos de ação"]
    Q -->|"acesso ao navegador (armazenamento, eventos da janela, área de transferência)"| P["platform/arquivo.ts<br/>adaptador injetável"]
    Q -->|"ação que mexe em vários stores"| O["orquestrador em state/<br/>(ex.: ReaderSession)"]
    Q -->|"pedaço de tela"| F{"Usa estado do app?"}
    F -->|sim| FE["features/&lt;área&gt;/componente"]
    F -->|"não, só input()/output()"| SH["shared/&lt;grupo&gt;/componente"]
    Q -->|"estado de um único componente"| L["signal() dentro do componente<br/>ou @Injectable() no providers dele"]
```

## 4. Orçamento por papel do arquivo

Limite em linhas físicas, por papel. `npm run lint:budgets` falha acima do limite e avisa acima de 85%.

| Papel | Arquivos | Limite | Maior em 19/dez/2026 |
| :--- | :--- | ---: | :--- |
| Código | `src/**/*.ts` | 200 | `docs-reader.ts` (199) |
| Template | `src/app/**/*.html` | 150 | `content-block.html` (123) |
| Estilo de componente | `src/app/**/*.css` | 200 | `page-turn.css` (166) |
| Estilo global | `src/styles/*.css` | 250 | `primitives.css` (122) |
| Teste de unidade | `src/**/*.spec.ts` | 250 | `translation.spec.ts` (249) |
| Teste e2e | `e2e/**/*.ts` | 250 | `visual.spec.ts` (219) |
| Ferramenta | `tools/**/*.mjs` | 200 | `ingest.mjs` (199) |
| Dados de demonstração | `src/app/core/data/` | isento | conteúdo provisório, sai com a ingestão oficial |

A tabela é de `scripts/check-file-budgets.mjs`: a primeira regra que casa define o papel, e `npm run lint:budgets` imprime o maior arquivo de cada papel.

Dentro dos arquivos, o ESLint limita: complexidade ciclomática ≤ 10, função ≤ 60 linhas, ≤ 4 parâmetros (agrupe em objeto, como `TurnSegment`), aninhamento ≤ 3.

Para não perder o rumo: o componente que existia antes desta regra tinha 1.124 linhas de TypeScript, 1.763 de template e 2.444 de CSS.

## 5. Angular idiomático (v22)

- **Standalone, OnPush, zoneless.** Todo estado que aparece na tela é `signal`/`computed`. OnPush é erro de lint se faltar.
- **`input()` / `output()` / `model()`**, nunca `@Input`/`@Output`.
- **`inject()`**, nunca injeção por construtor.
- **`host: {}`** no decorator para eventos e bindings do host, nunca `@HostListener`/`@HostBinding`.
- **Controle de fluxo nativo** (`@if`, `@for`, `@switch`, `@let`), verificado no lint de template.
- **Sem `FormsModule`** para controles simples: `[value]` + `(input)` com `shared/dom/input-events.ts`.
- **Estado local de um subárvore**: `@Injectable()` sem `providedIn`, no `providers` do componente (ex.: `BlockSelection` no leitor).
- **Listeners de alta frequência** (`scroll`, `pointermove`, `mousemove`) são nativos, passivos e coalescidos por `requestAnimationFrame`; só existem enquanto o componente que precisa deles está montado.
- **Prefixo `lectio-`** em todo seletor (lint). É o começo de Lectiolume; vem do nome anterior do app e ficou, como as chaves `lectio.v*` do armazenamento.

## 6. CSS

- Cada componente tem o próprio CSS (encapsulamento emulado). O host usa `display: contents` quando o componente é só uma divisão de código, para não mudar o layout.
- Global só o que é global de verdade: tokens de paleta (`tokens.css`), reset (`base.css`), primitivos reutilizados em várias áreas (`primitives.css`) e movimento reduzido (`motion.css`).
- `@keyframes` usado por mais de um componente fica no global; o de um componente só, no CSS dele.
- Animação: só `transform` e `opacity`. **Nunca** anime `opacity` num elemento com `transform-style: preserve-3d`: o navegador achata o 3D (foi o defeito do verso espelhado na virada).
- Texto que precisa ficar nítido não pode passar por um contêiner girado (nem girado e "desgirado" dentro dele): a camada é reamostrada e o texto borra. Recorte com `clip-path` na própria camada.
- Gradiente que muda a cada quadro repinta: deixe o gradiente fixo no CSS e mova/esmaeça a camada.
- Elementos animados que passam da própria caixa estendem a área de rolagem da página a cada quadro. Limite-os com um contêiner `overflow: clip`.
- Duas bordas suavizadas (antialiasing) na mesma reta deixam um fio do fundo aparecer: sobreponha uma camada à outra por 1–2 px.
- Texto inline em template: nada de quebra de linha em volta de `{{ }}` que encosta em pontuação; o Angular colapsa a quebra num espaço.

## 7. Testes por camada

```mermaid
flowchart BT
    U["Unidade (Vitest)<br/>core/ puro + stores + componentes críticos"]
    E["E2E funcional (Playwright)<br/>fluxos: abrir, ler, virar, arrastar, atalhos, a11y"]
    V["Regressão visual (Playwright em Docker)<br/>51 screenshots (26 no desktop, 25 no celular), pixel a pixel"]
    U --> E --> V
```

- Regra pura nova → teste em `core/` junto (`arquivo.spec.ts` ao lado).
- Defeito corrigido → teste que falha sem a correção (confira antes de commitar).
- Conteúdo de teste vem de `src/app/testing/content-fixtures.ts` (`buildWork`, `provideContent`), não do acervo de demonstração: as obras de demonstração são pequenas demais para revelar defeitos de escala e vão sair com a ingestão oficial. A pasta `testing/` só entra na compilação dos testes.
- Mudança visual intencional → `npm run e2e:visual:update` e **revise as imagens no diff** do PR.

## 8. Commits e PRs

- Uma branch por mudança, criada da `main` atualizada. Branch que já entrou na `main` não recebe commit novo: a próxima mudança abre outra.
- Commits pequenos e coesos, em português, no formato `tipo(escopo): resumo` (`feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `ci`).
- O autor do commit usa o e-mail noreply do GitHub (`<id>+<conta>@users.noreply.github.com`): o repositório é público, e o GitHub recusa o push de commit com e-mail privado.
- Entrar na `main` não publica o site: a publicação é um passo separado ([08 §2](08-qualidade-e-ci.md#publicação-no-github-pages)).
- Refatoração não muda comportamento: a regressão visual tem que passar sem atualizar referências.
- O template de PR (`.github/pull_request_template.md`) traz o checklist destas regras.
