# 04 — Consultas SQL

As 6 consultas canônicas estão em `database/03-queries.sql`, parametrizadas (`$1…$n`) e cobertas por `npm run db:check`.

| # | Consulta | Parâmetros | Índices / técnica |
| :--- | :--- | :--- | :--- |
| 1 | Busca na Estante | `user_id?`, termo, `topic_slug?`, `format?` | `ILIKE` usa os índices GIN trigram de título/autor; `similarity() > 0.20` **não** usa índice (função), então esse ramo faz varredura — adequado na escala de um catálogo. Temas agregados em JSON; progresso via `LEFT JOIN`. |
| 2 | Continuar Lendo | `user_id` | `idx_progress_recent (user_id, last_read_at DESC)`; minutos restantes = soma das seções a partir da atual. |
| 3 | Buscar neste texto | `work_id`, consulta | `websearch_to_tsquery('simple', …)` sobre `idx_sections_fts`, `ts_rank_cd`, trecho via `ts_headline`. |
| 4 | Capítulo + grifos + glossário | `section_id`, `user_id?` | `idx_annotations_lookup`; glossário global + da obra, com `curiosity`. |
| 5 | Upsert de progresso | user, work, section, block, %, scroll | `INSERT … ON CONFLICT (user_id, work_id) DO UPDATE`. Chamar com debounce. A abertura do Livro não é gravada: é derivada do bloco no cliente. |
| 6 | Upsert de preferências | user + 10 campos | `ON CONFLICT (user_id) DO UPDATE`; os `CHECK`s rejeitam valores fora de `PREF_LIMITS`. |

## Segurança do trecho (Query 3)

`ts_headline` **não escapa HTML**: foi verificado que `<img src=x onerror=alert(1)>` no conteúdo sai intacto no trecho. Por isso a query:

1. troca `<` e `>` por `‹` e `›` antes de gerar o trecho — o resultado nunca contém `<`;
2. marca os acertos com `⟦` e `⟧` em vez de `<mark>`.

O cliente deve renderizar o trecho **como texto**, dividindo nos delimitadores e criando os `<mark>` via DOM/template — nunca com `innerHTML`. A asserção de `db:check` falha se algum trecho contiver `<`.
