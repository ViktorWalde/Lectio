-- ============================================================================
-- Lectiolume — Carga Inicial (Licenças SPDX, Temas e Glossário Base)
-- Idempotente: reaplicar não duplica linhas (ver uq_glossary_work_term).
-- O glossário espelha src/app/core/data/glossary.ts.
-- ============================================================================

INSERT INTO licenses (spdx_code, name, url, requires_attribution, share_alike) VALUES
    ('CC-BY-SA-4.0', 'Creative Commons Attribution-ShareAlike 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/',       TRUE,  TRUE),
    ('CC-BY-4.0',    'Creative Commons Attribution 4.0',            'https://creativecommons.org/licenses/by/4.0/',          TRUE,  FALSE),
    ('CC0-1.0',      'Creative Commons Zero v1.0 Universal',        'https://creativecommons.org/publicdomain/zero/1.0/',    FALSE, FALSE),
    ('MIT',          'MIT License',                                 'https://opensource.org/licenses/MIT',                   TRUE,  FALSE)
ON CONFLICT (spdx_code) DO NOTHING;

INSERT INTO topics (slug, name, accent_token) VALUES
    ('cpp23',       'C++23',               'amber'),
    ('embarcados',  'Embarcados',          'sage'),
    ('arquitetura', 'Arquitetura',         'terracotta'),
    ('performance', 'Performance',         'amber'),
    ('robotica',    'Robótica',            'sage'),
    ('kotlin',      'Kotlin',              'terracotta'),
    ('exatas',      'Matemática & Física', 'amber')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO glossary_terms (work_id, term, category, definition, curiosity) VALUES
    (NULL, 'Zero-Overhead', 'C++ & Performance',
     'Princípio de design segundo o qual você não paga pelo que não usa, e o que usa é tão eficiente quanto código escrito manualmente em baixo nível.',
     'Formulado por Bjarne Stroustrup para orientar a evolução da biblioteca padrão ISO C++ desde os anos 1980.'),
    (NULL, 'std::expected', 'C++23',
     'Template de biblioteca padrão que armazena um valor válido T ou um erro E sem recorrer a exceções dinâmicas, permitindo composição monádica com and_then e transform.',
     'Muito adotado em firmware e sistemas críticos compilados com -fno-exceptions por garantir custo previsível.'),
    (NULL, 'DMA', 'Sistemas Embarcados',
     'Direct Memory Access — controlador dedicado que transfere blocos de dados entre periféricos (SPI, UART, ADC) e memória RAM sem consumir ciclos da CPU.',
     'Combinado com double-buffering, permite capturar amostras em MHz mantendo o núcleo livre para processamento DSP.'),
    (NULL, 'ISR', 'Tempo Real',
     'Interrupt Service Routine — função disparada assincronamente por hardware. Deve ser curta, determinística e evitar alocações dinâmicas ou bloqueios.',
     'A prática moderna delega o trabalho pesado para uma task ou fila lock-free acionada pela ISR.'),
    (NULL, 'RAII', 'Arquitetura',
     'Resource Acquisition Is Initialization — o ciclo de vida de memória, locks, descritores ou periféricos fica acoplado ao escopo determinístico de um objeto.',
     'Elimina vazamentos em caminhos de erro sem exigir coletor de lixo em tempo de execução.'),
    (NULL, 'Verlet Integration', 'Física Computacional',
     'Método numérico simplético de 2ª ordem que calcula a próxima posição a partir das duas posições anteriores, preservando energia e estabilidade orbital.',
     'Amplamente usado em simulações moleculares e motores de partículas 3D por tolerar passos de tempo maiores que Euler.'),
    (NULL, 'DDS', 'Robótica & ROS 2',
     'Data Distribution Service — middleware publish/subscribe descentralizado com perfis de Qualidade de Serviço (QoS) para comunicação em tempo real.',
     'Permite descoberta automática de nós na rede sem depender de um servidor central (master) único.'),
    (NULL, 'Coroutines', 'Kotlin & Concorrência',
     'Computações suspensíveis leves gerenciadas em espaço de usuário que substituem bloqueios de threads por máquinas de estado eficientes.',
     'Milhares de corrotinas podem coexistir em um pequeno pool de threads usando concorrência estruturada.')
ON CONFLICT DO NOTHING;
