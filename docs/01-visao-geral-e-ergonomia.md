# 01 — Visão Geral, Ergonomia Visual e Conformidade Legal

## 1. Propósito

O **Lectiolume** ataca três problemas de plataformas de leitura técnica (PDFs rígidos, excesso de luz azul, perda de contexto entre dispositivos):

1. **Conforto ocular prolongado:** nenhuma paleta usa branco puro (`#FFFFFF`) ou preto absoluto (`#000000`) em fundo, superfície ou texto — garantido por teste (`core/data/catalog.spec.ts`).
2. **Conteúdo refluível + metáfora de livro físico:** alternância entre leitura contínua (*Documentação*) e paginação editorial (*Livro Aberto*), retomando o bloco onde o leitor parou.
3. **Estruturação pedagógica:** **Estante** por temas e **Trilhas** guiadas (Linear e Exponencial `1x → 2x → 4x`).

**Foco atual (dez/2026):** exibir **documentação técnica oficial** com esse conforto de leitura, traduzida para o português do Brasil, com o original em inglês como opção. O que a licença não deixa republicar vira obra autoral. Ver [09 — Pipeline de conteúdo](09-pipeline-de-conteudo.md) e [11 — Política de conteúdo](11-politica-de-conteudo.md).

## 2. Paletas

Cada paleta define camadas de superfície e tokens próprios para o papel do Livro Aberto (`--book-paper`, `--book-paper-shade`, `--book-desk`).

| Paleta | Código | Uso |
| :--- | :--- | :--- |
| Papel Âmbar | `amber_paper` | Leitura diurna (padrão) |
| Papiro Suave | `papyrus` | Ambientes muito iluminados, menor reflexo |
| Âmbar Profundo | `deep_amber` | Fim de tarde, iluminação mista |
| Sépia Noturno | `night_sepia` | Leitura noturna |

> "Âmbar" aqui é nome de cor, não da marca: os códigos `amber_*`/`deep_amber` e o tom de grifo `amber` são intencionais.

### Transição e movimento
- Troca de paleta: transição de `450ms` em fundo e texto.
- **Movimento reduzido** é ativado pelo ajuste do app **ou** pela preferência do sistema (`prefers-reduced-motion: reduce`). Com ele, animações e transições caem para ~0 ms e a virada de página 3D é substituída por troca direta (também sem arraste).

## 3. Tipografia e Índice de Ergonomia

A fonte única dos limites é `PREF_LIMITS` em `src/app/core/preferences/preferences.ts`. Sliders, sanitização do `localStorage` e os `CHECK`s de `user_visual_preferences` usam os mesmos valores:

| Variável | Faixa permitida | Faixa de conforto (sem desconto) | Desconto fora da faixa |
| :--- | :--- | :--- | :--- |
| Fonte (`fontSizePx`) | 14–26 px | 16–21 px | −12 |
| Entrelinha (`lineHeight`) | 1.35–2.10 | 1.55–1.85 | −14 |
| Medida (`measureCh`) | 52–82 ch | 58–74 ch | −14 |

O **Índice de Ergonomia Tipográfica** parte de 100, aplica os descontos e tem piso 60. **Auto-Equilibrar** restaura `18px · 1.70 · 66ch` (independente da família tipográfica). No Livro Aberto a mancha é fixada em ~54ch e a fonte limitada a 19px (17px no celular).

### Higiene visual
- **Regra 20-20-20:** temporizador (padrão 20 min, faixa 1–60) que abre uma pausa respiratória de 20 s.
- **Régua de Foco:** faixa que acompanha o cursor, atualizada no máximo uma vez por frame (`requestAnimationFrame`).
- **Grifos:** três tons de baixa saturação — Âmbar, Sálvia, Terracota.

## 4. Licenciamento e conformidade

> A política está em [11 — Política de conteúdo](11-politica-de-conteudo.md) (dez/2026): o acervo publica o texto de uma fonte só quando a licença permite, com crédito visível; o resto vira obra autoral. As licenças analisadas e as fontes avaliadas ficam em `core/content/`, com testes.

- Toda obra referencia uma licença SPDX cadastrada; `works.license_id` é `NOT NULL` com `ON DELETE RESTRICT`. O seed traz `CC-BY-SA-4.0`, `CC-BY-4.0`, `CC0-1.0` e `MIT`; as licenças das fontes reais entram com a ingestão.
- Campos obrigatórios de origem: `author_name`, `original_source_url`, `attribution_notice`.
- `visibility = 'private'` isola acervos pessoais do catálogo público.

> As obras de demonstração em `core/data/catalog.ts` são textos escritos para mostrar o app. Não atribuem nada a terceiros: autor "Texto de demonstração", sem licença nem fonte (`licenseCode` e `sourceUrl` são `null`), e o crédito diz que não são documentação oficial. A estante mostra "Demonstração" no lugar da licença, e o rodapé da estante avisa o visitante. Saem quando a documentação oficial for indexada.
>
> Até dez/2026 elas traziam autores fictícios ("Acervo Comunitário C++", "Manuais Livres JVM"), licenças e links de fontes reais, com duas licenças erradas: o cppreference é CC BY-SA 3.0 e GFDL, e a documentação do Kotlin é Apache 2.0. Isso foi corrigido antes da publicação.
