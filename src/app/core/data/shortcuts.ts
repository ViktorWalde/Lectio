/** Atalhos exibidos no painel de ajuda. A implementação está em features/shell/keyboard-shortcuts.ts. */
export interface ShortcutHelp {
  readonly keys: string;
  readonly description: string;
}

export const SHORTCUT_HELP: readonly ShortcutHelp[] = [
  { keys: 'Ctrl K', description: 'Pesquisar obras / neste texto' },
  { keys: '← / →', description: 'Virar página no Livro Aberto' },
  { keys: 'm', description: 'Alternar Docs / Livro Aberto' },
  { keys: 'e', description: 'Abrir Centro de Ergonomia' },
  { keys: 'g', description: 'Abrir Caderno de Grifos' },
  { keys: 't', description: 'Abrir Sumário da obra' },
  { keys: 'f', description: 'Alternar Modo Foco' },
  { keys: 'Esc', description: 'Fechar painel / glossário' },
];
