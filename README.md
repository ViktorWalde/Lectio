# Lectio

Biblioteca digital para **leitura técnica longa com conforto visual**: paletas em tons âmbar sem branco ou preto puros, alternância entre leitura contínua (**Documentação**) e paginação editorial (**Livro Aberto**), grifos e notas, glossário interativo e trilhas de estudo guiadas.

> **Estado:** protótipo funcional de frontend (v0.1). O acervo é de demonstração e vive no bundle; o banco PostgreSQL está modelado e validado, mas ainda não há API ligando os dois. Ver [docs/05-roadmap.md](docs/05-roadmap.md).

## Stack

| Camada | Tecnologia |
| :--- | :--- |
| Frontend | Angular 22 (standalone, **zoneless**, Signals, OnPush), TypeScript 6 estrito |
| Testes | Vitest (unitários, via `ng test`) · Playwright (E2E, Chromium desktop + mobile) |
| Banco | PostgreSQL 15+ (`pg_trgm`, full-text `tsvector`), Docker Compose para desenvolvimento |
| Persistência atual | `localStorage` versionado (`lectio.v1.*`) com validação de formato |

## Como executar

Requer Node `^22.22.3 || ^24.15 || >=26` e npm.

```bash
npm install
npm start                 # http://localhost:4200
```

### Testes

```bash
npm test                  # unitários (Vitest)
npm run e2e:install       # uma vez: baixa o Chromium do Playwright
npm run e2e               # E2E desktop + mobile (sobe o dev server na porta 4300)
npm run db:check          # SQL: schema/seed 2x + 6 queries com asserções (requer Docker)
npm run build             # build de produção em dist/lectio
```

### Banco local (opcional)

```bash
cp .env.example .env      # opcional: ajusta porta/credenciais
npm run db:up             # Postgres 18 com schema + seed aplicados na primeira subida
npm run db:down
```

## Estrutura

```text
src/app/
├── app.ts / .html / .css       # Componente raiz: estado (Signals), HUD, Estante, Trilhas, Leitor
├── app.config.ts               # Providers (zoneless por padrão no Angular 22)
└── core/
    ├── models/                 # Tipos por domínio (catálogo, leitura, preferências, trilhas, UI)
    ├── data/                   # Acervo, glossário, paletas e trilhas de demonstração
    ├── preferences/            # PREF_LIMITS, padrões, sanitização e Índice de Ergonomia
    ├── reader/                 # Paginação do Livro Aberto, busca, texto de blocos (funções puras)
    └── storage/                # localStorage seguro + validadores de formato
e2e/                            # Testes Playwright
database/
├── 01-schema.sql · 02-seed.sql · 03-queries.sql
└── tests/                      # Fixtures + asserções executadas por `npm run db:check`
docs/                           # Documentação técnica (abaixo)
```

## Documentação

1. [Visão geral e ergonomia](docs/01-visao-geral-e-ergonomia.md)
2. [Arquitetura do frontend](docs/02-arquitetura-frontend.md)
3. [Banco de dados](docs/03-banco-de-dados.md)
4. [Consultas SQL](docs/04-consultas-sql.md)
5. [Roadmap](docs/05-roadmap.md)
6. [Diagnóstico técnico (dez/2026)](docs/06-diagnostico-2026-12.md)

## Atalhos de teclado

Atalhos de tecla única são ignorados quando há Ctrl/Alt/Meta pressionado ou o foco está em um campo de texto.

| Atalho | Ação |
| :--- | :--- |
| `Ctrl+K` ou `/` | Busca de obras e busca no texto atual |
| `←` / `→` ou `h` / `l` | Página anterior / próxima (Livro Aberto) |
| `j` / `k` | Rolar (Documentação) |
| `↑` / `↓` + `Enter` | Navegar e abrir resultados da busca |
| `m` | Alternar Documentação ↔ Livro Aberto |
| `f` | Modo Foco |
| `e` | Centro de Ergonomia |
| `g` | Caderno de Grifos |
| `t` | Sumário da obra |
| `?` | Guia de atalhos |
| `Esc` | Fecha bolha, glossário ou sai do Modo Foco |
