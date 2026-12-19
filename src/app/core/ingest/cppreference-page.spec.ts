import { ContentBlock, TextSegment } from '../models';
import { normalizePage, pageTitle, readingMinutes } from './cppreference-page';
import { GAP } from './gaps';

/** Uma página no formato do arquivo offline: título, barra de navegação e conteúdo. */
function page(content: string, title = 'Pointer declaration'): Document {
  return new DOMParser().parseFromString(
    `<html><body><h1 id="firstHeading">${title}</h1><div id="mw-content-text">
      <div class="t-navbar"><a href="../c.html">C</a> Navegação</div>${content}</div></body></html>`,
    'text/html',
  );
}

const SPEC = {
  path: 'c/language/pointer.html',
  order: 7,
  codeLanguage: 'c',
  siteBase: 'https://en.cppreference.com/w/',
};

const convert = (content: string) => normalizePage(page(content), SPEC);
const blocksOf = (content: string): ContentBlock[] => convert(content).section.blocks;
const text = (segments: readonly TextSegment[] = []) => segments.map((s) => s.text).join('');

describe('página do cppreference → seção', () => {
  it('monta a seção: id pelo caminho, título, ordem, link do original e sem a navegação', () => {
    const { section } = convert('<p>Pointer is a type.</p>');
    expect(section).toMatchObject({
      id: 'c-language-pointer',
      order: 7,
      title: 'Pointer declaration',
      estimatedMin: 1,
      sourceUrl: 'https://en.cppreference.com/w/c/language/pointer',
    });
    expect(section.blocks).toEqual([
      {
        id: 'c-language-pointer.intro.0',
        type: 'paragraph',
        segments: [{ text: 'Pointer is a type.' }],
      },
    ]);
  });

  it('subtítulos abrem uma âncora nova; os ids contam dentro de cada uma', () => {
    const blocks = blocksOf(`
      <p>intro</p>
      <h3><span class="mw-headline" id="Syntax">Syntax</span></h3><p>a</p><p>b</p>
      <h4><span class="mw-headline" id="Pointers_to_void">Pointers to <code>void</code></span></h4><p>c</p>`);
    expect(blocks.map((b) => [b.id, b.type, b.headingLevel])).toEqual([
      ['c-language-pointer.intro.0', 'paragraph', undefined],
      ['c-language-pointer.Syntax.0', 'heading', 3],
      ['c-language-pointer.Syntax.1', 'paragraph', undefined],
      ['c-language-pointer.Syntax.2', 'paragraph', undefined],
      ['c-language-pointer.Pointers_to_void.0', 'heading', 4],
      ['c-language-pointer.Pointers_to_void.1', 'paragraph', undefined],
    ]);
    expect(blocks[4].segments).toEqual([{ text: 'Pointers to ' }, { text: 'void', code: true }]);
  });

  it('código do GeSHi: linguagem pela classe e o espaço duro das linhas vazias como espaço', () => {
    const [example, output] = blocksOf(`
      <div class="t-example"><div class="t-example-live-link"><div class="coliru-btn">Run this code</div></div>
        <div class="mw-geshi"><div class="c source-c"><pre class="de1"><span>int</span> n;\n\u00A0\nprintf("%d\u00A0n", n);\n</pre></div></div>
        <div class="mw-geshi"><div class="text source-text"><pre class="de1">42\n</pre></div></div></div>`);
    expect(example).toMatchObject({
      type: 'code',
      language: 'c',
      codeContent: 'int n;\n\nprintf("%d n", n);',
    });
    expect(output).toMatchObject({ type: 'code', language: 'text', codeContent: '42' });
  });

  it('quadro de sintaxe vira código, com o número e a versão no fim da linha', () => {
    const [syntax] = blocksOf(`<table class="t-sdsc-begin"><tbody>
      <tr><td colspan="10" class="t-sdsc-sep"></td></tr>
      <tr class="t-sdsc"><td><code><b>struct</b></code> <span class="t-spar">name</span> <code><b>{</b></code> <span class="t-spar">list</span> <code><b>}</b></code></td><td>(1)</td><td></td></tr>
      <tr class="t-sdsc"><td><code><b>struct</b></code> <span class="t-spar">name</span></td><td>(2)</td><td><span class="t-mark-rev">(since C23)</span></td></tr>
    </tbody></table>`);
    expect(syntax).toMatchObject({ type: 'code', language: 'c' });
    expect(syntax.codeContent).toBe('struct name { list }   (1)\nstruct name   (2) (since C23)');
  });

  it('parâmetros e "veja também" viram listas "nome – descrição"', () => {
    const [params, seeAlso] = blocksOf(`
      <table class="t-par-begin"><tbody><tr class="t-par"><td><span class="t-spar">name</span></td><td>-</td><td>the name of the struct</td></tr></tbody></table>
      <table class="t-dsc-begin"><tbody>
        <tr class="t-dsc"><td><div class="t-dsc-member-div"><div><a href="x.html">alignas</a></div><div><span class="t-mark-rev">(C11)</span></div></div></td><td>sets alignment</td></tr>
        <tr class="t-dsc"><td colspan="2"><div class="t-dsc-see"><a href="y.html">C++ documentation</a> for <span>Pointer</span></div></td></tr>
      </tbody></table>`);
    expect(params.listItems).toEqual([
      [{ text: 'name', code: true }, { text: ' – the name of the struct' }],
    ]);
    expect(seeAlso.listItems).toEqual([
      [
        { text: 'alignas', code: true, link: { url: 'x.html' } },
        { text: ' (C11) – sets alignment' },
      ],
      [{ text: 'C++ documentation', link: { url: 'y.html' } }, { text: ' for Pointer' }],
    ]);
  });

  it('texto de uma versão da norma: blocos comuns, com a marca no fim do primeiro parágrafo', () => {
    const blocks = blocksOf(`<table class="t-rev-begin"><tbody>
      <tr class="t-rev"><td><p>Separators are allowed.</p></td><td><span class="t-mark-rev">(since C23)</span></td></tr>
      <tr class="t-rev"><td><div class="mw-geshi"><div class="c source-c"><pre>int x;</pre></div></div></td><td>(until C99)</td></tr>
    </tbody></table>`);
    expect(blocks.map((b) => (b.type === 'code' ? b.codeContent : text(b.segments)))).toEqual([
      'Separators are allowed. (since C23)',
      '(until C99)',
      'int x;',
    ]);
  });

  it('rótulo de item sozinho ("3)") entra no começo do bloco seguinte', () => {
    const blocks = blocksOf(`<div class="t-li1"><span class="t-li">3)</span>
      <table class="t-rev-begin"><tbody><tr class="t-rev"><td>Returns zero.</td><td>(since C99)</td></tr></tbody></table></div>`);
    expect(blocks.map((b) => text(b.segments))).toEqual(['3) Returns zero. (since C99)']);
  });

  it('listas: aninhada é achatada com travessão; código dentro de item sai como bloco próprio', () => {
    const { section, gaps } = convert(`<ol>
      <li>one<ul><li>inner</li></ul></li>
      <li>two <span class="t-c"><span class="mw-geshi">x</span></span><div class="mw-geshi"><div class="c source-c"><pre>int y;</pre></div></div></li>
      <li>three</li></ol>`);
    expect(
      section.blocks.map((b) => [b.type, b.listOrdered, b.listItems?.map(text) ?? b.codeContent]),
    ).toEqual([
      ['list', true, ['one', '– inner', 'two x']],
      ['code', undefined, 'int y;'],
      ['list', true, ['three']],
    ]);
    expect(gaps).toEqual({ [GAP.blockInList]: 1, [GAP.nestedList]: 1 });
  });

  it('tabela comum: cabeçalho de <th>; a célula de várias linhas repete o texto em cada uma', () => {
    const [table] = blocksOf(`<table class="wikitable"><tbody>
      <tr><th>Precedence</th><th>Operator</th><th>Associativity</th></tr>
      <tr><td rowspan="2">1</td><td>++</td><td rowspan="2">Left-to-right</td></tr>
      <tr><td>()</td></tr></tbody></table>`);
    expect(table).toMatchObject({
      type: 'table',
      tableHeaders: ['Precedence', 'Operator', 'Associativity'],
      tableRows: [
        ['1', '++', 'Left-to-right'],
        ['1', '()', 'Left-to-right'],
      ],
    });
  });

  it('índice da linguagem: a tabela de diagramação vira categorias com listas linha a linha', () => {
    const blocks = blocksOf(`<table cellpadding="5"><tbody><tr><td>
      <p><b><a href="language/basic_concepts.html">Basic concepts</a></b></p>
      <div class="mainpagediv"><p><a href="comment.html">Comments</a><br>
        <a href="a.html">Identifier</a> - <a href="b.html">Scope</a><br></p></div>
    </td></tr></tbody></table>`);
    expect(blocks.map((b) => (b.listItems ? b.listItems.map(text) : text(b.segments)))).toEqual([
      'Basic concepts',
      ['Comments', 'Identifier - Scope'],
    ]);
  });

  it('tabela que só arruma uma lista em colunas vira uma lista só, com os links', () => {
    const [list] = blocksOf(`<table class="wikitable"><tbody><tr>
      <td><p><a href="../keyword/auto.html"><code>auto</code></a><br><a href="../keyword/if.html"><code>if</code></a> (C23)<br></p></td>
      <td><p><a href="../keyword/int.html"><code>int</code></a><br></p></td></tr></tbody></table>`);
    expect(list.type).toBe('list');
    expect(list.listItems?.map(text)).toEqual(['auto', 'if (C23)', 'int']);
    expect(list.listItems?.[0][0]).toEqual({
      text: 'auto',
      code: true,
      link: { url: '../keyword/auto.html' },
    });
  });

  it('referências começam recolhidas; exemplo com main pode ser executado', () => {
    const blocks = blocksOf(`<h3><span class="mw-headline" id="Example">Example</span></h3>
      <div class="mw-geshi"><div class="c source-c"><pre>int main(void) { return 0; }</pre></div></div>
      <div class="mw-geshi"><div class="c source-c"><pre>int x;</pre></div></div>
      <h3><span class="mw-headline" id="References">References</span></h3>`);
    expect(blocks.map((b) => [b.type, !!b.collapsed, !!b.runnable])).toEqual([
      ['heading', false, false],
      ['code', false, true],
      ['code', false, false],
      ['heading', true, false],
    ]);
  });

  it('avisos editoriais do wiki saem e são contados', () => {
    const { section, gaps } = convert(
      '<table class="metadata ambox"><tr><td>This section is incomplete</td></tr></table><p>ok</p>',
    );
    expect(section.blocks.map((b) => text(b.segments))).toEqual(['ok']);
    expect(gaps).toEqual({ [GAP.notice]: 1 });
  });
});

describe('título e tempo de leitura', () => {
  it('página sem título no wiki mostra só o nome, não o caminho', () => {
    expect(pageTitle(page('', 'c/language/auto'), 'c/language/auto.html')).toBe('auto');
    expect(pageTitle(page('', 'if statement'), 'c/language/if.html')).toBe('if statement');
  });

  it('200 palavras por minuto, no mínimo um', () => {
    const para = (words: number): ContentBlock => ({
      id: 'p',
      type: 'paragraph',
      segments: [{ text: 'palavra '.repeat(words) }],
    });
    expect(readingMinutes([])).toBe(1);
    expect(readingMinutes([para(1000)])).toBe(5);
  });
});
