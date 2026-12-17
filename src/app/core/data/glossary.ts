import { GlossaryEntry } from '../models';

export const GLOSSARY: Readonly<Record<string, GlossaryEntry>> = {
  'Zero-Overhead': {
    term: 'Zero-Overhead',
    category: 'C++ & Performance',
    definition:
      'Princípio de design segundo o qual você não paga pelo que não usa, e o que usa é tão eficiente quanto código escrito manualmente em baixo nível.',
    curiosity:
      'Formulado por Bjarne Stroustrup para orientar a evolução da biblioteca padrão ISO C++ desde os anos 1980.',
  },
  'std::expected': {
    term: 'std::expected',
    category: 'C++23',
    definition:
      'Template de biblioteca padrão que armazena um valor válido T ou um erro E sem recorrer a exceções dinâmicas, permitindo composição monádica com and_then e transform.',
    curiosity:
      'Muito adotado em firmware e sistemas críticos compilados com -fno-exceptions por garantir custo previsível.',
  },
  DMA: {
    term: 'DMA',
    category: 'Sistemas Embarcados',
    definition:
      'Direct Memory Access — controlador dedicado que transfere blocos de dados entre periféricos (SPI, UART, ADC) e memória RAM sem consumir ciclos da CPU.',
    curiosity:
      'Combinado com double-buffering, permite capturar amostras em MHz mantendo o núcleo livre para processamento DSP.',
  },
  ISR: {
    term: 'ISR',
    category: 'Tempo Real',
    definition:
      'Interrupt Service Routine — função disparada assincronamente por hardware. Deve ser curta, determinística e evitar alocações dinâmicas ou bloqueios.',
    curiosity:
      'A prática moderna delega o trabalho pesado para uma task ou fila lock-free acionada pela ISR.',
  },
  RAII: {
    term: 'RAII',
    category: 'Arquitetura',
    definition:
      'Resource Acquisition Is Initialization — o ciclo de vida de memória, locks, descritores ou periféricos fica acoplado ao escopo determinístico de um objeto.',
    curiosity:
      'Elimina vazamentos em caminhos de erro sem exigir coletor de lixo em tempo de execução.',
  },
  'Verlet Integration': {
    term: 'Verlet Integration',
    category: 'Física Computacional',
    definition:
      'Método numérico simplético de 2ª ordem que calcula a próxima posição a partir das duas posições anteriores, preservando energia e estabilidade orbital.',
    curiosity:
      'Amplamente usado em simulações moleculares e motores de partículas 3D por tolerar passos de tempo maiores que Euler.',
  },
  DDS: {
    term: 'DDS',
    category: 'Robótica & ROS 2',
    definition:
      'Data Distribution Service — middleware publish/subscribe descentralizado com perfis de Qualidade de Serviço (QoS) para comunicação em tempo real.',
    curiosity:
      'Permite descoberta automática de nós na rede sem depender de um servidor central (master) único.',
  },
  Coroutines: {
    term: 'Coroutines',
    category: 'Kotlin & Concorrência',
    definition:
      'Computações suspensíveis leves gerenciadas em espaço de usuário que substituem bloqueios de threads por máquinas de estado eficientes.',
    curiosity:
      'Milhares de corrotinas podem coexistir em um pequeno pool de threads usando concorrência estruturada.',
  },
};
