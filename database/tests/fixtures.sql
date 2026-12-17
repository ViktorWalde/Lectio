-- Dados mínimos para exercitar as 6 queries canônicas.
INSERT INTO users (id, username, email) VALUES
    ('11111111-1111-1111-1111-111111111111', 'leitor', 'leitor@example.test');

INSERT INTO works (id, slug, title, author_name, format, license_id, original_source_url, attribution_notice, summary)
VALUES ('22222222-2222-2222-2222-222222222222', 'cpp23', 'C++23 & Abstrações Zero-Overhead', 'Acervo', 'documentation',
        (SELECT id FROM licenses WHERE spdx_code = 'CC-BY-SA-4.0'), 'https://example.test', 'Atribuição de teste', 'Resumo');

INSERT INTO work_topics VALUES
    ('22222222-2222-2222-2222-222222222222', (SELECT id FROM topics WHERE slug = 'cpp23'));

INSERT INTO sections (id, work_id, order_index, slug, title, content_markdown, estimated_read_min) VALUES
    ('33333333-3333-3333-3333-333333333331', '22222222-2222-2222-2222-222222222222', 1, 's1', 'Princípio Zero-Overhead',
     'Prefira std::span<const std::byte> e std::expected em fronteiras de API.', 4),
    ('33333333-3333-3333-3333-333333333332', '22222222-2222-2222-2222-222222222222', 2, 's2', 'Pipeline Monádico',
     'Encadeie and_then e transform com std::expected sem exceções.', 5),
    ('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 3, 's3', 'Conteúdo hostil',
     'payload <img src=x onerror=alert(1)> <script>alert(2)</script> payload', 1);

INSERT INTO annotations (user_id, work_id, section_id, annotation_type, block_id, selected_text)
VALUES ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222',
        '33333333-3333-3333-3333-333333333331', 'highlight', 'cpp-b1', 'trecho');
