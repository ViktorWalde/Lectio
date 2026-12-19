# 08 — Qualidade e CI

Toda mudança passa pelos mesmos portões, localmente e na CI. Cada job da CI roda **o mesmo script npm** que se usa na máquina, então "passa aqui, quebra lá" só acontece por ambiente, nunca por comando diferente.

## 1. Portões

| Portão | Comando | Pega | Tempo |
| :--- | :--- | :--- | ---: |
| Formato | `npm run format:check` | estilo divergente do Prettier | ~2 s |
| Lint | `npm run lint` | fronteira de camada violada, complexidade, função longa, componente sem OnPush, template inacessível | ~5 s |
| Orçamento de arquivos | `npm run lint:budgets` | arquivo crescendo além do seu papel (god file) | <1 s |
| Unidade | `npm test` | regra pura, store ou componente quebrado (360 testes em 58 arquivos) | ~3 s |
| Build | `npm run build` | erro de template/tipo, bundle ou CSS acima do orçamento | ~4 s |
| E2E funcional | `npm run e2e` | fluxo quebrado em desktop e celular (44 cenários × 2, Chromium; 3 pulam no viewport em que não se aplicam) | ~55 s |
| Regressão visual | `npm run e2e:visual` | qualquer pixel diferente em 51 screenshots de 21 cenários (26 no desktop, 25 no celular) | ~30 s |
| Banco | `npm run db:check` | schema/seed não idempotente, consulta errada | ~10 s |

`npm run check` roda os cinco primeiros de uma vez. É o mínimo antes de abrir um PR.

## 2. Pipeline

```mermaid
flowchart LR
    PR(["push / pull request"]) --> Q & E & V & DB
    subgraph Q["qualidade"]
        direction TB
        q1["format:check"] --> q2["lint"] --> q3["lint:budgets"] --> q4["test"] --> q5["build"]
    end
    subgraph E["e2e"]
        direction TB
        e1["playwright install chromium"] --> e2["e2e desktop + mobile"]
    end
    subgraph V["visual"]
        direction TB
        v1["imagem mcr.microsoft.com/playwright<br/>(mesma versão do @playwright/test)"] --> v2["e2e:visual"]
    end
    subgraph DB["banco (matriz)"]
        direction TB
        d1["PostgreSQL 18"]
        d2["PostgreSQL 15"]
    end
    E -. falha .-> A[["artefato: relatório + traces"]]
    V -. falha .-> A2[["artefato: imagens esperada / obtida / diff"]]
```

Os quatro jobs correm em paralelo (`.github/workflows/ci.yml`). Push novo no mesmo branch cancela a execução anterior.

### Publicação no GitHub Pages

`.github/workflows/pages.yml` publica o app **só à mão**: Actions → Pages → Run workflow, na `main`. Entrar na `main` não publica. Desde 18/12/2026 o site está no ar como prévia (a linguagem C e o acervo de demonstração); o lançamento é com a linguagem C e C++ ([11 §10](11-politica-de-conteudo.md#10-ordem)). Uma vez por repositório: Settings → Pages → Source: **GitHub Actions**.

1. `ng build --base-href /<repositório>/`: o caminho vem do próprio Pages (`configure-pages`), então renomear o repositório não quebra o site.
2. `npm run pages:prepare` (`scripts/prepare-pages.mjs`):
   - copia `index.html` para `404.html`. O Pages não reescreve rotas: para `/ler/obra/secao` ele serve o `404.html` (com status 404), que carrega o app, e o roteador abre o trecho. Sem isso, um link compartilhado ou recarregar a página dá erro;
   - põe `3rdpartylicenses.txt` dentro da pasta publicada. O Angular grava esse arquivo fora dela, e as licenças das dependências (MIT, Apache-2.0, 0BSD, OFL-1.1) pedem que o aviso acompanhe o software. O rodapé da estante tem o link.
3. `upload-pages-artifact` e `deploy-pages` publicam `dist/lectiolume/browser/`.

Para conferir antes de publicar: `npx ng build --base-href /<repositório>/ && npm run pages:prepare` e sirva `dist/lectiolume/browser/` em `/<repositório>/`, com o `404.html` para caminhos que não existem.

## 3. Regressão visual

Screenshots só são comparáveis se fonte, antialiasing e Chromium forem idênticos. Por isso:

- **Fontes servidas pelo próprio app** (`@fontsource-variable/*`), nunca de CDN.
- **Sempre na imagem oficial do Playwright** (`scripts/playwright-docker.sh`), local e CI. A versão da imagem é lida do `@playwright/test` instalado, então as duas nunca divergem.
- Animações desligadas no screenshot; o estado "virada no meio" congela a animação numa fração exata do tempo (`e2e/support/book.ts`).
- Cada screenshot rola ao topo e tira o mouse de cima antes da captura.

Estados cobertos: estante (prateleira e grade, e o resumo do backup antes de importar), acesso rápido (estante, busca vazia e caderno de todas as obras, com fixados, recentes e grifos gravados antes de o app abrir), guia da linguagem C (apresentação com cartões; exercício respondido e exemplo com o botão Executar), trilhas (linear e exponencial), leitor em documentação (obra inteira, Modo Foco, Sépia Noturno, glossário, grifo + toast + caderno), as bolhas (busca, ergonomia, sumário, atalhos, timer), livro aberto (duas aberturas) e a virada congelada a 40% (avançando) e 60% (voltando).

### Mudança visual intencional

```bash
npm run e2e:visual            # falha e mostra o que mudou (test-results/…/*-diff.png)
npm run e2e:visual:update     # regrava as referências
git diff --stat e2e/__screenshots__
```

**Revise cada imagem alterada** antes do commit. A CI anexa as imagens esperada, obtida e diff quando o job falha. Uma refatoração não deveria mudar nenhuma: se mudou, não é só refatoração.

## 4. Dependências

O Dependabot abre um PR por família, toda segunda-feira: Angular (com `angular-eslint`), Playwright, lint e formato, e fontes. As actions do GitHub são checadas uma vez por mês. TypeScript só sobe junto com o Angular. Atualização do Playwright muda a imagem Docker e pode mudar pixels: confira o job visual antes de aceitar.

## 5. Quando algo falha

| Sintoma | Causa provável |
| :--- | :--- |
| Visual falha só na sua máquina | rodou `npx playwright test` fora do Docker. Use `npm run e2e:visual` |
| Visual falha em estados com texto, sem mudança de CSS | fonte não carregou antes da captura (`fontsReady`) ou texto do conteúdo mudou |
| `lint` acusa `no-restricted-imports` | import atravessou camada ([07 §2](07-regras-de-engenharia.md#2-camadas-e-fronteiras)) |
| `lint:budgets` falha | arquivo passou do limite do papel: divida por responsabilidade |
| E2E de arraste instável | o gesto precisa de pausa antes de soltar para não contar como arremesso (`holdMs`) |
