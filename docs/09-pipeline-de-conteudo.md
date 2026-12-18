# 09 — Pipeline de Conteúdo (documentação oficial)

**Foco atual do produto:** o Lectiolume exibe **documentação técnica oficial** com conforto de leitura, traduzida para o português do Brasil, com o original em inglês como opção. As trilhas próprias (por onde começar na área, arquitetura e engenharia de software, cibersegurança…) são montadas **sobre** a documentação indexada.

> Quais fontes entram, o que cada licença permite, como a tradução é revisada e quando um tema vira obra autoral está em [11 — Política de conteúdo](11-politica-de-conteudo.md). O modelo já tem os campos de crédito (`licenseCode`, `sourceUrl`, `attribution`), que o pipeline preenche com a origem e a versão da fonte.

## 1. O contrato que já existe

A interface toda passa por um único ponto: `ContentSource` (`core/content/content-source.ts`), servido pelo token `CONTENT_SOURCE` (`state/library-store.ts`). Ele é assíncrono: `loadCatalog()` entrega o manifesto (fichas das obras sem o texto, trilhas e glossário) e `loadWork(id)` entrega uma obra quando ela é aberta, ou rejeita com `WorkNotFoundError`. O provider junta duas fontes (`combineSources`): o acervo gerado pelo pipeline (`publishedSource`), que lê `content/manifest.json` na partida e baixa o arquivo de cada obra só quando ela é aberta, e o acervo de demonstração (`DEMO_CONTENT`), num chunk carregado sob demanda, até o lançamento. O caminho é relativo ao `<base href>`, porque no GitHub Pages o app mora em `/Lectiolume/`. Trocar a origem é trocar o provider: **nenhum componente muda**.

```mermaid
flowchart LR
    Http["publishedSource<br/>public/content/manifest.json<br/>+ uma obra por arquivo, ao abrir"] --> Combine["combineSources"]
    Demo["DEMO_CONTENT<br/>(chunk sob demanda; sai no lançamento)"] -.-> Combine
    Combine --> Token(("CONTENT_SOURCE"))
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
        type: paragraph | heading | list | callout | code | table
        segments[] / listItems / codeContent / tableRows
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

Subtítulo (`heading`, níveis 3 e 4) e lista (`list`) entraram com o piloto: as páginas do cppreference usam os dois o tempo todo. O leitor desenha os dois nos dois modos, a busca e o tradutor do navegador os leem, e no Livro Aberto um subtítulo não fica sozinho no pé da página.

## 2. Pipeline

Roda fora do app: `npm run ingest -- <fonte>` (`tools/ingest/ingest.mjs`) faz o que precisa de rede, disco e jsdom, e a conversão fica em funções puras, com testes, em `core/ingest/`:

```mermaid
flowchart LR
    Src[["Fonte oficial<br/>repositório git ou site da doc,<br/>numa versão fixa"]] --> Fetch["1. Coleta<br/>clona/baixa a versão,<br/>registra commit/tag"]
    Fetch --> Parse["2. Normalização<br/>Markdown/HTML → Work/Section/ContentBlock<br/>ids estáveis por caminho + âncora"]
    Parse --> Enrich["3. Enriquecimento<br/>glossário, temas, tempo de leitura"]
    Enrich --> Check{"4. Validação<br/>esquema, ids únicos,<br/>referências do glossário,<br/>blocos vazios"}
    Check -->|falha| Report[["relatório e<br/>pipeline para"]]
    Check -->|ok| Out["5. Saída<br/>manifest.json + uma obra por arquivo"]
    Out --> App["App: publishedSource"]
    Out --> DB[("PostgreSQL<br/>works / sections")]
```

| Etapa | Decisão | Por quê |
| :--- | :--- | :--- |
| Coleta | Versão fixa (tag/commit) por fonte, registrada em `versionLabel` | reprodutível; a reindexação da mesma versão gera os mesmos ids |
| Normalização | Converter para os tipos de bloco que o leitor já desenha; o que não couber é simplificado e contado no relatório da ingestão | o leitor não precisa saber de onde veio o conteúdo |
| Tradução | Automática, por bloco, com os mesmos ids do original; sai com o rótulo "tradução automática" até a revisão, e cada bloco guarda o hash do original que traduziu ([11 §5](11-politica-de-conteudo.md#5-tradução-duas-camadas)) | funciona em qualquer aparelho; progresso e grifos valem nas duas edições; versão nova da fonte aponta o que mudou |
| ids | seção: o caminho da página (`c-language-pointer`); bloco: `<seção>.<âncora>.<n>`, com a âncora do subtítulo acima (ou `intro`) e `n` contado dentro dela | grifos e progresso sobrevivem a reindexações; mudar uma parte da página não mexe nos ids das outras |
| Validação | `validateWork()` (`core/ingest/validate.ts`): fonte que deixa republicar, licença igual à da fonte, crédito com o link da licença, ids únicos e seguros para a URL (até 120 caracteres, o limite do banco), nenhum bloco vazio | obra que falha não é gravada |
| Saída | Manifesto pequeno (lista de obras, temas) + uma obra por arquivo, carregada sob demanda | o bundle não cresce com o acervo |

## 3. O que muda no app

1. **Carregamento assíncrono — feito** ([10, A-3](10-diagnostico-arquitetura.md#a-3--conteúdo-síncrono-por-toda-parte-)). A estante carrega o manifesto na partida e cada obra ao abrir (`resource()` do Angular). O leitor mostra carregando, "obra não encontrada" e erro com "tentar de novo".
2. **Busca.** A busca no texto (`core/reader/search.ts`) varre a obra aberta; a busca no acervo inteiro passa a usar um índice gerado pelo pipeline (ou o full-text do PostgreSQL, ver [03](03-banco-de-dados.md)).
3. **Trilhas.** Continuam apontando para `workId` + `sectionId`, agora de obras oficiais. As trilhas autorais entram como mais uma fonte de `LearningTrack`, sem tocar no leitor.
4. **Coloração de código.** O app colore com um colorizador próprio e simples ([02, seção 8](02-arquitetura-frontend.md#8-código)). Para linguagens que ele não conhece (CMake, YAML, XML de launch files do ROS 2...) ou para mais precisão, a ingestão pode gerar os tokens com uma gramática completa (Shiki, por exemplo, que roda bem fora do navegador) e gravá-los no bloco; o app passa a só desenhá-los.

## 4. Piloto: linguagem C do cppreference

`npm run ingest -- cppreference-c` gera `public/content/cppreference-c/en.json`, a edição original (em inglês) da obra "C language". O plano está em `core/ingest/cppreference-c.ts`.

**Versão fixada.** O arquivo offline oficial de 9 fev. 2025 (`html-book-20250209.tar.xz`, listado em Cppreference:Archives e publicado no GitHub pelo projeto que gera o arquivo). O script recusa um download com sha256 diferente do fixado. O site do cppreference ficou só para leitura durante 2025, então essa versão está perto da atual; uma versão nova é um plano novo (outra data, outro hash), e a licença é lida de novo.

**Recorte e ordem.** Entram `c/language.html`, `c/language/`, `c/preprocessor.html`, `c/preprocessor/`, `c/keyword.html` e `c/comment.html`. A ordem é a do índice da linguagem (`c/language.html`); uma página fora do índice entra logo depois da primeira que a cita. O arquivo grava cada redirecionamento como cópia da página de destino (`types.html` e `compatible_type.html` são a página `type`); o nome oficial vem do `wgPageName` do MediaWiki, e cada página entra uma vez só. Resultado: 106 seções e 4.418 blocos (1.714 parágrafos, 1.401 listas, 712 subtítulos, 537 blocos de código e 54 tabelas). Só `c/language/ndr.html` ("No Diagnostic Required") fica de fora, porque nenhuma página a cita.

**Do HTML para os blocos.**

| No cppreference | No leitor |
| :--- | :--- |
| `h3`, `h4` (com a âncora do MediaWiki) | `heading`, que abre a âncora dos ids seguintes |
| `p`, texto solto, itens numerados (`t-li1`) | `paragraph` |
| `code`, `tt`, `t-c`, `t-spar`, `t-lc` no meio do texto | segmento de código |
| código do GeSHi (`div.mw-geshi`), saída de exemplo | `code`, com a linguagem da classe (`source-c`, `source-text`) |
| quadro de sintaxe (`t-sdsc`) | `code` em C, uma forma por linha, com o número e a versão no fim |
| parâmetros (`t-par`) e "Veja também" (`t-dsc`) | `list` "nome – descrição" |
| texto de uma versão da norma (`t-rev`) | os blocos comuns, com "(since C23)" no fim do primeiro parágrafo |
| `ul`, `ol`, referências à norma | `list`; lista dentro de lista é achatada com travessão |
| tabela comum (`wikitable`) | `table`, numa grade: célula mesclada não desloca as colunas |
| índice da linguagem (`mainpagediv`) | categorias com listas, linha a linha |
| navegação, botão "Run this code", `[edit]`, avisos editoriais do wiki | saem |

**No celular.** O arquivo da obra tem 1,6 MB (207 kB com gzip). Num celular simulado (processador 4× mais lento e rede 4G, Playwright), a estante abre em 1 s com o manifesto de 1 kB. No modo Documentação, a obra abria em 5,1 s, com a tela travada por até 3 s: o navegador montava os 4.418 blocos (1,7 s de script) e calculava o layout de todos (1,5 s de layout, mais pintura). Com `content-visibility: auto` em cada seção, só as seções perto da tela são desenhadas, e a obra abre em 2,2 s (1,1 s com o processador 2× mais lento). O preço é a altura estimada das seções ainda não desenhadas, tratado no leitor ([02 §6](02-arquitetura-frontend.md#6-performance-e-ciclo-de-vida)). O Livro Aberto ainda mede a obra inteira para paginar: 6 s com o processador 4× mais lento, 3 s com 2×.

**O que ainda se perde.** O relatório (`node_modules/.cache/lectio-ingest/cppreference-c.report.json`) conta, por tipo: 1.808 links (o texto fica, o destino sai), 19 avisos editoriais, 14 tabelas com células mescladas, 11 listas aninhadas e 1 bloco de código dentro de item de lista (sai da lista). Links entre seções são o próximo passo do leitor: o segmento ganha um destino, que vira link para a seção ou para o site.

## 5. Ordem sugerida

1. ✅ Piloto: **linguagem C do cppreference** (CC BY-SA 3.0, HTML), que abre o lançamento ([política de conteúdo](11-politica-de-conteudo.md#10-ordem)). O original já sai do pipeline; a tradução (camada 1) é a próxima etapa, como segunda edição da mesma obra.
2. ✅ Coleta + normalização para ela, com testes de normalização em `core/ingest/`.
3. ✅ A obra na estante: a ingestão grava a ficha em `public/content/manifest.json` (`upsertManifest`, em ordem de id), e `publishedSource` lê o manifesto e cada obra ao abrir. Os créditos aparecem na abertura da obra, nos dois modos ([11 §8](11-politica-de-conteudo.md#8-créditos-no-app)). Falta o seletor de idioma, que chega com a tradução.
4. ✅ Manifesto + um arquivo por obra.
