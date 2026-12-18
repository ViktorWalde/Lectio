# 11 — Política de conteúdo: fontes, tradução e obras autorais

Decidida em dez/2026, quando o acervo de demonstração começou a dar lugar a conteúdo real. Ela substitui a nota "licenciamento fora do escopo" que estava no [01](01-visao-geral-e-ergonomia.md), no [05](05-roadmap.md) e no [09](09-pipeline-de-conteudo.md).

> Não é parecer jurídico. A licença de cada fonte foi lida na própria fonte e é lida de novo a cada versão nova fixada.

## 1. Decisões

1. **Publicamos o texto de uma fonte só quando a licença permite**, com o crédito visível no app.
2. **O que a licença não deixa republicar vira obra autoral.** O texto é escrito do zero, com exemplos próprios, e cita a fonte com link.
3. **O foco é o português do Brasil.** Uma obra de fonte em inglês ganha tradução automática na importação, revisada aos poucos, e o original em inglês fica disponível como opção de leitura. No leitor, um ícone usa o tradutor nativo do navegador para traduzir na hora ([§ 5](#5-tradução-duas-camadas)).
4. **O lançamento é com C e C++.** O lançamento traz a referência da linguagem C e da linguagem C++ do cppreference; as bibliotecas padrão entram em levas depois. Até lá, o site no GitHub Pages é uma prévia, publicada só à mão ([§ 10](#10-ordem)).

## 2. Três tipos de obra

| Tipo | O que é | Idioma | Crédito no app |
| :--- | :--- | :--- | :--- |
| **Original** | Texto da fonte, numa versão fixa, sem mudanças | o da fonte (hoje, inglês) | autor ou editor, licença, versão e link da fonte |
| **Tradução** | Tradução automática de um original, revisada aos poucos | pt-BR | "Tradução de *título*, de *autor*", a mesma licença do original, o que mudou e o rótulo "tradução automática" nos blocos ainda não revisados |
| **Autoral** | Escrita para o Lectiolume | pt-BR | autores, referências citadas e licença da obra (a definir) |

Original e tradução são **duas edições da mesma obra**: mesmas seções, mesmos blocos e mesmos ids ([§ 7](#7-idiomas-no-app)).

## 3. Como decidir o uso de uma fonte

```mermaid
flowchart TD
    F["Fonte nova"] --> C{"Licença lida e<br/>confirmada na fonte?"}
    C -->|não| R["Referência<br/>obra autoral que cita a fonte"]
    C -->|sim| P{"A licença deixa<br/>republicar e traduzir?"}
    P -->|não| R
    P -->|sim| T["Importar o original<br/>e publicar a tradução"]
```

A regra está no código e é testada:

- `core/content/licenses.ts` lista as licenças analisadas e diz o que cada uma permite e exige.
- `core/content/source-catalog.ts` registra as fontes avaliadas, com o link onde a licença foi lida e o mês da leitura.
- `sourceUse()` (`core/content/sources.ts`) decide entre `translate` e `reference`. Fonte com licença não analisada, ou ainda não confirmada na fonte, fica como referência.
- A tradução sai **na mesma licença do original** (`translationLicense()`). Isso cumpre o CompartilhaIgual (BY-SA, GFDL) sem análise caso a caso.
- Licença NãoComercial (NC) conta como "não deixa": o projeto não fica preso a nunca ter uso comercial.

## 4. Fontes avaliadas (dez/2026)

| Fonte | Tema | Licença | Uso |
| :--- | :--- | :--- | :--- |
| [cppreference.com](https://en.cppreference.com/) | C e C++ | CC BY-SA 3.0 (também GFDL) | traduzir (**piloto**: linguagem C); o FAQ pede link de volta |
| [GNU C Intro and Reference Manual](https://www.gnu.org/software/c-intro-and-ref/) | C | GFDL 1.3, com seção invariante | traduzir, por último (obrigações pesadas) |
| [C++ Core Guidelines](https://isocpp.github.io/CppCoreGuidelines/) | C++ | própria: "só uso pessoal ou interno" | referência |
| [Documentação do Kotlin](https://kotlinlang.org/docs/) | Kotlin | Apache 2.0 | traduzir |
| [Dev.java](https://dev.java/learn/) | Java | UPL, segundo o README; sem arquivo de licença | referência até a Oracle confirmar |
| [The Java Tutorials](https://docs.oracle.com/javase/tutorial/) | Java | termos da Oracle, não confirmados | referência |
| [Google eng-practices](https://google.github.io/eng-practices/) | Engenharia de software | CC BY 3.0 | traduzir |
| [Software Engineering at Google](https://abseil.io/resources/swe-book) | Engenharia de software | CC BY-NC-ND 4.0 | referência |
| [The Architecture of Open Source Applications](https://aosabook.org/en/) | Arquitetura | CC BY 3.0 | traduzir; crédito por capítulo |
| [arc42](https://arc42.org/) | Arquitetura | CC BY-SA 4.0 | traduzir |

Para as obras autorais, as **normas ISO de C e C++** são citadas pelo número da seção e nunca reproduzidas.

Para incluir uma fonte nova: ler a licença na própria fonte, cadastrar a licença em `licenses.ts` se for nova e a fonte em `source-catalog.ts`. O teste do catálogo recusa licença não analisada.

## 5. Tradução: duas camadas

```mermaid
flowchart LR
    O["Original<br/>(inglês)"] --> A["Camada 1 · na importação<br/>tradução automática, uma vez por versão"]
    A --> P["Edição em português<br/>rótulo: tradução automática"]
    P -->|"revisão humana, aos poucos"| R["Bloco revisado<br/>sem rótulo"]
    L["Obra aberta no leitor"] --> N["Camada 2 · ícone no leitor<br/>tradutor nativo do navegador"]
    N --> T["Outro idioma, na hora<br/>rótulo: traduzido pelo navegador"]
```

**Regras das duas camadas**

- **A unidade é o bloco.** A tradução mantém a estrutura do original: mesmas seções, mesmos blocos, mesmos ids.
- **Código não muda.** Blocos de código, código no meio do texto e termos do glossário ficam como estão.
- **Nomes de API, palavras-chave e identificadores ficam em inglês.**
- **Tradução de máquina sempre aparece rotulada**, com um jeito de ver o original.

### Camada 1: tradução automática na importação

- O pipeline traduz cada bloco uma vez por versão da fonte e publica a edição em português com o rótulo "tradução automática". Funciona em qualquer aparelho e navegador, não custa nada a quem lê, e a busca e a paginação do livro funcionam como no original.
- Um glossário de tradução fixa os termos técnicos (por exemplo, "ponteiro inteligente" ou *smart pointer*), para a mesma palavra sair igual em todas as obras.
- **A revisão humana é melhoria gradual, não pré-requisito.** Cada bloco tem um estado, `automática` ou `revisada`, e o bloco revisado perde o rótulo.
- **Cada bloco traduzido guarda o hash do texto original que traduziu.** Quando uma versão nova da fonte é fixada, os blocos cujo original mudou são traduzidos de novo e voltam para `automática`.
- O motor de tradução é escolhido com o piloto (um modelo local ou um serviço). Ele roda uma vez por versão, não a cada leitura.

### Camada 2: tradutor nativo do navegador, por um ícone no leitor

- Um ícone de tradução no leitor traduz a obra aberta para o outro idioma (pt-BR ⇄ inglês), na hora. Serve para o que ainda não tem tradução e para ler em inglês as obras autorais.
- Usa o tradutor embutido no navegador (Translator API), que roda no próprio aparelho: o texto não sai dele. O modelo baixa uma vez, no primeiro uso, e o ícone mostra o progresso.
- **O ícone só aparece onde o navegador tem o tradutor:** hoje Chrome e Edge no computador, e Chrome no Android a partir da versão 161. No iPhone, no Safari e no Firefox ele não aparece, e a camada 1 cobre esses leitores.
- Traduz primeiro a seção aberta e depois o resto, bloco a bloco. O resultado fica guardado enquanto o app está aberto.
- O leitor mostra "Traduzido pelo navegador" no topo da obra, e o mesmo ícone volta ao original.
- **Feito (dez/2026)**, nos dois modos de leitura. Detalhes em [02 §9](02-arquitetura-frontend.md#9-tradutor-nativo-do-navegador).

## 6. Obras autorais

- Escritas do zero, com estrutura e exemplos próprios. Não são tradução nem paráfrase próxima de um texto que não podemos republicar: esse texto entra como referência, com link para a seção.
- Afirmações técnicas citam a fonte primária: norma, documentação oficial ou livro.
- Passam por revisão técnica antes de publicar.
- Usam o mesmo pipeline: Markdown normalizado nos mesmos tipos de bloco que o leitor já desenha.
- **A definir:** a licença das obras autorais.
- **Guia em volta de uma obra traduzível** (a apresentação, os cartões e os exercícios de cada volume da linguagem C): é texto nosso, mas publicado junto com o texto da fonte, como parte da adaptação. Por isso segue a licença da obra (a CC BY-SA 3.0 exige isso da adaptação), e o crédito no fim do volume diz o que foi escrito para o Lectiolume. Passa pela mesma revisão técnica das obras autorais; os exercícios, principalmente, antes do lançamento.

## 7. Idiomas no app

- O idioma preferido é pt-BR por padrão. Quando a obra tem as duas edições, o leitor troca para o original e volta. Onde o navegador tem tradutor nativo, o ícone da [camada 2](#camada-2-tradutor-nativo-do-navegador-por-um-ícone-no-leitor) traduz na hora.
- O manifesto lista as edições de cada obra (idioma e estado).
- Progresso, grifos, links de trecho e etapas de trilha usam o id do bloco, então valem nas duas edições. O trecho guardado num grifo fica no idioma em que ele foi feito.
- A busca procura na edição aberta.
- O modelo ganha o idioma e o tipo de cada edição (original, tradução, autoral ou demonstração). O banco já tem `works.language_code` e ganha a ligação entre o original e a tradução.

## 8. Créditos no app

- **Abertura da obra:** autor ou editor, licença com link, versão da fonte e um link "ver original". Numa tradução, também "Tradução de *título*, de *autor*".
- **Fim da obra:** o aviso completo que a licença exige (o campo `attribution`), com o que mudou.
- **Estante:** cada ficha mostra a licença, como já faz.
- **Página "Créditos e licenças":** todas as fontes do acervo, saídas do catálogo, e as cópias integrais que algumas licenças exigem (GFDL, Apache).
- **Validação:** o pipeline e o CI recusam obra sem licença analisada, sem fonte ou sem crédito.

## 9. Onde cada coisa fica

```text
src/app/core/content/
  licenses.ts                    licenças analisadas: o que permitem e o que exigem
  sources.ts                     regra de uso (traduzir ou só citar)
  source-catalog.ts              fontes avaliadas, com a evidência da licença
src/app/core/ingest/             normalização: HTML da fonte → seções e blocos, volumes, links, validação
  c-guide/                       guia da linguagem C: apresentação, cartões e exercícios, um arquivo por volume
content/                         (a criar com a tradução)
  translations/<fonte>/pt-BR/    tradução por bloco: texto, estado e hash do original
  authored/<obra>/               obras autorais em Markdown
  glossario-de-traducao.md       termos com tradução fixa
tools/ingest/                    coleta (versão fixa, hash conferido) e gravação: npm run ingest
public/content/                  saída gerada: o manifesto e um arquivo por edição
```

## 10. Ordem

**Até o lançamento**

1. ✅ **Ícone do tradutor nativo no leitor** (camada 2). Não depende do pipeline: já traduz o acervo de demonstração para o inglês.
2. **Piloto: linguagem C do cppreference.** ✅ Versão fixada: o arquivo offline oficial de 9 fev. 2025. ✅ Original importado pelo pipeline e dividido em 8 volumes por assunto, com links entre as páginas, partes recolhíveis, botão de executar os exemplos e um guia em português (apresentação e exercícios) em cada volume ([09 §4](09-pipeline-de-conteudo.md#4-piloto-linguagem-c-do-cppreference)). Falta a revisão técnica do guia. Falta a tradução automática (camada 1); o motor é escolhido comparando opções numa amostra desse piloto.
3. **Com o piloto:** ✅ a obra na estante, com os créditos na abertura e no fim ([09 §5](09-pipeline-de-conteudo.md#5-ordem-sugerida)). Falta o seletor de idioma e a página "Créditos e licenças". O acervo de demonstração sai do site.
4. **Linguagem C++ do cppreference.**
5. **Lançamento:** publicar à mão pelo workflow do Pages ([08](08-qualidade-e-ci.md#publicação-no-github-pages)).

**Depois do lançamento**

6. **Bibliotecas padrão de C e C++** (cppreference), em levas.
7. **Google eng-practices** e **documentação do Kotlin.**
8. **AOSA e arc42** (arquitetura).
9. **Obras autorais:** boas práticas de C++ moderno (Core Guidelines e norma como referência), Java (enquanto a licença do dev.java não for confirmada) e engenharia de software (Software Engineering at Google como referência).
10. **GNU C manual,** por último.

Decisões pendentes: a licença das obras autorais, quem revisa as traduções e o guia da linguagem C, e o motor da tradução na importação.
