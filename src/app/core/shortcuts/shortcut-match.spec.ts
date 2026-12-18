import { KeyContext, chordOf, shortcutFor } from './shortcut-match';
import { CommandId, SHORTCUTS } from './shortcuts';

const press = (key: string, mods: { ctrl?: boolean; meta?: boolean; alt?: boolean } = {}) => ({
  key,
  ctrlKey: mods.ctrl ?? false,
  metaKey: mods.meta ?? false,
  altKey: mods.alt ?? false,
});

const home: KeyContext = { typing: false, inReader: false, bookMode: false };
const docs: KeyContext = { typing: false, inReader: true, bookMode: false };
const book: KeyContext = { typing: false, inReader: true, bookMode: true };

const commandOf = (key: string, where: KeyContext, mods = {}): CommandId | undefined =>
  shortcutFor(press(key, mods), where)?.command;

describe('chordOf', () => {
  it('normaliza a tecla: minúsculas e mod+ para Ctrl ou ⌘', () => {
    expect(chordOf(press('E'))).toBe('e');
    expect(chordOf(press('ArrowRight'))).toBe('arrowright');
    expect(chordOf(press('k', { ctrl: true }))).toBe('mod+k');
    expect(chordOf(press('k', { meta: true }))).toBe('mod+k');
    expect(chordOf(press('k', { alt: true }))).toBeNull();
  });
});

describe('shortcutFor', () => {
  it('cada tecla aparece uma vez por contexto na tabela (sem atalho ambíguo)', () => {
    const seen = new Set<string>();
    for (const s of SHORTCUTS) {
      for (const key of s.keys) {
        const id = `${s.context}:${key}`;
        expect(seen.has(id), id).toBe(false);
        seen.add(id);
      }
    }
  });

  it('busca com Ctrl+K, ⌘+K ou /', () => {
    expect(commandOf('k', home, { ctrl: true })).toBe('search');
    expect(commandOf('k', docs, { meta: true })).toBe('search');
    expect(commandOf('/', home)).toBe('search');
  });

  it('dentro de um campo de texto só valem Ctrl/⌘+K e Esc', () => {
    const typing = { ...docs, typing: true };
    expect(commandOf('k', typing, { ctrl: true })).toBe('search');
    expect(commandOf('Escape', typing)).toBe('dismiss');
    expect(commandOf('/', typing)).toBeUndefined();
    expect(commandOf('e', typing)).toBeUndefined();
    expect(commandOf('k', typing)).toBeUndefined();
  });

  it('não sequestra combinações do navegador', () => {
    expect(commandOf('f', docs, { ctrl: true })).toBeUndefined();
    expect(commandOf('t', docs, { ctrl: true })).toBeUndefined();
  });

  it('atalhos do leitor só valem no leitor', () => {
    expect(commandOf('t', home)).toBeUndefined();
    expect(commandOf('f', home)).toBeUndefined();
    expect(commandOf('t', docs)).toBe('toc');
    expect(commandOf('m', book)).toBe('readingMode');
  });

  it('a mesma tecla muda de papel conforme o modo de leitura', () => {
    expect(commandOf('ArrowRight', book)).toBe('nextPage');
    expect(commandOf('l', book)).toBe('nextPage');
    expect(commandOf('h', book)).toBe('prevPage');
    expect(commandOf('ArrowRight', docs)).toBeUndefined();
    expect(commandOf('j', docs)).toBe('scrollDown');
    expect(commandOf('k', docs)).toBe('scrollUp');
    expect(commandOf('k', book)).toBeUndefined();
  });

  it('1 a 9 abrem os fixados em qualquer tela, mas não enquanto se digita', () => {
    for (const key of ['1', '5', '9']) expect(commandOf(key, home)).toBe('openPinned');
    expect(commandOf('3', book)).toBe('openPinned');
    expect(commandOf('3', { ...docs, typing: true })).toBeUndefined();
    expect(commandOf('0', home)).toBeUndefined();
  });

  it('a ajuda mostra os seis atalhos que faltavam (A-7)', () => {
    const labels = SHORTCUTS.flatMap((s) => s.labels);
    for (const key of ['/', '?', 'h', 'l', 'j', 'k']) expect(labels).toContain(key);
  });
});
