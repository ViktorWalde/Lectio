-- ============================================================================
-- Lectio — Schema Relacional Completo (PostgreSQL 15+)
-- Idempotente: pode ser reaplicado sobre um banco existente.
-- ============================================================================

-- gen_random_uuid() é nativo desde o PostgreSQL 13: pgcrypto não é necessário.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Mantém updated_at coerente em qualquer UPDATE, inclusive fora das queries canônicas.
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. LICENÇAS E CATÁLOGO (CONFORMIDADE LEGAL E ESTANTE)
-- ============================================================================

CREATE TABLE IF NOT EXISTS licenses (
    id                   SMALLSERIAL  PRIMARY KEY,
    spdx_code            VARCHAR(60)  NOT NULL UNIQUE,
    name                 VARCHAR(150) NOT NULL,
    url                  TEXT         NOT NULL,
    requires_attribution BOOLEAN      NOT NULL DEFAULT TRUE,
    share_alike          BOOLEAN      NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS works (
    id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    slug                 VARCHAR(160) NOT NULL UNIQUE,
    title                VARCHAR(255) NOT NULL,
    subtitle             VARCHAR(255),
    author_name          VARCHAR(200) NOT NULL,
    format               VARCHAR(20)  NOT NULL CHECK (format IN ('documentation', 'book')),
    language_code        VARCHAR(10)  NOT NULL DEFAULT 'pt-BR',
    version_label        VARCHAR(40),
    spine_color_token    VARCHAR(30)  NOT NULL DEFAULT 'terracotta',
    summary              TEXT,
    license_id           SMALLINT     NOT NULL REFERENCES licenses(id) ON DELETE RESTRICT,
    original_source_url  TEXT         NOT NULL,
    attribution_notice   TEXT         NOT NULL,
    visibility           VARCHAR(20)  NOT NULL DEFAULT 'public'
                         CHECK (visibility IN ('public', 'private', 'draft')),
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS topics (
    id                   SMALLSERIAL  PRIMARY KEY,
    slug                 VARCHAR(80)  NOT NULL UNIQUE,
    name                 VARCHAR(80)  NOT NULL UNIQUE,
    accent_token         VARCHAR(30)  NOT NULL DEFAULT 'amber'
);

CREATE TABLE IF NOT EXISTS work_topics (
    work_id              UUID         NOT NULL REFERENCES works(id)  ON DELETE CASCADE,
    topic_id             SMALLINT     NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    PRIMARY KEY (work_id, topic_id)
);

-- ============================================================================
-- 2. CONTEÚDO REFLUÍVEL (SEÇÕES / CAPÍTULOS) E GLOSSÁRIO
-- ============================================================================

CREATE TABLE IF NOT EXISTS sections (
    id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    work_id              UUID         NOT NULL REFERENCES works(id)    ON DELETE CASCADE,
    parent_section_id    UUID         REFERENCES sections(id)          ON DELETE SET NULL,
    order_index          INTEGER      NOT NULL,
    slug                 VARCHAR(160) NOT NULL,
    title                VARCHAR(255) NOT NULL,
    content_markdown     TEXT         NOT NULL,
    word_count           INTEGER      NOT NULL DEFAULT 0,
    estimated_read_min   SMALLINT     NOT NULL DEFAULT 1,
    search_vector        TSVECTOR GENERATED ALWAYS AS (
                             setweight(to_tsvector('portuguese', coalesce(title, '')), 'A') ||
                             setweight(to_tsvector('simple', translate(coalesce(content_markdown, ''), '<>', '‹›')), 'B')
                         ) STORED,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (work_id, slug),
    UNIQUE (work_id, order_index)
);

CREATE TABLE IF NOT EXISTS glossary_terms (
    id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    work_id              UUID         REFERENCES works(id) ON DELETE CASCADE,
    term                 VARCHAR(120) NOT NULL,
    definition           TEXT         NOT NULL,
    curiosity            TEXT,
    category             VARCHAR(60),
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. TRILHAS DE APRENDIZAGEM (LINEAR & EXPONENCIAL)
-- ============================================================================

CREATE TABLE IF NOT EXISTS learning_tracks (
    id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    slug                 VARCHAR(120) NOT NULL UNIQUE,
    title                VARCHAR(200) NOT NULL,
    description          TEXT         NOT NULL,
    difficulty           VARCHAR(30)  NOT NULL DEFAULT 'iniciante',
    accent_token         VARCHAR(30)  NOT NULL DEFAULT 'amber',
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS track_steps (
    id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    track_id             UUID         NOT NULL REFERENCES learning_tracks(id) ON DELETE CASCADE,
    work_id              UUID         NOT NULL REFERENCES works(id)           ON DELETE CASCADE,
    section_id           UUID         REFERENCES sections(id)                 ON DELETE SET NULL,
    linear_order         SMALLINT     NOT NULL,
    exponential_tier     VARCHAR(10)  NOT NULL CHECK (exponential_tier IN ('1x', '2x', '4x')),
    milestone_note       TEXT,
    UNIQUE (track_id, linear_order)
);

-- ============================================================================
-- 4. USUÁRIOS, PREFERÊNCIAS ERGONÔMICAS, PROGRESSO E GRIFOS
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
    id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    username             VARCHAR(50)  NOT NULL UNIQUE,
    email                VARCHAR(255) NOT NULL UNIQUE,
    password_hash        TEXT,
    role                 VARCHAR(20)  NOT NULL DEFAULT 'reader'
                         CHECK (role IN ('reader', 'contributor', 'maintainer')),
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_visual_preferences (
    user_id              UUID         PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    palette              VARCHAR(30)  NOT NULL DEFAULT 'amber_paper'
                         CHECK (palette IN ('amber_paper', 'deep_amber', 'papyrus', 'night_sepia')),
    reading_mode         VARCHAR(20)  NOT NULL DEFAULT 'documentation'
                         CHECK (reading_mode IN ('documentation', 'book_spread')),
    font_family          VARCHAR(40)  NOT NULL DEFAULT 'serif_ergonomic'
                         CHECK (font_family IN ('serif_ergonomic', 'sans_clean', 'mono_tech')),
    font_size_px         SMALLINT     NOT NULL DEFAULT 18   CHECK (font_size_px BETWEEN 14 AND 26),
    line_height          NUMERIC(3,2) NOT NULL DEFAULT 1.70 CHECK (line_height BETWEEN 1.35 AND 2.10),
    measure_ch           SMALLINT     NOT NULL DEFAULT 66   CHECK (measure_ch BETWEEN 52 AND 82),
    atmosphere_enabled   BOOLEAN      NOT NULL DEFAULT TRUE,
    focus_ruler_enabled  BOOLEAN      NOT NULL DEFAULT FALSE,
    reduced_motion       BOOLEAN      NOT NULL DEFAULT FALSE,
    break_timer_min      SMALLINT     NOT NULL DEFAULT 20   CHECK (break_timer_min BETWEEN 1 AND 60),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reading_progress (
    user_id              UUID         NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
    work_id              UUID         NOT NULL REFERENCES works(id)    ON DELETE CASCADE,
    last_section_id      UUID         REFERENCES sections(id)          ON DELETE SET NULL,
    last_block_id        VARCHAR(120),
    progress_percent     NUMERIC(5,2) NOT NULL DEFAULT 0.00
                         CHECK (progress_percent BETWEEN 0 AND 100),
    last_scroll_offset   INTEGER      NOT NULL DEFAULT 0,
    last_spread_index    INTEGER      NOT NULL DEFAULT 0,
    last_read_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, work_id)
);

CREATE TABLE IF NOT EXISTS annotations (
    id                   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id              UUID         NOT NULL REFERENCES users(id)    ON DELETE CASCADE,
    work_id              UUID         NOT NULL REFERENCES works(id)    ON DELETE CASCADE,
    section_id           UUID         NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
    annotation_type      VARCHAR(20)  NOT NULL CHECK (annotation_type IN ('highlight', 'bookmark', 'note')),
    color_tone           VARCHAR(20)  NOT NULL DEFAULT 'amber'
                         CHECK (color_tone IN ('amber', 'sage', 'terracotta')),
    block_id             VARCHAR(120),
    block_index          INTEGER,
    start_offset         INTEGER,
    end_offset           INTEGER,
    selected_text        TEXT,
    note_body            TEXT,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CHECK (start_offset IS NULL OR start_offset >= 0),
    CHECK (start_offset IS NULL OR end_offset IS NULL OR start_offset <= end_offset)
);

-- ============================================================================
-- 5. ÍNDICES DE PERFORMANCE E BUSCA
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_works_title_trgm    ON works USING GIN (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_works_author_trgm   ON works USING GIN (author_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_works_visibility    ON works (visibility, format);
CREATE INDEX IF NOT EXISTS idx_sections_fts        ON sections USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS idx_sections_work_order ON sections (work_id, order_index);
CREATE INDEX IF NOT EXISTS idx_progress_recent     ON reading_progress (user_id, last_read_at DESC);
CREATE INDEX IF NOT EXISTS idx_annotations_lookup  ON annotations (user_id, section_id);
-- Um termo por obra (ou global, work_id NULL), sem diferenciar maiúsculas.
-- NULLS NOT DISTINCT (PG 15+) faz o ON CONFLICT do seed funcionar para termos globais.
CREATE UNIQUE INDEX IF NOT EXISTS uq_glossary_work_term
    ON glossary_terms (work_id, lower(term)) NULLS NOT DISTINCT;

-- ============================================================================
-- 6. TRIGGERS
-- ============================================================================

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['works', 'sections', 'user_visual_preferences', 'annotations'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%1$s_updated_at ON %1$I', t);
    EXECUTE format(
      'CREATE TRIGGER trg_%1$s_updated_at BEFORE UPDATE ON %1$I
         FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
  END LOOP;
END;
$$;
