import {
  MAX_PINS,
  MAX_RECENTS,
  QuickEntry,
  inCatalog,
  sanitizeQuickEntries,
  togglePin,
  visit,
} from './quick-access';

const entry = (workId: string, sectionId: string | null = null, at = 1): QuickEntry => ({
  workId,
  sectionId,
  workTitle: `Obra ${workId}`,
  sectionTitle: sectionId ? `Seção ${sectionId}` : null,
  at,
});

describe('togglePin', () => {
  it('fixa no fim e desfixa o mesmo lugar', () => {
    const one = togglePin([], entry('a'));
    expect(one.result).toBe('pinned');
    const two = togglePin(one.pins, entry('a', 'a-s2'));
    expect(two.pins.map((p) => p.sectionId)).toEqual([null, 'a-s2']);

    const back = togglePin(two.pins, entry('a', 'a-s2', 99));
    expect(back.result).toBe('unpinned');
    expect(back.pins).toEqual([entry('a')]);
  });

  it('obra e seção da mesma obra são lugares diferentes', () => {
    const pins = togglePin([entry('a')], entry('a', 'a-s1')).pins;
    expect(pins).toHaveLength(2);
  });

  it(`não passa de ${MAX_PINS} (um por tecla)`, () => {
    const full = Array.from({ length: MAX_PINS }, (_, i) => entry(`w${i}`));
    const res = togglePin(full, entry('extra'));
    expect(res.result).toBe('full');
    expect(res.pins).toEqual(full);
    // desfixar continua possível com a lista cheia
    expect(togglePin(full, entry('w3')).result).toBe('unpinned');
  });
});

describe('visit', () => {
  it('põe a seção no topo sem repetir', () => {
    let list = visit([], entry('a', 'a-s1', 1));
    list = visit(list, entry('b', 'b-s1', 2));
    list = visit(list, entry('a', 'a-s1', 3));
    expect(list.map((r) => `${r.workId}/${r.sectionId}@${r.at}`)).toEqual(['a/a-s1@3', 'b/b-s1@2']);
  });

  it(`guarda só as ${MAX_RECENTS} mais novas`, () => {
    let list: QuickEntry[] = [];
    for (let i = 0; i < MAX_RECENTS + 3; i++) list = visit(list, entry('a', `s${i}`, i));
    expect(list).toHaveLength(MAX_RECENTS);
    expect(list[0].sectionId).toBe(`s${MAX_RECENTS + 2}`);
  });
});

describe('inCatalog', () => {
  it('esconde lugares de obras que saíram do acervo', () => {
    expect(inCatalog([entry('a'), entry('sumiu')], new Set(['a']))).toEqual([entry('a')]);
  });
});

describe('sanitizeQuickEntries', () => {
  it('mantém só entradas válidas, sem repetir, até o limite', () => {
    const raw = [
      entry('a'),
      { ...entry('b'), extra: 1 },
      entry('a'),
      { workId: 'c' },
      null,
      entry('d', 'd-s1'),
    ];
    expect(sanitizeQuickEntries(raw, 2)).toEqual([entry('a'), entry('b')]);
    expect(sanitizeQuickEntries(raw, 9).map((e) => e.workId)).toEqual(['a', 'b', 'd']);
  });

  it('formato inesperado vira lista vazia', () => {
    expect(sanitizeQuickEntries({ not: 'a list' }, 9)).toEqual([]);
    expect(sanitizeQuickEntries(undefined, 9)).toEqual([]);
  });
});
