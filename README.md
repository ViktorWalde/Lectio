# Lectiolume

> Antes chamado Lectio (e, antes, ÂmbarLib). O prefixo `lectio` nos seletores e nas chaves do armazenamento é o começo do nome atual e ficou para não perder dados salvos.

Biblioteca digital para **leitura técnica longa com conforto visual**: paletas em tons âmbar sem branco ou preto puros, alternância entre leitura contínua (**Documentação**) e paginação editorial (**Livro Aberto**), grifos e notas (com um caderno de todas as obras), acesso rápido a obras e seções fixadas (teclas `1` a `9`) e recentes, glossário interativo, código colorido por tipo de token, tradução da obra aberta pelo tradutor nativo do navegador (onde ele existe), trilhas de estudo guiadas e backup dos seus dados num arquivo.

> **Estado:** frontend funcional (v0.1). O foco agora é indexar **documentação técnica oficial**, traduzida para o português com o original em inglês como opção ([pipeline](docs/09-pipeline-de-conteudo.md), [política de conteúdo](docs/11-politica-de-conteudo.md)); a referência da linguagem C do cppreference já está na estante, dividida em 8 volumes por assunto, em duas edições: a tradução para o português, que abre por padrão (automática, ainda sem revisão humana), e o original em inglês, a um toque. Cada volume tem apresentação, links entre as páginas, exemplos executáveis e exercícios; o resto do acervo é de demonstração. O site no ar é uma prévia. O banco PostgreSQL está modelado e validado, ainda sem API ligando os dois. Ver [roadmap](docs/05-roadmap.md).

## Stack

| Camada | Tecnologia |
| :--- | :--- |
| Frontend | Angular 22 (standalone, **zoneless**, Signals, OnPush, Router com telas sob demanda), TypeScript 6 estrito |
| Testes | Vitest (unidade) · Playwright (E2E desktop + celular, regressão visual em Docker) |
| Qualidade | ESLint (angular-eslint + typescript-eslint, fronteiras de camada) · orçamento de arquivos · Prettier · GitHub Actions |
| Banco | PostgreSQL 15+ (`pg_trgm`, full-text `tsvector`), Docker Compose para desenvolvimento |
| Persistência atual | `localStorage` versionado (`lectio.v1.*`, `lectio.v2.progress`) com validação de formato e migração. Os dados ficam só neste navegador; o rodapé da estante exporta e importa um backup ([detalhes](docs/02-arquitetura-frontend.md#7-persistência-local)) |

## Como executar

Requer Node `^22.22.3 || ^24.15 || >=26` e npm.

```bash
npm install
npm start                 # http://localhost:4200
```

### Testes e qualidade

```bash
npm run check             # formato + lint + orçamento de arquivos + unidade + build
npm run e2e:install       # uma vez: baixa o Chromium do Playwright
npm run e2e               # E2E desktop + celular (sobe o dev server na porta 4300)
npm run e2e:visual        # regressão visual na imagem oficial do Playwright (requer Docker)
npm run db:check          # SQL: schema/seed 2x + 6 queries com asserções (requer Docker)
```

Mudança visual intencional: `npm run e2e:visual:update` e revise as imagens no diff. Detalhes em [08 — Qualidade e CI](docs/08-qualidade-e-ci.md).

### Conteúdo

```bash
npm run ingest -- cppreference-c   # linguagem C do cppreference → 8 volumes em public/content/cppreference-c/ e manifest.json
```

Baixa a versão fixada da fonte (e confere o hash), converte nos blocos do leitor, divide em volumes por assunto, resolve os links, aplica a tradução para o português (`content/translations/`) e o guia de cada idioma (`core/ingest/c-guide/`), valida licença, crédito, ids, links e tradução, e grava as duas edições: a tradução, que abre por padrão, e o original em inglês. Detalhes em [09 — Pipeline de conteúdo](docs/09-pipeline-de-conteudo.md).

### Publicação (GitHub Pages)

A publicação é à mão: Actions → Pages → Run workflow, na `main` (workflow `.github/workflows/pages.yml`; uma vez: Settings → Pages → Source: GitHub Actions). Entrar na `main` não publica; o site no ar é uma prévia até o lançamento com a linguagem C e C++ ([11 §10](docs/11-politica-de-conteudo.md#10-ordem)). O build usa o caminho do repositório como base, e `npm run pages:prepare` cria o `404.html` que faz os links diretos funcionarem e copia as licenças de terceiros para o site. Detalhes em [08 §2](docs/08-qualidade-e-ci.md#publicação-no-github-pages).

Dados do leitor: preferências, progresso, grifos e trilhas ficam no `localStorage` do navegador, sem servidor nem conta.

### Banco local (opcional)

```bash
cp .env.example .env      # opcional: ajusta porta/credenciais
npm run db:up             # Postgres 18 com schema + seed aplicados na primeira subida
npm run db:down
```

## Estrutura

```text
src/
├── app/
│   ├── app.ts / .html / .css   # Shell: compõe HUD, a tela da rota e overlays (sem regra)
│   ├── app.routes.ts           # Telas por URL: /, /trilhas, /ler/:obra/:secao#bloco
│   ├── core/                   # TypeScript puro (sem Angular): modelos, regras, dados de demonstração
│   │   ├── models/ content/ ingest/ navigation/ data/ preferences/ reader/ tracks/ ergonomics/ storage/ shortcuts/ quick-access/ backup/ code/ translation/
│   ├── platform/               # Adaptadores do navegador: armazenamento, área de transferência, download, janela, tradutor
│   ├── state/                  # Stores com signals (um por assunto) + orquestradores da leitura
│   ├── features/               # Componentes por área
│   │   ├── shell/ hud/ bubble/ home/ tracks/ overlays/ quick-access/
│   │   └── reader/             # docs/ (contínuo) · book/ (Livro Aberto, virada) · content/ (blocos)
│   ├── shared/                 # Apresentacionais: ícone, listagem de código, aviso de situação, eventos de input
│   └── testing/                # Só para testes: obras sintéticas, roteador simulado, armazenamento em memória
└── styles/                     # Globais: fontes, tokens de paleta, base, primitivos, movimento
e2e/                            # Playwright: funcional, visual (+ __screenshots__) e apoio
scripts/                        # Playwright em Docker, orçamento de arquivos, preparo do GitHub Pages
tools/ingest/                   # Pipeline de conteúdo: coleta, conversão e validação (npm run ingest)
content/                        # Entrada do pipeline escrita à mão: traduções por página e glossário de tradução
public/content/                 # Saída do pipeline: o manifesto e um arquivo por edição de cada obra
database/                       # Schema, seed, consultas e testes SQL
.github/                        # CI, Dependabot, template de PR
.claude/CLAUDE.md               # Contexto e regras de trabalho para o Claude Code
docs/                           # Documentação técnica (abaixo)
```

Fronteiras: `core ← state ← features`, `shared` sem estado; `core` e `state` não tocam o navegador (`platform` o adapta) e os stores só mudam pelos próprios métodos. O lint garante ([regras](docs/07-regras-de-engenharia.md)).

## Documentação

Os arquivos são numerados na ordem em que foram escritos; a tabela os agrupa por assunto.

| Assunto | Documento | O que responde |
| :--- | :--- | :--- |
| Produto | [01 — Visão geral e ergonomia](docs/01-visao-geral-e-ergonomia.md) | para que serve o app; paletas, tipografia, Índice de Ergonomia, conformidade |
| Produto | [05 — Roadmap](docs/05-roadmap.md) | o que está feito, o que falta e as decisões pendentes, por fase |
| Arquitetura | [02 — Arquitetura do frontend](docs/02-arquitetura-frontend.md) | camadas, componentes, stores e orquestradores, rotas, Livro Aberto, persistência, edições e tradutor |
| Arquitetura | [07 — Regras de engenharia](docs/07-regras-de-engenharia.md) | onde pôr código novo, fronteiras de camada, orçamento de arquivos, testes, commits |
| Qualidade | [08 — Qualidade e CI](docs/08-qualidade-e-ci.md) | os portões (`npm run check`, e2e, visual, SQL), a CI, a publicação no Pages |
| Conteúdo | [09 — Pipeline de conteúdo](docs/09-pipeline-de-conteudo.md) | `npm run ingest`: coleta, conversão em blocos, volumes, links, tradução, exemplos |
| Conteúdo | [11 — Política de conteúdo](docs/11-politica-de-conteudo.md) | fontes e licenças, as duas camadas de tradução, edições, créditos, ordem de lançamento |
| Conteúdo | [Glossário de tradução](content/glossario-de-traducao.md) | o que fica em inglês e o que vai para o português |
| Dados | [03 — Banco de dados](docs/03-banco-de-dados.md) | o modelo PostgreSQL (ainda sem API) |
| Dados | [04 — Consultas SQL](docs/04-consultas-sql.md) | as 6 consultas que a API vai usar |
| Registro | [06 — Diagnóstico técnico](docs/06-diagnostico-2026-12.md) | o que estava quebrado na entrega original e como foi corrigido (17/dez/2026) |
| Registro | [10 — Diagnóstico de arquitetura](docs/10-diagnostico-arquitetura.md) | os problemas de arquitetura A-1 a A-13 e a situação de cada um |

Os dois registros descrevem o projeto na data deles; a situação atual de cada item está na tabela do próprio documento e no roadmap.

## Atalhos de teclado

Aperte `?` no app (ou o botão de atalhos no HUD) para ver a lista. Ela sai da mesma tabela que o teclado obedece, [`core/shortcuts/shortcuts.ts`](src/app/core/shortcuts/shortcuts.ts), então não fica desatualizada. Para criar um atalho, edite só essa tabela; o compilador cobra a ação correspondente em `features/shell/keyboard-shortcuts.ts`.

Na busca, `↑` / `↓` e `Enter` percorrem e abrem os resultados.

Para o **acesso rápido**, fixe uma obra ou seção pela estrela do Sumário (`t`). Os fixados aparecem na estante e na busca vazia, numerados: `1` a `9` os abrem de qualquer tela. As seções visitadas há pouco aparecem ao lado, em "Recentes".

No Livro Aberto também dá para **arrastar a página**: com o dedo, em qualquer ponto; com o mouse, a partir das bordas externas. O canto da folha segue o ponteiro e o papel dobra (começar na metade de cima puxa o canto de cima). Passou de 40% da largura do livro (ou soltou com impulso), a página vira; senão, volta.
