import { ContentBlock, TextSegment } from '../models';
import { normalizePage } from './cppreference-page';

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

describe('página do cppreference → texto: tabelas, expoentes, marcas e recuo', () => {
  it('tabela: legenda, cabeçalho em duas linhas numa só e as linhas de cada célula', () => {
    const [table] = blocksOf(`<table class="wikitable"><caption> Types allowed
      </caption><tbody>
      <tr><th rowspan="2">Type</th><th colspan="2">Value range</th></tr>
      <tr><th>Approximate</th><th>Exact</th></tr>
      <tr><td>int<br>long int</td><td><ul><li>min:<br>± 3.27 · 10<sup>4</sup></li></ul></td>
        <td>-(2<span class="t-su">N-1<br></span>-1)</td></tr></tbody></table>`);
    expect(table).toMatchObject({
      tableCaption: 'Types allowed',
      tableHeaders: ['Type', 'Value range · Approximate', 'Value range · Exact'],
      tableRows: [['int\nlong int', 'min:\n± 3.27 · 10⁴', '-(2^(N-1)-1)']],
    });
  });

  it('expoentes: algarismos sobrescritos, circunflexo para o resto; a nota continua [note 1]', () => {
    const [p] =
      blocksOf(`<p>LHS * 2<span class="t-su">RHS<br></span>, modulo 2<span class="t-su">n<br></span>,
      10<sup>−\ufeff38</sup>, rank<sup>1</sup>, 80<sup class="reference"><a href="#n">[note 1]</a></sup></p>`);
    expect(text(p.segments)).toBe('LHS * 2^RHS, modulo 2ⁿ, 10⁻³⁸, rank¹, 80[note 1]');
  });

  it('o LaTeX escondido do MathJax sai; fica a cópia em texto', () => {
    const [p] = blocksOf(
      `<p>from <span class="mjax" style="display:none">\\(\\scriptsize -2^{N-1}\\)</span><span class="mjax-fallback texhtml">-2<span class="t-su">N-1<br></span></span> on</p>`,
    );
    expect(text(p.segments)).toBe('from -2^(N-1) on');
  });

  it('a marca de versão ganha espaço dos dois lados, menos antes de pontuação', () => {
    const [p] =
      blocksOf(`<p>two<span class="t-mark-rev">(until C23)</span>three<span class="t-mark-rev">(since C23)</span>,
      <code>long long</code><span class="t-mark-rev">(C99)</span><code>x</code></p>`);
    expect(text(p.segments)).toBe('two (until C23) three (since C23), long long (C99) x');
  });

  it('o texto recuado com <dl><dd> guarda o nível do recuo', () => {
    const blocks = blocksOf(`<ul><li>basic types</li></ul>
      <dl><dd><ul><li>signed integer types</li></ul>
        <dl><dd><ul><li>standard: <code>int</code></li></ul></dd></dl></dd></dl>
      <p>back</p>`);
    expect(blocks.map((b) => [b.listItems?.map(text) ?? text(b.segments), b.indent])).toEqual([
      [['basic types'], undefined],
      [['signed integer types'], 1],
      [['standard: int'], 2],
      ['back', undefined],
    ]);
  });
});
