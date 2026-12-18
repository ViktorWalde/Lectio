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
3. **Trilhas.** Continuam apontando para `workId` + `sectionId`, agora de obras oficiais. A ingestão grava as trilhas das séries no manifesto (`tracks`), e `publishedSource` as entrega junto com as fichas: a trilha "Linguagem C" tem um passo por volume.
4. **Coloração de código.** O app colore com um colorizador próprio e simples ([02, seção 8](02-arquitetura-frontend.md#8-código)). Para linguagens que ele não conhece (CMake, YAML, XML de launch files do ROS 2...) ou para mais precisão, a ingestão pode gerar os tokens com uma gramática completa (Shiki, por exemplo, que roda bem fora do navegador) e gravá-los no bloco; o app passa a só desenhá-los.

## 4. Piloto: linguagem C do cppreference

`npm run ingest -- cppreference-c` gera a série "Linguagem C": 8 volumes por assunto, um arquivo cada (`public/content/cppreference-c/<volume>.en.json`), as fichas e a trilha no manifesto. O texto das páginas é a edição original (em inglês); a apresentação, os cartões e os exercícios são escritos para o Lectiolume, em português. O plano está em `core/ingest/cppreference-c.ts`.

**Versão fixada.** O arquivo offline oficial de 9 fev. 2025 (`html-book-20250209.tar.xz`, listado em Cppreference:Archives e publicado no GitHub pelo projeto que gera o arquivo). O script recusa um download com sha256 diferente do fixado. O site do cppreference ficou só para leitura durante 2025, então essa versão está perto da atual; uma versão nova é um plano novo (outra data, outro hash), e a licença é lida de novo.

**Recorte e ordem.** Entram `c/language.html`, `c/language/`, `c/preprocessor.html`, `c/preprocessor/`, `c/keyword.html` e `c/comment.html`. A ordem é a do índice da linguagem (`c/language.html`); uma página fora do índice entra logo depois da primeira que a cita. O arquivo grava cada redirecionamento como cópia da página de destino (`types.html` e `compatible_type.html` são a página `type`); o nome oficial vem do `wgPageName` do MediaWiki, e cada página entra uma vez só. Só `c/language/ndr.html` ("No Diagnostic Required") fica de fora, porque nenhuma página a cita.

**Volumes por assunto.** Os assuntos vêm do próprio índice da linguagem (`indexCategories`): cada página de assunto e as páginas listadas sob ela vão para o volume do assunto, e uma página fora do índice vai para o volume da página que a citou primeiro (`assignVolumes`). O plano ajusta o resto (`series` em `cppreference-c.ts`):

- a ordem de estudo: conceitos básicos (com as palavras-chave), expressões, comandos, declarações, inicialização, funções, pré-processador e diversos; expressões vêm antes de comandos, e declarações antes de inicialização;
- `follows`: página fora do índice que a ordem de leitura poria longe do assunto (`typeof` entra depois de `typedef`; as sequências de escape, depois das constantes de caractere);
- `merges`: página quase vazia entra no fim de outra, antes das partes de referência, com um subtítulo próprio (`auto`, de um parágrafo, entra em "Storage-class specifiers"); os ids dos blocos não mudam, e os links para ela levam ao subtítulo;
- `drop`: o índice da linguagem sai; a apresentação de cada volume e a trilha fazem o papel dele.

| Volume | Páginas | Blocos | Exemplos executáveis | gzip |
| :--- | ---: | ---: | ---: | ---: |
| Conceitos básicos de C | 19 | 914 | 17 | 56 kB |
| Expressões em C | 25 | 1.365 | 35 | 72 kB |
| Comandos em C | 11 | 378 | 13 | 16 kB |
| Declarações em C | 27 | 958 | 24 | 54 kB |
| Inicialização em C | 4 | 182 | 5 | 12 kB |
| Funções em C | 6 | 239 | 7 | 14 kB |
| O pré-processador de C | 8 | 330 | 5 | 22 kB |
| Tópicos diversos de C | 4 | 137 | 1 | 12 kB |

Os blocos contam a apresentação e os exercícios. No total: 104 páginas, 120 seções e 4.503 blocos.

**Guia em português.** Cada volume tem um arquivo em `core/ingest/c-guide/`: o título e o resumo da estante, o objetivo na trilha, os parágrafos da apresentação, uma linha por página (o texto do cartão) e de 4 a 6 exercícios, cada um com a página que explica o assunto. A marcação é mínima: `` `código` `` e `[rótulo](c/language/pointer.html#âncora)`, com o caminho a partir da raiz do arquivo offline; o mesmo resolvedor dos links da fonte troca pelo destino no acervo. A apresentação abre o volume (texto, "Como ler", os cartões e o caminho seguinte) e os exercícios o fecham. As duas seções têm `language: 'pt-BR'`, e o tradutor do navegador não mexe nelas. A ingestão recusa o guia com página sem cartão, cartão de página de fora do volume, exercício sem resposta válida ou volume sem exercícios. Os exercícios precisam de revisão técnica antes do lançamento ([11 §6](11-politica-de-conteudo.md#6-obras-autorais)).

**Links.** A conversão guarda o `href` de cada link (inclusive o de código, como `printf`, e o dos nomes nas listas "veja também"); depois de dividir em volumes, `buildSeries` troca cada um pelo destino:

- página publicada → `{ workId, sectionId, blockId }`, com o bloco da âncora quando ele existe (o subtítulo `Null_pointers` é o bloco `c-language-pointer.Null_pointers.0`);
- página de palavra-chave (`c/keyword/break.html`, fora do recorte) → a página que ela cita primeiro (`aliasDirs`);
- o resto → a página no site (`https://en.cppreference.com/w/...`), numa aba nova; links externos ficam como estão;
- link para a própria seção sem âncora e o que não é página (imagem, `javascript:`) saem.

Resultado: 1.625 links que abrem no leitor, 597 para o site e 42 retirados. A ingestão recusa link interno para seção ou bloco que não existe.

**Do HTML para os blocos.**

| No cppreference | No leitor |
| :--- | :--- |
| `h3`, `h4` (com a âncora do MediaWiki) | `heading`, que abre a âncora dos ids seguintes; "References", "Defect reports" e "External links" começam recolhidos (`collapsed`) |
| `p`, texto solto, itens numerados (`t-li1`) | `paragraph` |
| `a` | segmento com `link` |
| `code`, `tt`, `t-c`, `t-spar`, `t-lc` no meio do texto | segmento de código (com o link, se houver) |
| código do GeSHi (`div.mw-geshi`), saída de exemplo | `code`, com a linguagem da classe (`source-c`, `source-text`); programa completo (tem `main`) ganha `runnable` |
| quadro de sintaxe (`t-sdsc`) | `code` em C, uma forma por linha, com o número e a versão no fim |
| parâmetros (`t-par`) e "Veja também" (`t-dsc`) | `list` "nome – descrição" |
| texto de uma versão da norma (`t-rev`) | os blocos comuns, com "(since C23)" no fim do primeiro parágrafo |
| `ul`, `ol`, referências à norma | `list`; lista dentro de lista é achatada com travessão |
| tabela de uma linha que só arruma uma lista em colunas (as palavras-chave) | `list`, uma linha por item, com os links |
| tabela comum (`wikitable`) | `table`, numa grade: célula mesclada não desloca as colunas |
| índice da linguagem (`mainpagediv`) | categorias com listas, linha a linha |
| navegação, botão "Run this code", `[edit]`, avisos editoriais do wiki | saem; o leitor tem o próprio botão Executar |

**No celular.** Num celular simulado (processador 4× mais lento e rede 4G, Playwright, com o build de produção), a estante abre em 1 s com o manifesto de 15 kB (2 kB com gzip). Antes da divisão, a obra era um arquivo só de 1,6 MB (207 kB com gzip): abria em 2,6 s no modo Documentação e levava 6,2 s para paginar no Livro Aberto, com a tela travada por até 3,4 s, porque o livro mede a obra inteira. Com os volumes, o maior (Expressões, 1.365 blocos, 72 kB com gzip) abre em 2,1 s e pagina em 2,0 s (tarefa mais longa: 1,6 s); um volume médio (Comandos) abre em 1,5 s e pagina em 0,9 s. Com o processador 2× mais lento, Expressões abre em 1,5 s e pagina em 1,1 s. No modo Documentação, só as seções perto da tela são desenhadas (`content-visibility: auto`); o preço é a altura estimada das que ainda não foram, tratado no leitor ([02 §6](02-arquitetura-frontend.md#6-performance-e-ciclo-de-vida)).

**O que ainda se perde.** O relatório (`node_modules/.cache/lectio-ingest/cppreference-c.report.json`) conta, por tipo: 19 avisos editoriais, 14 tabelas com células mescladas, 11 listas aninhadas e 1 bloco de código dentro de item de lista (sai da lista). As células de tabela são texto puro: o link dentro delas fica só com o texto.

## 5. Ordem sugerida

1. ✅ Piloto: **linguagem C do cppreference** (CC BY-SA 3.0, HTML), que abre o lançamento ([política de conteúdo](11-politica-de-conteudo.md#10-ordem)). O original já sai do pipeline; a tradução (camada 1) é a próxima etapa, como segunda edição da mesma obra.
2. ✅ Coleta + normalização para ela, com testes de normalização em `core/ingest/`.
3. ✅ A obra na estante: a ingestão grava as fichas em `public/content/manifest.json` (`updateManifest`: os volumes de uma série em ordem, trocando os da edição anterior, e as trilhas), e `publishedSource` lê o manifesto e cada volume ao abrir. Os créditos aparecem na abertura da obra, nos dois modos ([11 §8](11-politica-de-conteudo.md#8-créditos-no-app)). Falta o seletor de idioma, que chega com a tradução.
4. ✅ Manifesto + um arquivo por obra.
