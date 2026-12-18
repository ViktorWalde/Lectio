import {
  canonicalPath,
  inScope,
  pageLinks,
  readingOrder,
  resolveLink,
  sectionIdFor,
} from './scope';

const root = (html: string): Element =>
  new DOMParser()
    .parseFromString(`<div id="mw-content-text">${html}</div>`, 'text/html')
    .getElementById('mw-content-text')!;

describe('links e caminhos do arquivo offline', () => {
  it('resolve links relativos à página e descarta externos e âncoras da própria página', () => {
    expect(resolveLink('c/language/pointer.html', 'array.html')).toBe('c/language/array.html');
    expect(resolveLink('c/language/pointer.html', '../types/NULL.html#x')).toBe(
      'c/types/NULL.html',
    );
    expect(resolveLink('c/language.html', 'language/./if.html')).toBe('c/language/if.html');
    expect(resolveLink('c/language/pointer.html', '#Syntax')).toBeNull();
    expect(resolveLink('c/language/pointer.html', 'https://en.wikipedia.org/wiki/C')).toBeNull();
    expect(resolveLink('c/language/pointer.html', '//example.com/a.html')).toBeNull();
  });

  it('lista as páginas citadas no conteúdo, sem repetir, sem a barra de navegação nem a própria', () => {
    const html = `
      <div class="t-navbar"><a href="struct.html">nav</a></div>
      <p><a href="array.html">a</a> <a href="pointer.html#x">self</a> <a href="array.html#y">a2</a>
      <a href="../types/NULL.html">n</a> <a href="https://x.org/">ext</a></p>`;
    expect(pageLinks(root(html), 'c/language/pointer.html')).toEqual([
      'c/language/array.html',
      'c/types/NULL.html',
    ]);
  });

  it('usa o nome oficial do wiki para as cópias de redirecionamento', () => {
    const head = '<script>mw.config.set({"wgPageName":"c/language/type","wgTitle":"x"});</script>';
    expect(canonicalPath(head, 'c/language/types.html')).toBe('c/language/type.html');
    expect(canonicalPath('<p>sem script</p>', 'c/a.html')).toBe('c/a.html');
  });

  it('recorta por página exata ou por pasta', () => {
    const include = inScope(['c/language.html', 'c/language/']);
    expect(include('c/language.html')).toBe(true);
    expect(include('c/language/attributes/deprecated.html')).toBe(true);
    expect(include('c/keyword/int.html')).toBe(false);
    expect(include('c/languages.html')).toBe(false);
  });

  it('id da seção pelo caminho, seguro para a URL', () => {
    expect(sectionIdFor('c/language/pointer.html')).toBe('c-language-pointer');
    expect(sectionIdFor('c/language/_Alignas.html')).toBe('c-language-_Alignas');
  });
});

describe('ordem de leitura', () => {
  const links: Record<string, string[]> = {
    index: ['a', 'b', 'c', 'fora'],
    a: ['a1', 'b', 'a2'],
    a1: ['a11'],
    b: ['a1', 'b1'],
    c: [],
  };
  const order = () =>
    readingOrder(
      'index',
      (p) => links[p] ?? [],
      (p) => p !== 'fora',
    );

  it('segue o índice e põe cada página fora dele logo depois da primeira que a cita', () => {
    expect(order()).toEqual(['index', 'a', 'a1', 'a11', 'a2', 'b', 'b1', 'c']);
  });

  it('é determinística', () => {
    expect(order()).toEqual(order());
  });
});
