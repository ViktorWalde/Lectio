-- ============================================================================
-- Lectiolume — 6 Consultas SQL Canônicas (PostgreSQL 15+)
-- Validadas por database/tests/check.sh (npm run db:check).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- QUERY 1: Busca na Estante Visual (título/autor com pg_trgm + filtros + progresso)
-- Parâmetros: $1 = user_id (UUID ou NULL), $2 = termo busca (TEXT),
--             $3 = topic_slug (TEXT ou NULL), $4 = format (TEXT ou NULL)
-- ----------------------------------------------------------------------------
SELECT
    w.id,
    w.slug,
    w.title,
    w.subtitle,
    w.author_name,
    w.format,
    w.version_label,
    w.spine_color_token,
    w.summary,
    l.spdx_code AS license_code,
    COALESCE(rp.progress_percent, 0) AS progress_percent,
    COALESCE(
        (
            SELECT json_agg(json_build_object('slug', t.slug, 'name', t.name, 'accent', t.accent_token))
            FROM work_topics wt
            JOIN topics t ON t.id = wt.topic_id
            WHERE wt.work_id = w.id
        ),
        '[]'::json
    ) AS topics
FROM works w
JOIN licenses l ON l.id = w.license_id
LEFT JOIN reading_progress rp
       ON rp.work_id = w.id AND rp.user_id = $1::uuid
WHERE w.visibility = 'public'
  AND ($4::text IS NULL OR w.format = $4)
  AND (
      $3::text IS NULL OR EXISTS (
          SELECT 1
          FROM work_topics wt2
          JOIN topics t2 ON t2.id = wt2.topic_id
          WHERE wt2.work_id = w.id AND t2.slug = $3
      )
  )
  AND (
      $2::text IS NULL OR btrim($2) = '' OR
      w.title ILIKE '%' || $2 || '%' OR
      w.author_name ILIKE '%' || $2 || '%' OR
      similarity(w.title, $2) > 0.20
  )
ORDER BY
    CASE WHEN $2 IS NOT NULL AND btrim($2) <> '' THEN similarity(w.title, $2) ELSE 0 END DESC,
    w.updated_at DESC
LIMIT 40;


-- ----------------------------------------------------------------------------
-- QUERY 2: Faixa "Continuar Lendo" na Home
-- Parâmetros: $1 = user_id (UUID)
-- ----------------------------------------------------------------------------
SELECT
    w.id,
    w.slug,
    w.title,
    w.author_name,
    w.format,
    w.spine_color_token,
    rp.progress_percent,
    rp.last_read_at,
    s.title AS last_section_title,
    COALESCE((
        SELECT SUM(s2.estimated_read_min)
        FROM sections s2
        WHERE s2.work_id = w.id
          AND s2.order_index >= COALESCE(s.order_index, 0)
    ), 5) AS remaining_minutes
FROM reading_progress rp
JOIN works w ON w.id = rp.work_id
LEFT JOIN sections s ON s.id = rp.last_section_id
WHERE rp.user_id = $1::uuid
  AND rp.progress_percent > 0
  AND rp.progress_percent < 100
ORDER BY rp.last_read_at DESC
LIMIT 6;


-- ----------------------------------------------------------------------------
-- QUERY 3: "Buscar neste Texto" com destaque via ts_headline
-- SEGURANÇA: ts_headline NÃO escapa HTML. O trecho usa ⟦ ⟧ como delimitadores
-- (não-HTML) e '<' '>' viram '‹' '›'; o cliente deve renderizar como texto,
-- trocando ⟦…⟧ por <mark> via DOM, nunca via innerHTML.
-- Parâmetros: $1 = work_id (UUID), $2 = query_text (TEXT)
-- ----------------------------------------------------------------------------
WITH q AS (
    SELECT websearch_to_tsquery('simple', $2) AS tsq
)
SELECT
    s.id,
    s.slug,
    s.title,
    s.order_index,
    ts_rank_cd(s.search_vector, q.tsq) AS rank,
    ts_headline(
        'simple',
        translate(s.content_markdown, '<>', '‹›'),
        q.tsq,
        'StartSel=⟦, StopSel=⟧, MaxWords=26, MinWords=12, MaxFragments=2'
    ) AS snippet
FROM sections s, q
WHERE s.work_id = $1::uuid
  AND s.search_vector @@ q.tsq
ORDER BY rank DESC, s.order_index ASC
LIMIT 20;


-- ----------------------------------------------------------------------------
-- QUERY 4: Carregamento de Capítulo + Anotações do Usuário + Glossário
-- Parâmetros: $1 = section_id (UUID), $2 = user_id (UUID ou NULL)
-- ----------------------------------------------------------------------------
SELECT
    s.id,
    s.work_id,
    s.order_index,
    s.slug,
    s.title,
    s.content_markdown,
    s.estimated_read_min,
    COALESCE((
        SELECT json_agg(
            json_build_object(
                'id', a.id,
                'type', a.annotation_type,
                'tone', a.color_tone,
                'blockId', a.block_id,
                'blockIndex', a.block_index,
                'selectedText', a.selected_text,
                'noteBody', a.note_body
            ) ORDER BY a.created_at ASC
        )
        FROM annotations a
        WHERE a.section_id = s.id AND a.user_id = $2::uuid
    ), '[]'::json) AS annotations,
    COALESCE((
        SELECT json_agg(
            json_build_object(
                'term', g.term,
                'definition', g.definition,
                'curiosity', g.curiosity,
                'category', g.category
            )
        )
        FROM glossary_terms g
        WHERE g.work_id IS NULL OR g.work_id = s.work_id
    ), '[]'::json) AS glossary
FROM sections s
WHERE s.id = $1::uuid;


-- ----------------------------------------------------------------------------
-- QUERY 5: Upsert Idempotente do Ponto Exato de Leitura
-- Parâmetros: $1 user_id, $2 work_id, $3 section_id, $4 block_id,
--             $5 progress_percent, $6 scroll_offset
-- A posição é o bloco: a abertura do Livro Aberto depende de fonte e tela e é
-- recalculada no cliente, então não é gravada.
-- ----------------------------------------------------------------------------
INSERT INTO reading_progress (
    user_id, work_id, last_section_id, last_block_id,
    progress_percent, last_scroll_offset, last_read_at
)
VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, NOW())
ON CONFLICT (user_id, work_id) DO UPDATE SET
    last_section_id    = EXCLUDED.last_section_id,
    last_block_id      = EXCLUDED.last_block_id,
    progress_percent   = EXCLUDED.progress_percent,
    last_scroll_offset = EXCLUDED.last_scroll_offset,
    last_read_at       = NOW()
RETURNING *;


-- ----------------------------------------------------------------------------
-- QUERY 6: Upsert de Preferências Visuais Ergonômicas
-- Parâmetros: $1 user_id, $2 palette, $3 reading_mode, $4 font_family,
--             $5 font_size_px, $6 line_height, $7 measure_ch,
--             $8 atmosphere_enabled, $9 focus_ruler_enabled,
--             $10 reduced_motion, $11 break_timer_min
-- ----------------------------------------------------------------------------
INSERT INTO user_visual_preferences (
    user_id, palette, reading_mode, font_family,
    font_size_px, line_height, measure_ch,
    atmosphere_enabled, focus_ruler_enabled, reduced_motion, break_timer_min, updated_at
)
VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
ON CONFLICT (user_id) DO UPDATE SET
    palette             = EXCLUDED.palette,
    reading_mode        = EXCLUDED.reading_mode,
    font_family         = EXCLUDED.font_family,
    font_size_px        = EXCLUDED.font_size_px,
    line_height         = EXCLUDED.line_height,
    measure_ch          = EXCLUDED.measure_ch,
    atmosphere_enabled  = EXCLUDED.atmosphere_enabled,
    focus_ruler_enabled = EXCLUDED.focus_ruler_enabled,
    reduced_motion      = EXCLUDED.reduced_motion,
    break_timer_min     = EXCLUDED.break_timer_min,
    updated_at          = NOW()
RETURNING *;
