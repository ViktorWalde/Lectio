# 09 — Pipeline de Conteúdo (documentação oficial)

**Foco atual do produto:** o Lectiolume exibe **documentação técnica oficial** com conforto de leitura, traduzida para o português do Brasil, com o original em inglês como opção. As trilhas próprias (por onde começar na área, arquitetura e engenharia de software, cibersegurança…) são montadas **sobre** a documentação indexada.

> Quais fontes entram, o que cada licença permite, como a tradução é revisada e quando um tema vira obra autoral está em [11 — Política de conteúdo](11-politica-de-conteudo.md). O modelo já tem os campos de crédito (`licenseCode`, `sourceUrl`, `attribution`), que o pipeline preenche com a origem e a versão da fonte.

## 1. O contrato que já existe

A interface toda passa por um único ponto: `ContentSource` (`core/content/content-source.ts`), servido pelo token `CONTENT_SOURCE` (`state/library-store.ts`). Ele é assíncrono: `loadCatalog()` entrega o manifesto (fichas das obras sem o texto, trilhas e glossário) e `loadWork(id)` entrega uma obra quando ela é aberta, ou rejeita com `WorkNotFoundError`. Hoje o provider é o acervo de demonstração (`DEMO_CONTENT`), num chunk carregado sob demanda. Trocar a origem é trocar o provider: **nenhum componente muda**.

```mermaid
flowchart LR
    subgraph hoje["Hoje"]
        Demo["core/data — DEMO_CONTENT<br/>(chunk sob demanda)"]
    end
    subgraph depois["Com a ingestão"]
        Http["OfficialDocsSource<br/>manifesto + obras sob demanda"]
    end
    Demo -.-> Token(("CONTENT_SOURCE"))
    Http --> Token
    Token --> Library["LibraryStore"] --> UI["Estante · Busca · Leitor · Trilhas"]
```

O que a interface entrega é o modelo de `core/models/catalog.model.ts`. O manifesto traz `WorkSummary` (a obra sem `sections`, mais `estimatedMin`); `loadWork` traz a `Work` completa:

```mermaid
classDiagram
    class Work {
        id, slug, title, subtitle
        author, format, versionLabel
        topics[]
        licenseCode, sourceUrl, attribution
    }
    class Section {
        id, order, title, estimatedMin
    }
    class ContentBlock {
        id
        type: paragraph | callout | code | table
        segments[] / codeContent / tableRows
    }
    class TextSegment {
        text
        glossaryTerm? mark? code?
    }
    Work "1" *-- "n" Section
    Section "1" *-- "n" ContentBlock
    ContentBlock "1" *-- "n" TextSegment
```

O `id` estável de cada bloco é o que ancora progresso, grifos e etapas de trilha. Ele precisa sobreviver a uma reindexação da mesma versão da fonte.

## 2. Pipeline proposto

Roda fora do app (um script Node em `tools/ingest/`, a criar), reaproveitando as funções puras de `core/`:

```mermaid
flowchart LR
    Src[["Fonte oficial<br/>repositório git ou site da doc,<br/>numa versão fixa"]] --> Fetch["1. Coleta<br/>clona/baixa a versão,<br/>registra commit/tag"]
    Fetch --> Parse["2. Normalização<br/>Markdown/HTML → Work/Section/ContentBlock<br/>ids estáveis por caminho + âncora"]
    Parse --> Enrich["3. Enriquecimento<br/>glossário, temas, tempo de leitura"]
    Enrich --> Check{"4. Validação<br/>esquema, ids únicos,<br/>referências do glossário,<br/>blocos vazios"}
    Check -->|falha| Report[["relatório e<br/>pipeline para"]]
    Check -->|ok| Out["5. Saída<br/>manifest.json + uma obra por arquivo"]
    Out --> App["App: OfficialDocsSource"]
    Out --> DB[("PostgreSQL<br/>works / sections")]
```

| Etapa | Decisão | Por quê |
| :--- | :--- | :--- |
| Coleta | Versão fixa (tag/commit) por fonte, registrada em `versionLabel` | reprodutível; a reindexação da mesma versão gera os mesmos ids |
| Normalização | Converter para os 4 tipos de bloco que o leitor já renderiza; o que não couber vira `callout` ou é registrado como lacuna | o leitor não precisa saber de onde veio o conteúdo |
| Tradução | Automática, por bloco, com os mesmos ids do original; sai com o rótulo "tradução automática" até a revisão, e cada bloco guarda o hash do original que traduziu ([11 §5](11-politica-de-conteudo.md#5-tradução-duas-camadas)) | funciona em qualquer aparelho; progresso e grifos valem nas duas edições; versão nova da fonte aponta o que mudou |
| ids | `<obra>/<caminho-do-arquivo>#<âncora>/<índice>` | grifos e progresso sobrevivem a reindexações |
| Validação | Reaproveita os testes de integridade de `core/data/catalog.spec.ts` | a mesma garantia do acervo de demonstração |
| Saída | Manifesto pequeno (lista de obras, temas) + uma obra por arquivo, carregada sob demanda | o bundle não cresce com o acervo |

## 3. O que muda no app

1. **Carregamento assíncrono — feito** ([10, A-3](10-diagnostico-arquitetura.md#a-3--conteúdo-síncrono-por-toda-parte-)). A estante carrega o manifesto na partida e cada obra ao abrir (`resource()` do Angular). O leitor mostra carregando, "obra não encontrada" e erro com "tentar de novo".
2. **Busca.** A busca no texto (`core/reader/search.ts`) varre a obra aberta; a busca no acervo inteiro passa a usar um índice gerado pelo pipeline (ou o full-text do PostgreSQL, ver [03](03-banco-de-dados.md)).
3. **Trilhas.** Continuam apontando para `workId` + `sectionId`, agora de obras oficiais. As trilhas autorais entram como mais uma fonte de `LearningTrack`, sem tocar no leitor.
4. **Coloração de código.** O app colore com um colorizador próprio e simples ([02, seção 8](02-arquitetura-frontend.md#8-código)). Para linguagens que ele não conhece (CMake, YAML, XML de launch files do ROS 2...) ou para mais precisão, a ingestão pode gerar os tokens com uma gramática completa (Shiki, por exemplo, que roda bem fora do navegador) e gravá-los no bloco; o app passa a só desenhá-los.

## 4. Ordem sugerida

1. Piloto: **Google eng-practices** (CC BY 3.0, Markdown, repositório arquivado), escolhido pela [política de conteúdo](11-politica-de-conteudo.md#10-ordem). Original e tradução saem como duas edições da mesma obra.
2. Escrever coleta + normalização para ela, com testes de normalização em `core/`.
3. `OfficialDocsSource` lendo um JSON gerado: `staticContentSource(() => fetch(...))` já resolve o caso de um arquivo só.
4. Manifesto + um arquivo por obra quando o acervo crescer; a interface não muda.
