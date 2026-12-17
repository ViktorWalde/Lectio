-- Asserções executadas após fixtures.sql e PREPARE q1..q6 (ver check.sh).
-- Qualquer ASSERT falso aborta o psql com código de saída ≠ 0.

DO $$ BEGIN
  ASSERT (SELECT count(*) FROM licenses) = 4, 'seed duplicou licenças';
  ASSERT (SELECT count(*) FROM topics) = 7, 'seed duplicou temas';
  ASSERT (SELECT count(*) FROM glossary_terms) = 8, 'seed duplicou o glossário (esperado 8)';
END $$;

-- Q5: upsert idempotente — duas chamadas, uma linha, valores da última.
-- (Q5/Q6 são INSERT … RETURNING: CREATE TABLE AS EXECUTE só aceita SELECT.)
EXECUTE q5('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333332', 'cpp-b4', 42.5, 1200, 1);
EXECUTE q5('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333332', 'cpp-b5', 55, 1600, 2);
DO $$ BEGIN
  ASSERT (SELECT count(*) FROM reading_progress) = 1, 'Q5 criou linha duplicada';
  ASSERT (SELECT last_block_id FROM reading_progress) = 'cpp-b5', 'Q5 não atualizou o bloco';
END $$;

-- Q6: preferências válidas gravam; fora dos limites são rejeitadas pelo CHECK.
EXECUTE q6('11111111-1111-1111-1111-111111111111', 'night_sepia', 'book_spread', 'serif_ergonomic', 18, 1.70, 66, true, false, false, 20);
DO $$ BEGIN
  ASSERT (SELECT palette FROM user_visual_preferences) = 'night_sepia', 'Q6 não gravou a paleta';
  BEGIN
    UPDATE user_visual_preferences SET font_size_px = 28;
    RAISE EXCEPTION 'CHECK de font_size_px deveria rejeitar 28 (limite 26)';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

-- Q1: busca por termo, por tema e anônima.
CREATE TEMP TABLE r1a AS EXECUTE q1('11111111-1111-1111-1111-111111111111', 'zero', NULL, NULL);
CREATE TEMP TABLE r1b AS EXECUTE q1(NULL, '', 'cpp23', 'documentation');
CREATE TEMP TABLE r1c AS EXECUTE q1(NULL, 'inexistente-xyz', NULL, NULL);
DO $$ BEGIN
  ASSERT (SELECT count(*) FROM r1a) = 1 AND (SELECT progress_percent FROM r1a) = 55, 'Q1 termo/progresso';
  ASSERT (SELECT count(*) FROM r1b) = 1 AND (SELECT progress_percent FROM r1b) = 0, 'Q1 filtro anônimo';
  ASSERT (SELECT count(*) FROM r1c) = 0, 'Q1 deveria vir vazia';
END $$;

-- Q2: Continuar Lendo.
CREATE TEMP TABLE r2 AS EXECUTE q2('11111111-1111-1111-1111-111111111111');
DO $$ BEGIN
  ASSERT (SELECT last_section_title FROM r2) = 'Pipeline Monádico', 'Q2 seção atual';
  ASSERT (SELECT remaining_minutes FROM r2) = 6, 'Q2 minutos restantes (s2 + s3)';
END $$;

-- Q3: identificadores entre < > são indexados; trechos nunca contêm HTML.
CREATE TEMP TABLE r3a AS EXECUTE q3('22222222-2222-2222-2222-222222222222', 'byte');
CREATE TEMP TABLE r3b AS EXECUTE q3('22222222-2222-2222-2222-222222222222', 'payload');
DO $$ BEGIN
  ASSERT (SELECT count(*) FROM r3a) = 1, 'Q3 não encontrou "byte" em std::span<const std::byte>';
  ASSERT (SELECT snippet FROM r3a) LIKE '%⟦byte⟧%', 'Q3 sem delimitadores ⟦ ⟧';
  ASSERT (SELECT bool_and(snippet NOT LIKE '%<%') FROM (SELECT snippet FROM r3a UNION ALL SELECT snippet FROM r3b) x),
         'Q3 devolveu "<" no trecho (risco de XSS)';
END $$;

-- Q4: capítulo + grifos + glossário sem duplicatas e com curiosidade.
CREATE TEMP TABLE r4 AS EXECUTE q4('33333333-3333-3333-3333-333333333331', '11111111-1111-1111-1111-111111111111');
DO $$ BEGIN
  ASSERT json_array_length((SELECT annotations FROM r4)) = 1, 'Q4 grifos';
  ASSERT json_array_length((SELECT glossary FROM r4)) = 8, 'Q4 glossário duplicado ou incompleto';
  ASSERT (SELECT bool_and(g->>'curiosity' IS NOT NULL) FROM r4, json_array_elements(r4.glossary) g),
         'Q4 sem curiosidade';
END $$;

-- Trigger de updated_at.
SELECT pg_sleep(0.01);
UPDATE works SET title = title || ' ' WHERE slug = 'cpp23';
DO $$ BEGIN
  ASSERT (SELECT updated_at > created_at FROM works WHERE slug = 'cpp23'), 'trigger updated_at inativo';
END $$;
