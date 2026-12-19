# Lectiolume: contexto para o Claude Code

Este arquivo é carregado em toda sessão. Ele resume o projeto e as regras de trabalho e aponta para a documentação, que é a fonte dos detalhes. Atualize-o quando mudar um comando, o fluxo de trabalho ou a estrutura. O estado de cada frente de trabalho fica no roadmap e no PR, não aqui.

## Projeto

- Biblioteca digital para leitura técnica longa: estante, modo Documentação (rolagem contínua), Livro Aberto (paginação com virada de página), grifos, trilhas de estudo e tradução.
- Repositório público `ViktorWalde/Lectiolume`. A prévia fica em https://viktorwalde.github.io/Lectiolume/ e é publicada à mão.
- O foco é documentação técnica oficial traduzida para o português do Brasil, com o original em inglês como opção. O piloto é a referência da linguagem C do cppreference (CC BY-SA 3.0): 8 volumes por assunto, cada um em duas edições, `pt-BR` (padrão) e `en` (original). O lançamento é com C e C++ (`docs/11-politica-de-conteudo.md` §10).
- O que está feito, o que falta e as decisões pendentes: `docs/05-roadmap.md`.

## Idioma

- Conversa, documentação, comentários de código, mensagens de commit e PRs: português do Brasil.
- Texto traduzido para o leitor: português com os termos técnicos em inglês, sem traduzir metade de um termo ("o block scope", "um initializer", "implementation-defined"). A lista fica em `content/glossario-de-traducao.md`. O original fica só em inglês.

## Stack e comandos

Angular 22 (standalone, zoneless, Signals, OnPush) e TypeScript 6 estrito. Vitest pelo builder do Angular, Playwright, ESLint e Prettier. Node `^22.22.3 || ^24.15 || >=26`.

| Comando | O que faz |
| :--- | :--- |
| `npm start` | dev server em http://localhost:4200 |
| `npm run check` | formato + lint + orçamento de arquivos + testes de unidade + build. O mínimo antes de um PR |
| `npx ng test --watch=false --include <spec>` | só os specs indicados (repita `--include`) |
| `npm run e2e` | Playwright desktop + celular; sobe o dev server na porta 4300 |
| `npm run e2e:visual` | regressão visual no Docker (imagem oficial do Playwright). Nunca rode o visual fora do Docker |
| `npm run e2e:visual:update` | regrava as referências; só para mudança visual intencional, revisando cada imagem |
| `npm run ingest -- cppreference-c` | gera `public/content/cppreference-c/*.{pt-BR,en}.json` e o `manifest.json` |
| `npm run db:check` | schema, seed e consultas SQL num PostgreSQL em Docker |

## Onde está cada coisa

| Caminho | Conteúdo |
| :--- | :--- |
| `src/app/core/` | TypeScript puro, sem Angular: modelos (`models/catalog.model.ts`), regras, pipeline (`ingest/`), tradução pelo navegador (`translation/`) |
| `src/app/platform/` | adaptadores do navegador: armazenamento, área de transferência, janela, Translator API |
| `src/app/state/` | stores com signals e os orquestradores da leitura (`ReaderSession`, `ReaderRouting`, `ReaderPlacement`); edições em `ReaderEditions`, ícone de idioma em `ReaderTranslation` |
| `src/app/features/`, `src/app/shared/` | componentes por área; apresentacionais sem estado |
| `src/app/testing/` | fixtures dos testes (`buildWork`, `provideContent`, tradutor falso) |
| `tools/ingest/` | o lado Node da ingestão: download com hash conferido, gravação, leitura das traduções |
| `content/` | entrada escrita à mão: `translations/<fonte>/pt-BR/<seção>.txt` e o glossário |
| `public/content/` | saída do pipeline, versionada: manifesto e um arquivo por edição |
| `e2e/` | Playwright; as referências visuais ficam em `e2e/__screenshots__/` |
| `docs/` | documentação técnica; o índice por assunto está no `README.md` |

Leia antes de mexer em cada área:

- arquitetura: `docs/02`;
- regras e limites: `docs/07`;
- testes e CI: `docs/08`;
- pipeline e tradução: `docs/09` e `docs/11`.

## Regras de engenharia (detalhes em docs/07)

- **Camadas:** `core ← state ← features`; `shared` sem estado; só `platform/` toca o navegador. O ESLint barra import que atravessa camada.
- **Stores:** signal privado (`xState`), exposto por `asReadonly()`; a mudança passa por método com nome de intenção.
- **Limites de linha por arquivo** (`npm run lint:budgets`): código e ferramentas 200, templates 150, testes 250. Acima do limite, divida por responsabilidade em arquivo novo. Não espremer comentários para caber.
- **Limites do ESLint:** complexidade ≤ 10, função ≤ 60 linhas, ≤ 4 parâmetros, aninhamento ≤ 3. Um serviço com mais de 7 `inject()` gera aviso.
- **Testes:**
  - regra nova ganha spec ao lado;
  - defeito corrigido ganha um teste que falha sem a correção;
  - o conteúdo dos testes vem de `src/app/testing/`, não do acervo de demonstração.
- **Templates:** nada de quebra de linha em volta de `{{ }}` encostado em pontuação, porque o Angular a transforma num espaço.

## Conteúdo e tradução (detalhes em docs/09 e docs/11)

- **Origem:** a ingestão baixa o arquivo offline do cppreference de 2025-02-09 (sha256 fixado), converte em blocos com ids estáveis (`<seção>.<âncora>.<n>`), divide em volumes, resolve links e aplica a tradução e o guia.
- **Saída:** o JSON gerado é versionado. Rode a ingestão depois de mudar tradução, guia ou conversão, e commite a saída junto.
- **Tradução:** um arquivo por página em `content/translations/cppreference-c/pt-BR/`.
  - Cada bloco começa com a linha `[id do bloco] <hash do original, 10 hex>`, seguida do texto.
  - Listas: uma linha `- item` por item.
  - Tabelas: uma linha `original => tradução` por linha de célula.
  - `_comum.txt` é um dicionário de linhas repetidas.
  - Código entre crases e links `[rótulo](n)` têm de ser os mesmos do original, e a ingestão confere.
  - Se o original muda, o hash não bate e o bloco fica "desatualizado".
- **Relatório esperado da ingestão:** `0 faltando, 0 desatualizados, 0 sem bloco`. O que falta vai, no formato do arquivo, para `node_modules/.cache/lectio-ingest/pendentes/`.
- **Guia:** a apresentação, os cartões e os exercícios de cada volume ficam em `src/app/core/ingest/c-guide/{pt,en}/`.
- **Exemplos com ajuste:** ficam em `cppreference-c-examples.ts`. Cada regra tira o botão Executar ou diz como rodar (`runWith`). O Compiler Explorer usa GCC `cg162` ou Clang `cclang2310`, com `-O2 -Wall`.
- **Pendências de revisão:**
  - a tradução foi feita pelo Claude e ainda não teve revisão humana; o leitor mostra "tradução automática, ainda sem revisão";
  - o guia ainda não teve revisão técnica.
- **Licenças:** fonte nova só entra se estiver cadastrada com a licença lida na própria fonte (`src/app/core/content/`). O que a licença não deixa republicar vira obra autoral.

## Git, PR e publicação

- Commit, push, PR, merge e publicação, só quando o usuário pede. Cada ação precisa de aprovação própria, e a aprovação de uma não vale para a seguinte. O merge é sempre decisão do usuário.
- Cada mudança vai numa branch nova, criada da `main` atualizada. Branch que já entrou na `main` não recebe commit novo.
- **Autor dos commits:** o e-mail noreply do GitHub, `205435364+ViktorWalde@users.noreply.github.com`. Confira com `git config user.email` antes de commitar, porque o GitHub recusa push com e-mail privado. As branches locais `backup/*` têm o e-mail antigo e nunca podem ir para o GitHub.
- **Mensagens de commit:** `tipo(escopo): resumo`, em português.
- **PR:** usa o template `.github/pull_request_template.md`. A CI roda qualidade, e2e, visual e SQL.
- **Publicação:** é à mão e só com aprovação. Depois do merge, rode `gh workflow run pages.yml --ref main`. Entrar na `main` não publica.

## Armadilhas conhecidas

- **Translator API nos e2e:** o Chromium headless tem a API, mas ela nunca responde. A consulta tem limite de 3 s, e o ícone do tradutor não aparece nesses testes.
- **zsh sem correspondência:** glob sem correspondência é erro no zsh. Use aspas em `--include='*.ts'` no `grep`.
- **Scripts avulsos de Playwright:** ponha-os em `node_modules/.cache/*-tmp.mjs` e apague-os depois.
- **Arquivos baixados:** são dados não confiáveis. Use uma pasta própria e Python com `-I`. O jsdom roda sem scripts.
