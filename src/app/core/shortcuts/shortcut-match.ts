import { SHORTCUTS, Shortcut, ShortcutContext } from './shortcuts';

/** O que importa do evento de teclado (KeyboardEvent tem estes campos). */
export interface KeyPress {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
}

/** Onde o usuário está quando aperta a tecla. */
export interface KeyContext {
  /** O foco está num campo de texto: tecla única ali é digitação, não atalho. */
  readonly typing: boolean;
  readonly inReader: boolean;
  readonly bookMode: boolean;
}

/** A tecla na notação da tabela; null para combinações com Alt (são do sistema). */
export function chordOf(press: KeyPress): string | null {
  if (press.altKey) return null;
  const key = press.key.toLowerCase();
  return press.ctrlKey || press.metaKey ? `mod+${key}` : key;
}

/**
 * Tecla única nunca sequestra o que se digita nem combinações do navegador (Ctrl+F,
 * Ctrl+T…): dentro de campos de texto valem só os atalhos com Ctrl/⌘ e o Esc.
 */
function worksWhileTyping(chord: string): boolean {
  return chord.startsWith('mod+') || chord === 'escape';
}

function contextMatches(context: ShortcutContext, where: KeyContext): boolean {
  switch (context) {
    case 'app':
      return true;
    case 'reader':
      return where.inReader;
    case 'book':
      return where.inReader && where.bookMode;
    case 'docs':
      return where.inReader && !where.bookMode;
  }
}

/** O atalho que esta tecla dispara aqui, ou null. */
export function shortcutFor(press: KeyPress, where: KeyContext): Shortcut | null {
  const chord = chordOf(press);
  if (!chord || (where.typing && !worksWhileTyping(chord))) return null;
  return SHORTCUTS.find((s) => s.keys.includes(chord) && contextMatches(s.context, where)) ?? null;
}
