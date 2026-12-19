# 05 — Roadmap

```mermaid
flowchart LR
    F0["Fase 0<br/>Ambiente e validação"]:::done --> F1["Fase 1<br/>Estado em stores"]:::done --> F2["Fase 2<br/>Componentes + qualidade"]:::done
    F2 --> F3["Fase 3<br/>Documentação oficial"]:::next --> F4["Fase 4<br/>Backend e sincronização"] --> F5["Fase 5<br/>Trilhas autorais"]
    classDef done fill:#d9e8cf,stroke:#5f7f4a,color:#2c3a22
    classDef next fill:#f3dcb8,stroke:#b86b25,color:#4a2a0c
```

## Fase 0 — Ambiente e validação ✅ (dez/2026)

- Projeto renomeado para **Lectiolume**, movido para a raiz do repositório, `git init`.
- Angular 19 (fora de suporte) → **22.3**, zoneless; o build voltou a compilar.
- Monólito `leitor-ergonomico.ts` (6274 linhas, fora de `src/`) dividido em `app.ts/html/css` + `core/`.
- Testes de unidade (Vitest), E2E (Playwright desktop + celular), validação SQL em Docker.
- Correções em [06-diagnostico-2026-12.md](06-diagnostico-2026-12.md).

## Fase 1 — Estado em stores ✅ (dez/2026)

O componente raiz (1.124 linhas de estado) virou 15 stores com signals e o orquestrador `ReaderSession`. Regras puras foram para `core/` com testes ([02 §3](02-arquitetura-frontend.md#3-estado-stores-e-orquestrador)).

## Fase 2 — Componentes e qualidade ✅ (dez/2026)

- Template (1.763 linhas) e CSS (2.444) divididos em 43 componentes standalone, cada um com o próprio CSS. A regressão visual comprovou zero pixel de diferença na divisão.
- **Virada de página do Livro Aberto reescrita**: a folha dobra como papel (o canto levanta, a dobra corre na diagonal e o verso desliza por cima), com luz e sombra na curva. O canto segue o dedo ou o mouse, e a altura do livro fica estável durante a virada ([02 §4](02-arquitetura-frontend.md#4-livro-aberto)).
- Regras de engenharia verificadas por máquina: ESLint com fronteiras de camada, orçamento de arquivos por papel ([07](07-regras-de-engenharia.md)).
- CI no GitHub Actions: formato, lint, orçamentos, unidade, build, e2e, regressão visual e SQL; Dependabot ([08](08-qualidade-e-ci.md)).
- Orçamento de CSS por componente de volta a 4/8 kB (estava em 56/64 kB).

## Fase 3 — Documentação oficial ⏭️ (próxima)

Indexar documentação técnica oficial e exibi-la no leitor, traduzida para o português, com o original em inglês como opção. Plano em [09 — Pipeline de conteúdo](09-pipeline-de-conteudo.md); fontes, licenças, tradução e obras autorais em [11 — Política de conteúdo](11-politica-de-conteudo.md).

Antes do pipeline, os pré-requisitos do [diagnóstico de arquitetura](10-diagnostico-arquitetura.md):

- [x] A-1 — posição de leitura pelo bloco, com migração do progresso salvo.
- [x] A-2 — rotas com URL por obra, seção e bloco.
- [x] A-3 — `ContentSource` assíncrono (manifesto + obra sob demanda), sem "sempre há obra".
- [x] A-13 — Livro paginado pela medida real da página: nada transborda, em qualquer tela.
- [ ] A-6 — tipos de conteúdo que não aceitam blocos inválidos (o normalizador vai depender deles).

- [x] Política de conteúdo e registro das fontes avaliadas, com a licença de cada uma ([11](11-politica-de-conteudo.md)).
- [x] Escolher a documentação piloto: linguagem C do cppreference (CC BY-SA 3.0), que abre o lançamento ([11 §10](11-politica-de-conteudo.md#10-ordem)).
- [x] Publicação no Pages só à mão até o lançamento.
- [x] Coleta e normalização para `Work`/`Section`/`ContentBlock`, com ids de bloco estáveis: `npm run ingest -- cppreference-c` gera a linguagem C do arquivo de 9 fev. 2025, em 8 volumes por assunto ([09 §4](09-pipeline-de-conteudo.md#4-piloto-linguagem-c-do-cppreference)).
- [x] Subtítulos e listas no leitor, nos dois modos.
- [x] Links entre seções e entre volumes; o que fica fora do acervo abre no site da fonte.
- [x] Linguagem C organizada como guia: um volume por assunto na estante, apresentação com cartões, trilha guiada, partes de consulta recolhidas, exemplos que abrem no Compiler Explorer e exercícios por volume ([09 §4](09-pipeline-de-conteudo.md#4-piloto-linguagem-c-do-cppreference)).
- [ ] Revisão técnica do guia da linguagem C (apresentações e exercícios).
- [x] Acervo gerado no token `CONTENT_SOURCE` (sem mudar componentes): `public/content/manifest.json` + um arquivo por obra; a linguagem C já está na estante, com os créditos na abertura e no fim.
- [ ] Livro Aberto com obra grande: paginar sem medir a obra inteira na abertura. Com os volumes, o maior da linguagem C pagina em 2 s num celular simulado (antes, 6 s); uma obra única grande ainda pagaria tudo de uma vez.
- [x] Carregamento sob demanda por obra (a interface já é assíncrona; ver A-3).
- [x] Ícone do tradutor nativo do navegador no leitor ([11 §5, camada 2](11-politica-de-conteudo.md#camada-2-tradutor-nativo-do-navegador-por-um-ícone-no-leitor)).
- [x] Tradução automática na importação, por bloco, com rótulo: as 104 páginas da linguagem C, com o português como edição padrão e o inglês a um toque ([11 §5, camada 1](11-politica-de-conteudo.md#camada-1-tradução-automática-na-importação)).
- [x] Revisão de consistência da tradução contra o glossário: termos técnicos em inglês em todas as páginas, e a ingestão acusa a tabela com linha sem tradução.
- [ ] Revisão humana da tradução, aos poucos, com o estado `revisada` por bloco no leitor.
- [x] Créditos no leitor e seletor de edição ("Ver original" e "Ver tradução").
- [ ] Página "Créditos e licenças" ([11 §8](11-politica-de-conteudo.md#8-créditos-no-app)).
- [ ] Obras autorais para as fontes que só podem ser citadas ([11 §6](11-politica-de-conteudo.md#6-obras-autorais)).
- [ ] Lançamento com a linguagem C e C++ do cppreference; as bibliotecas padrão vêm em levas depois.
- [ ] Busca no acervo inteiro com índice gerado pelo pipeline.
- [ ] Medir a virada de página num celular intermediário (painel Performance) com páginas reais.
- [ ] Medir a paginação por seção nas obras grandes (hoje o molde mede a obra inteira) e partir parágrafos longos entre páginas.

Decisões pendentes: a licença das obras autorais, quem revisa as traduções e o motor da tradução das próximas obras.

## Fase 4 — Backend e sincronização

- API (Supabase ou REST) sobre as 6 consultas de `database/03-queries.sql`.
- **Local-first:** a interface continua gravando no `localStorage` na hora e sincroniza com debounce (Query 5) e em `pagehide`.
- Conflitos: vence o `updated_at`/`last_read_at` mais recente; anotações fundidas por `id`.
- **RLS:** `works.visibility = 'public'` legível por todos; preferências, progresso e anotações restritos a `auth.uid() = user_id`.
- Busca por substring de código: índice `pg_trgm` em `sections.content_markdown`.

## Fase 5 — Trilhas autorais

Trilhas próprias montadas **sobre** a documentação oficial indexada: por onde começar para quem está entrando na área, arquitetura e engenharia de software, cibersegurança. Cada trilha é uma sequência de `workId` + `sectionId` com notas de marco. O modelo (`LearningTrack`, `track_steps`) e as telas (Trilhas, barra de contexto no leitor) já existem.

## Qualidade contínua (sem fase)

- Auditoria de acessibilidade automatizada (axe) nos estados da regressão visual.
- Regressão visual das quatro paletas no Livro Aberto.
