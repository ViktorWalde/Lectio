import { Work } from '../models';

/**
 * Acervo de demonstração embarcado no bundle.
 * Substituído pela Query #1/#4 (database/03-queries.sql) quando houver backend.
 */
export const CATALOG: readonly Work[] = [
  {
    id: 'cpp23-moderno',
    slug: 'cpp23-ergonomia-zero-overhead',
    title: 'C++23 & Abstrações Zero-Overhead',
    subtitle: 'Fluxos monádicos, spans e memória determinística sem exceções',
    author: 'Texto de demonstração',
    format: 'documentation',
    versionLabel: 'ISO C++23',
    language: 'pt-BR',
    spineColor: '#8B4A2B',
    spineAccent: '#E3A869',
    topics: ['C++23', 'Performance', 'Arquitetura'],
    summary:
      'Guia técnico direto sobre tratamento explícito de erros com std::expected, vistas não-proprietárias e padrões seguros para código de alta performance.',
    licenseCode: null,
    sourceUrl: null,
    attribution:
      'Texto de demonstração, escrito para mostrar o Lectiolume. Não é a documentação oficial de C++ (cppreference ou o padrão ISO) nem foi revisado por quem a mantém.',
    sections: [
      {
        id: 'cpp-s1',
        order: 1,
        title: '1. O Princípio Zero-Overhead na Prática',
        estimatedMin: 4,
        blocks: [
          {
            id: 'cpp-b1',
            type: 'paragraph',
            segments: [
              { text: 'Projetar sistemas rápidos e legíveis exige respeitar o princípio de ' },
              { text: 'Zero-Overhead', glossaryTerm: 'Zero-Overhead' },
              {
                text: ': abstrações expressivas devem compilar para as mesmas instruções que código manual cuidadosamente escrito. No C++23, tipos de valor e vistas leves tornam esse equilíbrio natural.',
              },
            ],
          },
          {
            id: 'cpp-b2',
            type: 'callout',
            calloutKind: 'tip',
            calloutTitle: 'Ergonomia & Dica de Projeto',
            segments: [
              { text: 'Prefira passar ' },
              { text: 'std::span<const std::byte>', code: true },
              {
                text: ' em fronteiras de API. Você desacopla o algoritmo do contêiner proprietário sem nenhuma alocação no heap.',
              },
            ],
          },
          {
            id: 'cpp-b3',
            type: 'paragraph',
            segments: [
              { text: 'Quando combinamos ' },
              { text: 'RAII', glossaryTerm: 'RAII' },
              { text: ' com tipos algébricos como ' },
              { text: 'std::expected', glossaryTerm: 'std::expected' },
              {
                text: ', o caminho de erro fica visível na assinatura da função e ',
              },
              { text: 'verificável em tempo de compilação', mark: true },
              { text: ', reduzindo drasticamente bugs silenciosos.' },
            ],
          },
        ],
      },
      {
        id: 'cpp-s2',
        order: 2,
        title: '2. Pipeline Monádico com std::expected',
        estimatedMin: 5,
        blocks: [
          {
            id: 'cpp-b4',
            type: 'paragraph',
            segments: [
              { text: 'Em vez de aninhar blocos ' },
              { text: 'if (!ok) return err;', code: true },
              {
                text: ', encadeie etapas puras com ',
              },
              { text: '.and_then()', code: true },
              { text: ' e ' },
              { text: '.transform()', code: true },
              { text: '. O fluxo permanece linear para os olhos do leitor.' },
            ],
          },
          {
            id: 'cpp-b5',
            type: 'code',
            language: 'cpp',
            codeTitle: 'pipeline_sensor.cpp — Encadeamento sem exceções',
            codeContent: `#include <expected>
#include <cstdint>
#include <span>

enum class ParseErr { EmptyFrame, BadChecksum, OutOfRange };

struct TelemetrySample {
  uint16_t channel;
  float millivolts;
};

auto decode_frame(std::span<const uint8_t> raw)
    -> std::expected<TelemetrySample, ParseErr> {
  if (raw.size() < 4) return std::unexpected(ParseErr::EmptyFrame);
  const uint8_t checksum = raw[0] ^ raw[1] ^ raw[2];
  if (checksum != raw[3]) return std::unexpected(ParseErr::BadChecksum);

  const uint16_t adc = static_cast<uint16_t>((raw[1] << 8) | raw[2]);
  return TelemetrySample{ raw[0], (adc * 3300.0f) / 4095.0f };
}

auto calibrate(TelemetrySample s) -> std::expected<float, ParseErr> {
  if (s.millivolts > 3250.0f) return std::unexpected(ParseErr::OutOfRange);
  return s.millivolts * 0.1f; // °C aproximado
}`,
          },
          {
            id: 'cpp-b6',
            type: 'table',
            tableHeaders: [
              'Mecanismo',
              'Custo em Erro',
              'Compatível -fno-exceptions',
              'Legibilidade',
            ],
            tableRows: [
              ['Exceções C++', 'Alto (stack unwind)', 'Não', 'Alta no caminho feliz'],
              ['Códigos int', 'Mínimo', 'Sim', 'Baixa (fácil ignorar)'],
              ['std::expected', 'Mínimo / Previsível', 'Sim', 'Alta e explícita'],
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'embarcados-determinismo',
    slug: 'sistemas-embarcados-dma-tempo-real',
    title: 'Sistemas Embarcados Determinísticos',
    subtitle: 'DMA, interrupções limpas e orçamento de latência em microcontroladores',
    author: 'Texto de demonstração',
    format: 'book',
    versionLabel: '2ª Edição',
    language: 'pt-BR',
    spineColor: '#4E6752',
    spineAccent: '#B8CFAF',
    topics: ['Embarcados', 'Performance', 'C++23'],
    summary:
      'Livro técnico voltado à leitura profunda sobre arquitetura de firmware, transferência por DMA, latência de ISR e prevenção de jitter.',
    licenseCode: null,
    sourceUrl: null,
    attribution:
      'Texto de demonstração, escrito para mostrar o Lectiolume. Não reproduz manuais de fabricantes nem foi revisado por especialistas em firmware.',
    sections: [
      {
        id: 'emb-s1',
        order: 1,
        title: 'Capítulo 1 — Latência, Jitter e Fluxo de Dados',
        estimatedMin: 5,
        blocks: [
          {
            id: 'emb-b1',
            type: 'paragraph',
            segments: [
              {
                text: 'Em sistemas embarcados de tempo real, ser rápido na média importa menos do que garantir o ',
              },
              { text: 'pior caso de latência (WCET)', mark: true },
              {
                text: '. Uma transferência bem planejada por ',
              },
              { text: 'DMA', glossaryTerm: 'DMA' },
              {
                text: ' remove cópias repetitivas da CPU e reduz o jitter de amostragem para a casa dos nanossegundos.',
              },
            ],
          },
          {
            id: 'emb-b2',
            type: 'callout',
            calloutKind: 'warning',
            calloutTitle: 'Atenção em Rotinas de Interrupção',
            segments: [
              { text: 'Nunca bloqueie nem aloque memória dinâmica dentro de uma ' },
              { text: 'ISR', glossaryTerm: 'ISR' },
              {
                text: '. Apenas sinalize o buffer pronto e entregue o processamento para o loop principal ou task dedicada.',
              },
            ],
          },
          {
            id: 'emb-b3',
            type: 'code',
            language: 'cpp',
            codeTitle: 'ring_buffer_isr.hpp — Fila SPSC lock-free',
            codeContent: `#include <array>
#include <atomic>
#include <cstddef>

template <typename T, std::size_t N>
class SpscRing {
  std::array<T, N> buf_{};
  std::atomic<std::size_t> head_{0};
  std::atomic<std::size_t> tail_{0};

public:
  bool push_from_isr(const T& value) noexcept {
    const auto h = head_.load(std::memory_order_relaxed);
    const auto next = (h + 1) % N;
    if (next == tail_.load(std::memory_order_acquire)) return false;
    buf_[h] = value;
    head_.store(next, std::memory_order_release);
    return true;
  }
};`,
          },
          {
            id: 'emb-b4',
            type: 'paragraph',
            segments: [
              {
                text: 'Com semântica acquire/release explícita, o compilador e o barramento preservam a ordenação exata de escrita no buffer antes de atualizar o índice visível ao consumidor.',
              },
            ],
          },
        ],
      },
      {
        id: 'emb-s2',
        order: 2,
        title: 'Capítulo 2 — Orçamento de Energia e Sono Profundo',
        estimatedMin: 4,
        blocks: [
          {
            id: 'emb-b5',
            type: 'paragraph',
            segments: [
              {
                text: 'A estratégia conhecida como Race-to-Sleep conclui o cálculo em rajadas curtas e retorna imediatamente o núcleo para modos de baixo consumo enquanto periféricos autônomos monitoram limiares.',
              },
            ],
          },
          {
            id: 'emb-b6',
            type: 'callout',
            calloutKind: 'note',
            calloutTitle: 'Nota Técnica',
            segments: [
              {
                text: 'Medir o consumo com analisador de corrente durante transições de wake-up revela picos ocultos causados por pull-ups flutuantes e osciladores demorando a estabilizar.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'fisica-verlet-3d',
    slug: 'simulacoes-3d-fisica-verlet',
    title: 'Simulações 3D & Integração de Verlet',
    subtitle: 'Matemática visual, estabilidade numérica e motores didáticos em WebAssembly',
    author: 'Texto de demonstração',
    format: 'book',
    versionLabel: 'Edição 2026',
    language: 'pt-BR',
    spineColor: '#9A6324',
    spineAccent: '#F0CA86',
    topics: ['Matemática & Física', 'Performance', 'C++23'],
    summary:
      'Como construir simulações físicas interativas visualmente fiéis, unindo cálculo numérico estável com passo fixo desacoplado da taxa de quadros.',
    licenseCode: null,
    sourceUrl: null,
    attribution:
      'Texto de demonstração, escrito para mostrar o Lectiolume. Não foi revisado por especialistas em simulação numérica.',
    sections: [
      {
        id: 'fis-s1',
        order: 1,
        title: '1. Por que Euler Diverge e Verlet Conserva Energia',
        estimatedMin: 5,
        blocks: [
          {
            id: 'fis-b1',
            type: 'paragraph',
            segments: [
              {
                text: 'Ao simular pêndulos, órbitas ou molas acopladas em 120Hz, pequenos erros de truncamento acumulados no integrador de Euler explícito injetam energia artificial até o sistema explodir.',
              },
            ],
          },
          {
            id: 'fis-b2',
            type: 'paragraph',
            segments: [
              { text: 'A ' },
              { text: 'Verlet Integration', glossaryTerm: 'Verlet Integration' },
              {
                text: ' mantém reversibilidade temporal e ',
              },
              { text: 'oscilação limitada no erro de energia', mark: true },
              {
                text: ', sendo ideal tanto para laboratórios virtuais quanto para física de tecidos e cordas.',
              },
            ],
          },
          {
            id: 'fis-b3',
            type: 'code',
            language: 'cpp',
            codeTitle: 'verlet_step.cpp — Passo simplético de velocidade',
            codeContent: `struct Vec3 { double x, y, z; };

struct Body {
  Vec3 pos;
  Vec3 vel;
  Vec3 acc;
};

void velocity_verlet(Body& b, double dt, auto compute_accel) {
  b.pos.x += b.vel.x * dt + 0.5 * b.acc.x * dt * dt;
  b.pos.y += b.vel.y * dt + 0.5 * b.acc.y * dt * dt;
  b.pos.z += b.vel.z * dt + 0.5 * b.acc.z * dt * dt;

  const Vec3 next_acc = compute_accel(b.pos);
  b.vel.x += 0.5 * (b.acc.x + next_acc.x) * dt;
  b.vel.y += 0.5 * (b.acc.y + next_acc.y) * dt;
  b.vel.z += 0.5 * (b.acc.z + next_acc.z) * dt;
  b.acc = next_acc;
}`,
          },
        ],
      },
    ],
  },
  {
    id: 'ros2-arquitetura',
    slug: 'arquitetura-robotica-ros2-dds',
    title: 'Arquitetura Robótica com ROS 2',
    subtitle: 'Nós de ciclo de vida, QoS sobre DDS e pipelines determinísticos',
    author: 'Texto de demonstração',
    format: 'documentation',
    versionLabel: 'ROS 2 Jazzy',
    language: 'pt-BR',
    spineColor: '#5B5046',
    spineAccent: '#D8B48A',
    topics: ['Robótica', 'Arquitetura', 'Embarcados'],
    summary:
      'Referência prática sobre gerenciamento de estado com Lifecycle Nodes, calibração de perfis QoS e observabilidade em sistemas móveis.',
    licenseCode: null,
    sourceUrl: null,
    attribution:
      'Texto de demonstração, escrito para mostrar o Lectiolume. Não é a documentação oficial do ROS 2 nem foi revisado por quem a mantém.',
    sections: [
      {
        id: 'ros-s1',
        order: 1,
        title: '1. Perfis de QoS e Comunicação via DDS',
        estimatedMin: 4,
        blocks: [
          {
            id: 'ros-b1',
            type: 'paragraph',
            segments: [
              { text: 'Sob a camada de tópicos do ROS 2 opera o middleware ' },
              { text: 'DDS', glossaryTerm: 'DDS' },
              {
                text: ', que permite ajustar confiabilidade, durabilidade e histórico de mensagens por canal. Sensores de alta frequência como LiDAR geralmente usam ',
              },
              { text: 'Best Effort', mark: true },
              { text: ' para evitar filas obsoletas.' },
            ],
          },
          {
            id: 'ros-b2',
            type: 'table',
            tableHeaders: ['Canal', 'Reliability', 'History', 'Objetivo'],
            tableRows: [
              ['LiDAR / Câmera', 'BEST_EFFORT', 'KEEP_LAST (1)', 'Menor latência possível'],
              ['Mapa Estático', 'RELIABLE', 'TRANSIENT_LOCAL', 'Novos nós recebem mapa atual'],
              ['Parada de Emergência', 'RELIABLE', 'KEEP_LAST (5)', 'Garantia estrita de entrega'],
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'kotlin-desktop-concorrencia',
    slug: 'kotlin-arquitetura-concorrencia-estruturada',
    title: 'Kotlin Moderno & Concorrência Estruturada',
    subtitle: 'Coroutines, Flows reativos e aplicações desktop/JVM de baixo footprint',
    author: 'Texto de demonstração',
    format: 'documentation',
    versionLabel: 'Kotlin 2.1 / JDK 25',
    language: 'pt-BR',
    spineColor: '#7A4236',
    spineAccent: '#E7B089',
    topics: ['Kotlin', 'Arquitetura', 'Performance'],
    summary:
      'Boas práticas para modelar estado previsível com StateFlow, isolar I/O em dispatchers adequados e reduzir memória em ferramentas desktop.',
    licenseCode: null,
    sourceUrl: null,
    attribution:
      'Texto de demonstração, escrito para mostrar o Lectiolume. Não é a documentação oficial do Kotlin nem foi revisado por quem a mantém.',
    sections: [
      {
        id: 'kt-s1',
        order: 1,
        title: '1. Escopos Estruturados e Cancelamento Cooperativo',
        estimatedMin: 4,
        blocks: [
          {
            id: 'kt-b1',
            type: 'paragraph',
            segments: [
              { text: 'Ao usar ' },
              { text: 'Coroutines', glossaryTerm: 'Coroutines' },
              {
                text: ', toda tarefa assíncrona pertence a um ',
              },
              { text: 'CoroutineScope', code: true },
              {
                text: ' com ciclo de vida explícito. Quando um painel ou documento é fechado, todas as coletas filhas são canceladas automaticamente sem vazar threads.',
              },
            ],
          },
          {
            id: 'kt-b2',
            type: 'code',
            language: 'kotlin',
            codeTitle: 'ToolchainDiscovery.kt — Descoberta paralela segura',
            codeContent: `suspend fun discoverToolchains(): List<Toolchain> = coroutineScope {
  val compilers = async(Dispatchers.IO) { scanCompilers() }
  val debuggers = async(Dispatchers.IO) { scanDebugProbes() }
  mergeEnvironment(compilers.await(), debuggers.await())
}`,
          },
        ],
      },
    ],
  },
  {
    id: 'arquitetura-ui-ergonomica',
    slug: 'ergonomia-visual-interfaces-leitura',
    title: 'Ergonomia Visual & Sistemas de Grade 4/8px',
    subtitle: 'Raios concêntricos, contraste confortável e ritmo tipográfico em telas',
    author: 'Texto de demonstração',
    format: 'book',
    versionLabel: '1ª Edição',
    language: 'pt-BR',
    spineColor: '#6D5638',
    spineAccent: '#E8C58E',
    topics: ['Arquitetura', 'Performance'],
    summary:
      'Os fundamentos geométricos e fisiológicos que tornam interfaces de leitura agradáveis por horas: grade espacial, hierarquia de profundidade e contraste sem halação.',
    licenseCode: null,
    sourceUrl: null,
    attribution:
      'Texto de demonstração, escrito para mostrar o Lectiolume. Descreve as escolhas de design do próprio app.',
    sections: [
      {
        id: 'ui-s1',
        order: 1,
        title: 'Capítulo 1 — Matemática dos Raios Concêntricos',
        estimatedMin: 4,
        blocks: [
          {
            id: 'ui-b1',
            type: 'paragraph',
            segments: [
              {
                text: 'Quando um botão de canto arredondado reside dentro de uma cápsula flutuante, o olho humano detecta instantaneamente qualquer desvio óptico de até 1,5 pixel. A regra ',
              },
              { text: 'R_interno = R_externo - padding', mark: true },
              {
                text: ' garante curvaturas paralelas e sensação imediata de acabamento industrial.',
              },
            ],
          },
          {
            id: 'ui-b2',
            type: 'callout',
            calloutKind: 'tip',
            calloutTitle: 'Regra Prática da Grade 4px/8px',
            segments: [
              {
                text: 'Ilhas com 48px de altura, 4px de margem interna e raio externo de 16px acomodam controles internos de 40px com raio exato de 12px.',
              },
            ],
          },
        ],
      },
    ],
  },
];
