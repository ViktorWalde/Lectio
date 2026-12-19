import { ContentBlock, Section, WorkMeta } from '../models';
import { extractBlockText } from './block-text';
import { base64Url, canRun, compilerExplorerUrl } from './compiler-explorer';
import { closedAround, foldParts, hiddenBlocks, initiallyClosed } from './folds';
import { blockWeight } from './pagination';
import { groupBySeries } from './shelf-groups';

const h = (id: string, level: 3 | 4 = 3, collapsed = false): ContentBlock => ({
  id,
  type: 'heading',
  headingLevel: level,
  segments: [{ text: id }],
  ...(collapsed ? { collapsed } : {}),
});
const p = (id: string): ContentBlock => ({ id, type: 'paragraph', segments: [{ text: id }] });
const section = (id: string, blocks: ContentBlock[]): Section => ({
  id,
  order: 1,
  title: id,
  estimatedMin: 1,
  blocks,
});

describe('partes recolhíveis', () => {
  const sections = [
    section('s1', [
      p('a'),
      h('syntax'),
      p('b'),
      h('detalhe', 4),
      p('c'),
      h('refs', 3, true),
      p('d'),
    ]),
    section('s2', [p('e'), h('ex'), p('f')]),
  ];
  const parts = foldParts(sections);

  it('cada subtítulo cobre até o próximo de nível igual ou maior, sem passar da seção', () => {
    expect(parts.get('syntax')).toEqual(['b', 'detalhe', 'c']);
    expect(parts.get('detalhe')).toEqual(['c']);
    expect(parts.get('refs')).toEqual(['d']);
    expect(parts.get('ex')).toEqual(['f']);
  });

  it('começa com as partes de consulta fechadas, e abrir a do bloco o põe à vista', () => {
    const closed = initiallyClosed(sections);
    expect(closed).toEqual(new Set(['refs']));
    expect(hiddenBlocks(parts, closed)).toEqual(new Set(['d']));
    const both = new Set(['syntax', 'detalhe']);
    expect(hiddenBlocks(parts, both)).toEqual(new Set(['b', 'detalhe', 'c']));
    expect(closedAround(parts, both, 'c')).toEqual(['syntax', 'detalhe']);
    expect(closedAround(parts, both, 'a')).toEqual([]);
  });
});

describe('executar no Compiler Explorer', () => {
  it('base64 de URL, sem `=`, igual ao padrão', () => {
    expect(base64Url('Man')).toBe('TWFu');
    expect(base64Url('Ma')).toBe('TWE');
    expect(base64Url('M')).toBe('TQ');
    expect(base64Url('ÿþ?')).toBe('__4_');
  });

  it('põe o código e o compilador de C no estado do link, só com ASCII', () => {
    const url = compilerExplorerUrl('int main(void) { puts("olá"); }', 'c');
    expect(url.startsWith('https://godbolt.org/clientstate/')).toBe(true);
    const b64 = url.split('/clientstate/')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    expect(json).toContain('ol\\u00e1');
    const state = JSON.parse(json);
    expect(state.sessions[0].source).toBe('int main(void) { puts("olá"); }');
    expect(state.sessions[0].executors[0].compiler.id).toBe('cg162');
    expect(canRun('c')).toBe(true);
    expect(canRun('text')).toBe(false);
  });

  it('exemplo com ajuste: outro compilador e opções somadas às de sempre', () => {
    const decode = (url: string) => {
      const b64 = url.split('/clientstate/')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)));
    };
    const old = decode(compilerExplorerUrl('void f(x) int x; {}', 'c', { options: '-std=c17' }));
    expect(old.sessions[0].executors[0].compiler).toMatchObject({
      id: 'cg162',
      options: '-O2 -Wall -std=c17',
    });
    const clang = decode(compilerExplorerUrl('int main(void) {}', 'c', { compiler: 'clang' }));
    expect(clang.sessions[0].executors[0].compiler).toMatchObject({
      id: 'cclang2310',
      options: '-O2 -Wall',
    });
  });
});

describe('estante por série', () => {
  const work = (id: string, volume?: number) =>
    ({
      id,
      ...(volume ? { series: { id: 'c', title: 'C', volume, volumes: 2 } } : {}),
    }) as WorkMeta;

  it('junta os volumes em ordem e deixa as avulsas por último', () => {
    const groups = groupBySeries([work('solta'), work('v2', 2), work('v1', 1)]);
    expect(groups.map((g) => [g.series?.title ?? null, g.works.map((w) => w.id)])).toEqual([
      ['C', ['v1', 'v2']],
      [null, ['solta']],
    ]);
    expect(groupBySeries([work('a')])).toEqual([{ series: null, works: [work('a')] }]);
  });
});

describe('cartões e exercícios no texto e na paginação', () => {
  const cards: ContentBlock = {
    id: 'c',
    type: 'cards',
    cards: [{ title: 'Scope', text: [{ text: 'Onde um nome vale.' }], link: { workId: 'w' } }],
  };
  const quiz: ContentBlock = {
    id: 'q',
    type: 'quiz',
    quiz: {
      prompt: [{ text: 'Qual?' }],
      options: [[{ text: 'um' }], [{ text: 'dois' }]],
      answer: 1,
      explanation: [{ text: 'Segredo.' }],
    },
  };

  it('a busca acha o cartão e a pergunta, mas não a explicação', () => {
    expect(extractBlockText(cards)).toBe('Scope Onde um nome vale.');
    expect(extractBlockText(quiz)).toBe('Qual?\num\ndois');
  });

  it('cada um tem peso próprio na estimativa de página', () => {
    expect(blockWeight({ block: cards, isSectionStart: false })).toBe(150);
    expect(blockWeight({ block: quiz, isSectionStart: false })).toBeGreaterThan(300);
  });
});
