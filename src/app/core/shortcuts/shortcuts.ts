/**
 * Atalhos de teclado: a única tabela. O tradutor do teclado
 * (features/shell/keyboard-shortcuts.ts) decide por ela qual comando roda, e o painel "?"
 * a exibe. Para criar um atalho, acrescente aqui o comando e a linha; o compilador cobra
 * a ação correspondente no tradutor.
 */
export type CommandId =
  | 'search'
  | 'dismiss'
  | 'shortcuts'
  | 'ergonomics'
  | 'notebook'
  | 'openPinned'
  | 'toc'
  | 'focusMode'
  | 'readingMode'
  | 'nextPage'
  | 'prevPage'
  | 'scrollDown'
  | 'scrollUp';

/** Onde o atalho vale: em qualquer tela, no leitor, ou só num dos modos de leitura. */
export type ShortcutContext = 'app' | 'reader' | 'book' | 'docs';

export interface Shortcut {
  readonly command: CommandId;
  /**
   * Teclas que disparam o comando, na forma de `chordOf`: `KeyboardEvent.key` em minúsculas,
   * com `mod+` quando Ctrl ou ⌘ está pressionado (ex.: `mod+k`, `arrowright`, `?`).
   */
  readonly keys: readonly string[];
  readonly context: ShortcutContext;
  /** As teclas como aparecem na ajuda, uma por `<kbd>`. */
  readonly labels: readonly string[];
  readonly description: string;
  /** Impede a ação padrão do navegador (ex.: `/` abre a busca rápida no Firefox). */
  readonly preventDefault?: true;
}

export const SHORTCUTS: readonly Shortcut[] = [
  {
    command: 'search',
    keys: ['mod+k', '/'],
    context: 'app',
    labels: ['Ctrl K', '/'],
    description: 'Pesquisar obras / neste texto',
    preventDefault: true,
  },
  {
    command: 'dismiss',
    keys: ['escape'],
    context: 'app',
    labels: ['Esc'],
    description: 'Fechar glossário, painel ou Modo Foco',
  },
  {
    command: 'shortcuts',
    keys: ['?'],
    context: 'app',
    labels: ['?'],
    description: 'Mostrar estes atalhos',
    preventDefault: true,
  },
  {
    command: 'ergonomics',
    keys: ['e'],
    context: 'app',
    labels: ['e'],
    description: 'Abrir Centro de Ergonomia',
  },
  {
    command: 'notebook',
    keys: ['g'],
    context: 'app',
    labels: ['g'],
    description: 'Abrir Caderno de Grifos',
  },
  {
    command: 'openPinned',
    keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
    context: 'app',
    labels: ['1–9'],
    description: 'Abrir o fixado com esse número',
  },
  { command: 'toc', keys: ['t'], context: 'reader', labels: ['t'], description: 'Abrir Sumário' },
  {
    command: 'focusMode',
    keys: ['f'],
    context: 'reader',
    labels: ['f'],
    description: 'Alternar Modo Foco',
  },
  {
    command: 'readingMode',
    keys: ['m'],
    context: 'reader',
    labels: ['m'],
    description: 'Alternar Documentação / Livro Aberto',
  },
  {
    command: 'nextPage',
    keys: ['arrowright', 'l'],
    context: 'book',
    labels: ['→', 'l'],
    description: 'Próxima página (Livro Aberto)',
  },
  {
    command: 'prevPage',
    keys: ['arrowleft', 'h'],
    context: 'book',
    labels: ['←', 'h'],
    description: 'Página anterior (Livro Aberto)',
  },
  {
    command: 'scrollDown',
    keys: ['j'],
    context: 'docs',
    labels: ['j'],
    description: 'Rolar para baixo (Documentação)',
  },
  {
    command: 'scrollUp',
    keys: ['k'],
    context: 'docs',
    labels: ['k'],
    description: 'Rolar para cima (Documentação)',
  },
];
