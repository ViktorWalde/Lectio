# 03 — Banco de Dados (PostgreSQL)

## 1. Escolha

| Banco | Melhor cenário | Limitação |
| :--- | :--- | :--- |
| **PostgreSQL (escolhido)** | Contas, sincronização entre dispositivos, busca full-text, RLS; planos gratuitos (Supabase/Neon) | Exige API/BaaS — não roda em hospedagem estática |
| SQLite (WASM/OPFS) | 100% estático e offline-first | Sem escrita multiusuário |
| libSQL/Turso | Réplicas na borda, sintaxe SQLite | Busca textual mais simples |

Versão mínima **PostgreSQL 15** (usa `UNIQUE … NULLS NOT DISTINCT`). `npm run db:check` valida em 18; `LECTIO_PG_IMAGE=postgres:15-alpine npm run db:check` valida o mínimo. Extensão: `pg_trgm`. (`gen_random_uuid()` é nativo desde o 13; `pgcrypto` não é necessário.)

## 2. Tabelas

| Tabela | Conteúdo |
| :--- | :--- |
| `licenses` | Licenças SPDX e exigência de atribuição / share-alike |
| `works` | Metadados da obra, formato (`documentation`/`book`), licença, origem, `visibility` (`public`/`private`/`draft`) |
| `topics`, `work_topics` | Temas da Estante (N:N) |
| `sections` | Capítulos em Markdown + `search_vector` gerado |
| `glossary_terms` | Termos globais (`work_id IS NULL`) ou da obra, com `curiosity` |
| `learning_tracks`, `track_steps` | Trilhas: ordem linear + nível exponencial (`1x`/`2x`/`4x`) |
| `users`, `user_visual_preferences` | Conta e preferências ergonômicas |
| `reading_progress` | Ponto exato de leitura por usuário × obra |
| `annotations` | Grifos, favoritos e notas ancorados em bloco + offsets textuais |

### Relacionamentos

```mermaid
erDiagram
    licenses ||--o{ works : "licencia"
    works ||--o{ work_topics : ""
    topics ||--o{ work_topics : ""
    works ||--o{ sections : "contém"
    sections |o--o{ sections : "subseção de"
    works |o--o{ glossary_terms : "termos da obra (NULL = global)"
    learning_tracks ||--o{ track_steps : "etapas"
    works ||--o{ track_steps : "aponta para"
    sections |o--o{ track_steps : "começa em"
    users ||--o| user_visual_preferences : "preferências"
    users ||--o{ reading_progress : "lê"
    works ||--o{ reading_progress : ""
    sections |o--o{ reading_progress : "última seção"
    users ||--o{ annotations : "grifa"
    works ||--o{ annotations : ""
    sections ||--o{ annotations : "ancorada em"

    works {
        uuid id PK
        varchar slug UK
        varchar title
        varchar format "documentation | book"
        smallint license_id FK
        text original_source_url
        varchar visibility "public | private | draft"
    }
    sections {
        uuid id PK
        uuid work_id FK
        uuid parent_section_id FK
        int order_index
        text content_markdown
        tsvector search_vector "gerado"
    }
    reading_progress {
        uuid user_id PK, FK
        uuid work_id PK, FK
        varchar last_block_id
        numeric progress_percent
        int last_spread_index
    }
    annotations {
        uuid id PK
        uuid user_id FK
        uuid section_id FK
        varchar annotation_type "highlight | bookmark | note"
        varchar block_id
        int start_offset
        int end_offset
    }
```

Os ids de bloco (`last_block_id`, `annotations.block_id`) são os mesmos `ContentBlock.id` do frontend. Por isso o pipeline de conteúdo precisa gerá-los estáveis ([09](09-pipeline-de-conteudo.md)).

## 3. Decisões

- **Idempotência:** `01-schema.sql` e `02-seed.sql` podem ser reaplicados. O glossário tem índice único `(work_id, lower(term)) NULLS NOT DISTINCT`; sem ele o `ON CONFLICT DO NOTHING` do seed não tinha conflito a detectar e cada execução duplicava os termos.
- **Limites ergonômicos** nos `CHECK`s espelham `PREF_LIMITS` do frontend (fonte 14–26, entrelinha 1.35–2.10, medida 52–82, timer 1–60) e `font_family` é restrita às três famílias do app.
- **`updated_at`** é mantido por trigger (`set_updated_at`) em `works`, `sections`, `user_visual_preferences` e `annotations`.
- **Grifos resilientes ao reflow:** âncoras por `block_id`/`block_index` + offsets textuais (validados: `start_offset ≥ 0` e `start_offset ≤ end_offset`), nunca coordenadas de tela.

### Busca full-text

`search_vector` = título em `portuguese` (com stemming, peso A) + corpo em `simple` (sem stemming nem stopwords, peso B). Limites reais da configuração `simple`, verificados:

- Ela **não** preserva identificadores: `std::expected` vira os lexemas `std` e `expected`. Para casar o identificador exato, use frase: `websearch_to_tsquery('simple', '"std::expected"')` → `'std' <-> 'expected'`.
- O parser trata `<…>` como tag HTML e **descarta** o conteúdo. Por isso o corpo passa por `translate(…, '<>', '‹›')` antes da indexação; sem isso, `std::span<const std::byte>` não era encontrado por `byte`.
- Para busca por substring de código, o próximo passo é um índice `pg_trgm` sobre o conteúdo (ver roadmap).

## 4. Validação

`database/tests/check.sh` sobe um Postgres descartável, aplica schema e seed **duas vezes**, carrega `tests/fixtures.sql` (incluindo uma seção com HTML hostil) e roda `tests/assertions.sql` contra as 6 queries. Qualquer `ASSERT` falso encerra com erro.
