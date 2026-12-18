import { anchorId } from './block-sink';
import { flatText } from './dom';
import { Gaps } from './gaps';
import { inlineSegments, tidy } from './inline';

const fragment = (html: string): Element =>
  new DOMParser().parseFromString(`<div id="x">${html}</div>`, 'text/html').getElementById('x')!;

const segments = (html: string, gaps = new Gaps()) =>
  inlineSegments(fragment(html).childNodes, gaps);

describe('texto corrido do cppreference', () => {
  it('marca como código as tags e as classes de código; o resto vira texto', () => {
    expect(
      segments(
        'The <span class="t-spar">declarator</span> of <code><b>*</b></code> and <span class="t-c"><span class="mw-geshi">x <span>+</span> 1</span></span>.',
      ),
    ).toEqual([
      { text: 'The ' },
      { text: 'declarator', code: true },
      { text: ' of ' },
      { text: '*', code: true },
      { text: ' and ' },
      { text: 'x + 1', code: true },
      { text: '.' },
    ]);
  });

  it('junta espaços, quebras e o espaço duro, e apaga os caracteres invisíveis', () => {
    expect(segments('  a\n  b\u00A0 c \uFEFF(optional)\u200E ')).toEqual([
      { text: 'a b c (optional)' },
    ]);
  });

  it('separa com espaço o que o HTML separa em blocos ou com <br>', () => {
    expect(segments('<div>alignas</div><div>(C11)</div>um<br>dois')).toEqual([
      { text: 'alignas (C11) um dois' },
    ]);
  });

  it('guarda o destino dos links, sem o espaço das pontas, e o link do código', () => {
    expect(
      segments(
        'see <a href="array.html"> arrays </a> and <span class="t-lc"><a href="io.html">printf</a></span>',
      ),
    ).toEqual([
      { text: 'see ' },
      { text: 'arrays', link: { url: 'array.html' } },
      { text: ' and ' },
      { text: 'printf', code: true, link: { url: 'io.html' } },
    ]);
  });

  it('não junta vizinhos com links diferentes nem guarda link para página inexistente', () => {
    expect(
      segments('<a href="a.html">um</a><a href="b.html">dois</a> <a class="new" href="c">três</a>'),
    ).toEqual([
      { text: 'um', link: { url: 'a.html' } },
      { text: 'dois', link: { url: 'b.html' } },
      { text: ' três' },
    ]);
  });

  it('ignora o botão de edição e a volta da nota de rodapé', () => {
    expect(
      segments(
        'Notes<span class="editsection">[edit]</span><span class="mw-cite-backlink">↑</span>',
      ),
    ).toEqual([{ text: 'Notes' }]);
  });

  it('tidy: junta vizinhos do mesmo tipo e tira o espaço das pontas e de dentro do código', () => {
    expect(
      tidy([
        { text: ' a ' },
        { text: ' b' },
        { text: ' x ', code: true },
        { text: 'y', code: true },
        { text: ' ' },
      ]),
    ).toEqual([{ text: 'a b' }, { text: 'xy', code: true }]);
  });
});

describe('flatText', () => {
  it('lê células e divs numa linha só', () => {
    expect(flatText(fragment('<table><tr><td>a</td><td>b <b>c</b></td></tr></table>'))).toBe(
      'a b c',
    );
    expect(flatText(null)).toBe('');
  });
});

describe('âncoras dos ids de bloco', () => {
  it('mantém letras, dígitos, _ . - e codifica o resto, sem colidir', () => {
    expect(anchorId('Syntax')).toBe('Syntax');
    expect(anchorId('.7B_.7D')).toBe('.7B_.7D');
    expect(anchorId(':')).toBe('.3A');
    expect(anchorId('::')).toBe('.3A.3A');
    expect(anchorId('-.3E')).not.toBe(anchorId('.3E'));
    expect(anchorId('Pointers to void')).toBe('Pointers_to_void');
    expect(anchorId('  ')).toBe('x');
  });
});
