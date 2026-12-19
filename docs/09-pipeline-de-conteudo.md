# 09 — Pipeline de Conteúdo (documentação oficial)

**Foco atual do produto:** o Lectiolume exibe **documentação técnica oficial** com conforto de leitura, traduzida para o português do Brasil, com o original em inglês como opção. As trilhas próprias (por onde começar na área, arquitetura e engenharia de software, cibersegurança…) são montadas **sobre** a documentação indexada.

> Quais fontes entram, o que cada licença permite, como a tradução é revisada e quando um tema vira obra autoral está em [11 — Política de conteúdo](11-politica-de-conteudo.md). O modelo já tem os campos de crédito (`licenseCode`, `sourceUrl`, `attribution`), que o pipeline preenche com a origem e a versão da fonte.

## 1. O contrato que já existe

A interface toda passa por um único ponto: `ContentSource` (`core/content/content-source.ts`), servido pelo token `CONTENT_SOURCE` (`state/library-store.ts`). Ele é assíncrono: `loadCatalog()` entrega o manifesto (fichas das obras sem o texto, trilhas e glossário) e `loadWork(id, idioma?)` entrega uma obra quando ela é aberta, na edição do idioma pedido se a obra tiver uma (senão, na padrão), ou rejeita com `WorkNotFoundError`. O provider junta duas fontes (`combineSources`): o acervo gerado pelo pipeline (`publishedSource`), que lê `content/manifest.json` na partida e baixa o arquivo de cada obra só quando ela é aberta, e o acervo de demonstração (`DEMO_CONTENT`), num chunk carregado sob demanda, até o lançamento. O caminho é relativo ao `<base href>`, porque no GitHub Pages o app mora em `/Lectiolume/`. Trocar a origem é trocar o provider: **nenhum componente muda**.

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
        language, topics[]
        licenseCode, sourceUrl, attribution
        series?
    }
    class WorkEdition {
        language
        kind: original | translation
        file
    }
    class Section {
        id, order, title, estimatedMin
    }
    class ContentBlock {
        id
        type: paragraph | heading | list | callout | code | table | cards | quiz
        segments[] / listItems / codeContent / tableRows / tableCaption
        indent? collapsed? runnable? runWith?
    }
    class TextSegment {
        text
        glossaryTerm? mark? code? link?
    }
    Work "1" *-- "0..n" WorkEdition : editions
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

`npm run ingest -- cppreference-c` gera a série "Linguagem C": 8 volumes por assunto, as fichas e a trilha no manifesto. Cada volume tem duas edições, cada uma num arquivo:

- `public/content/cppreference-c/<volume>.pt-BR.json`: a tradução, que abre por padrão;
- `public/content/cppreference-c/<volume>.en.json`: o original.

A apresentação, os cartões e os exercícios são escritos para o Lectiolume nos dois idiomas. O plano está em `core/ingest/cppreference-c.ts`.

**Versão fixada.** O arquivo offline oficial de 9 fev. 2025 (`html-book-20250209.tar.xz`, listado em Cppreference:Archives e publicado no GitHub pelo projeto que gera o arquivo). O script recusa um download com sha256 diferente do fixado. O site do cppreference ficou só para leitura durante 2025, então essa versão está perto da atual; uma versão nova é um plano novo (outra data, outro hash), e a licença é lida de novo.

**Recorte e ordem.** Entram `c/language.html`, `c/language/`, `c/preprocessor.html`, `c/preprocessor/`, `c/keyword.html` e `c/comment.html`. A ordem é a do índice da linguagem (`c/language.html`); uma página fora do índice entra logo depois da primeira que a cita. O arquivo grava cada redirecionamento como cópia da página de destino (`types.html` e `compatible_type.html` são a página `type`); o nome oficial vem do `wgPageName` do MediaWiki, e cada página entra uma vez só. Só `c/language/ndr.html` ("No Diagnostic Required") fica de fora, porque nenhuma página a cita.

**Volumes por assunto.** Os assuntos vêm do próprio índice da linguagem (`indexCategories`): cada página de assunto e as páginas listadas sob ela vão para o volume do assunto, e uma página fora do índice vai para o volume da página que a citou primeiro (`assignVolumes`). O plano ajusta o resto (`series` em `cppreference-c.ts`):

- a ordem de estudo: conceitos básicos (com as palavras-chave), expressões, statements (arquivo `comandos`), declarações, inicialização, funções, pré-processador e diversos; expressões vêm antes de statements, e declarações antes de inicialização;
- `follows`: página fora do índice que a ordem de leitura poria longe do assunto (`typeof` entra depois de `typedef`; as sequências de escape, depois das constantes de caractere);
- `merges`: página quase vazia entra no fim de outra, antes das partes de referência, com um subtítulo próprio (`auto`, de um parágrafo, entra em "Storage-class specifiers"); os ids dos blocos não mudam, e os links para ela levam ao subtítulo;
- `drop`: o índice da linguagem sai; a apresentação de cada volume e a trilha fazem o papel dele.

| Volume | Páginas | Blocos | Exemplos executáveis | gzip (pt-BR) |
| :--- | ---: | ---: | ---: | ---: |
| Conceitos básicos de C | 19 | 900 | 13 | 58 kB |
| Expressões em C | 25 | 1.345 | 34 | 75 kB |
| Statements em C | 11 | 377 | 11 | 16 kB |
| Declarações em C | 27 | 952 | 23 | 56 kB |
| Inicialização em C | 4 | 182 | 5 | 12 kB |
| Funções em C | 6 | 239 | 3 | 14 kB |
| O pré-processador de C | 8 | 330 | 4 | 22 kB |
| Tópicos diversos de C | 4 | 137 | 1 | 12 kB |

Os blocos contam a apresentação, os exercícios e as notas dos exemplos. Cada edição tem 104 páginas, 120 seções e 4.462 blocos; a tabela mostra os tamanhos da edição em português (gzip padrão do Node), e a em inglês fica até 3 kB menor.

**Guia nos dois idiomas.** Cada volume tem um arquivo por idioma, em `core/ingest/c-guide/pt/` e `core/ingest/c-guide/en/`: o título e o resumo da estante, o objetivo na trilha, os parágrafos da apresentação, uma linha por página (o texto do cartão) e de 4 a 6 exercícios, cada um com a página que explica o assunto. A marcação é mínima: `` `código` `` e `[rótulo](c/language/pointer.html#âncora)`, com o caminho a partir da raiz do arquivo offline; o mesmo resolvedor dos links da fonte troca pelo destino no acervo. A apresentação abre o volume (texto, "Como ler", os cartões e o caminho seguinte) e os exercícios o fecham. Cada edição recebe o guia no seu idioma; o português segue o mesmo [glossário](../content/glossario-de-traducao.md) da tradução. A ingestão recusa o guia com página sem cartão, cartão de página de fora do volume, exercício sem resposta válida ou volume sem exercícios. Os exercícios precisam de revisão técnica antes do lançamento ([11 §6](11-politica-de-conteudo.md#6-obras-autorais)).

**Tradução.** A edição em português sai do original bloco a bloco, com os mesmos ids. O texto vem de `content/translations/cppreference-c/pt-BR/`, um arquivo por página, mais o dicionário `_comum.txt` ([11 §5](11-politica-de-conteudo.md#camada-1-tradução-automática-na-importação)). A ingestão confere que cada bloco traduzido tem o mesmo código e os mesmos links do original. Um bloco cujo original mudou volta a faltar e fica em inglês até ser traduzido de novo. Hoje as 104 páginas estão traduzidas: o relatório dá 3.820 blocos traduzidos, 0 faltando e 0 desatualizados.

**Exemplos com ajuste.** Todo programa completo (tem `main`) ganha o botão Executar, que abre o exemplo no Compiler Explorer com o GCC 16 e `-O2 -Wall`. Todos os programas foram compilados e rodados com essas opções. Os que não rodam como estão têm uma regra em `core/ingest/cppreference-c-examples.ts`, achada pela página e por um trecho do código. Cada regra faz uma destas coisas:

- **Tira o botão** (`runnable: false`) de 12 exemplos: trechos que não compilam sozinhos, exemplos com vários arquivos, um que não liga, um erro de compilação de propósito, os tipos imaginários e um loop sem fim.
- **Troca as opções**: 3 exemplos anteriores ao C23 rodam com `-std=c17`.
- **Troca o compilador**: 2 exemplos rodam com o Clang. Nos dois, o texto da página diz para escolher o Clang para ver a saída mostrada.

O tipo da regra obriga a uma das duas primeiras: tirar o botão ou dizer como rodar. Quando o leitor precisa saber do ajuste, a regra põe uma nota do Lectiolume logo depois do exemplo, nos dois idiomas. Com as regras, os 94 exemplos com o botão compilam. Três terminam com código diferente de 0 de propósito: o `exit(2)` de `_Noreturn`, a chamada de sistema do exemplo de `asm` e o `assert` que falha em `#line`.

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
| expoente (`sup`, `t-su`) | algarismos e sinais sobrescritos (10⁴, 2ⁿ); o resto com circunflexo (2^RHS) |
| definição recuada (`dl`/`dd`) | os blocos com `indent`, um nível por `dd` |
| LaTeX escondido do MathJax (`.mjax`) | sai: a página traz a mesma fórmula em texto logo depois |
| `ul`, `ol`, referências à norma | `list`; lista dentro de lista é achatada com travessão |
| tabela de uma linha que só arruma uma lista em colunas (as palavras-chave) | `list`, uma linha por item, com os links |
| tabela comum (`wikitable`) | `table`, numa grade: célula mesclada repete o texto em cada linha que ocupa, e as quebras de linha da célula ficam |
| índice da linguagem (`mainpagediv`) | categorias com listas, linha a linha |
| navegação, botão "Run this code", `[edit]`, avisos editoriais do wiki | saem; o leitor tem o próprio botão Executar |

**No celular.** Medido em 18/dez/2026, com a edição em inglês, antes da tradução. Num celular simulado (processador 4× mais lento e rede 4G, Playwright, com o build de produção), a estante abre em 1 s com o manifesto de 15 kB (2 kB com gzip). Antes da divisão, a obra era um arquivo só de 1,6 MB (207 kB com gzip): abria em 2,6 s no modo Documentação e levava 6,2 s para paginar no Livro Aberto, com a tela travada por até 3,4 s, porque o livro mede a obra inteira. Com os volumes, o maior (Expressões, 1.365 blocos, 72 kB com gzip) abre em 2,1 s e pagina em 2,0 s (tarefa mais longa: 1,6 s); um volume médio (Comandos) abre em 1,5 s e pagina em 0,9 s. Com o processador 2× mais lento, Expressões abre em 1,5 s e pagina em 1,1 s. No modo Documentação, só as seções perto da tela são desenhadas (`content-visibility: auto`); o preço é a altura estimada das que ainda não foram, tratado no leitor ([02 §6](02-arquitetura-frontend.md#6-performance-e-ciclo-de-vida)).

**O que ainda se perde.** O relatório (`node_modules/.cache/lectio-ingest/cppreference-c.report.json`) conta, por tipo: 19 avisos editoriais, 14 tabelas com células mescladas, 11 listas aninhadas e 1 bloco de código dentro de item de lista (sai da lista). As células de tabela são texto puro: o link dentro delas fica só com o texto.

## 5. Ordem sugerida

1. ✅ Piloto: **linguagem C do cppreference** (CC BY-SA 3.0, HTML), que abre o lançamento ([política de conteúdo](11-politica-de-conteudo.md#10-ordem)). O original e a tradução (camada 1) saem do pipeline como duas edições da mesma obra, e o português é a padrão.
2. ✅ Coleta + normalização para ela, com testes de normalização em `core/ingest/`.
3. ✅ A obra na estante: a ingestão grava as fichas em `public/content/manifest.json` (`updateManifest`: os volumes de uma série em ordem, trocando os da edição anterior, e as trilhas), e `publishedSource` lê o manifesto e cada volume ao abrir. Os créditos aparecem na abertura da obra, nos dois modos ([11 §8](11-politica-de-conteudo.md#8-créditos-no-app)). O aviso no topo do volume troca de edição ("Ver original" e "Ver tradução").
4. ✅ Manifesto + um arquivo por obra.
