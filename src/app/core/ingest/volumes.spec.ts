import { assignVolumes, indexCategories, placeAfter } from './volumes';

const fragment = (html: string): Element =>
  new DOMParser().parseFromString(`<div id="x">${html}</div>`, 'text/html').getElementById('x')!;

describe('volumes por assunto', () => {
  it('lê os assuntos do índice: com página própria (pelo caminho) ou só com nome', () => {
    const index = fragment(`
      <p><b><a href="language/basic_concepts.html">Basic concepts</a></b></p>
      <div class="mainpagediv"><p><a href="comment.html">Comments</a><br>
        <a href="language/scope.html">Scope</a> - <a href="language/scope.html">de novo</a></p></div>
      <p><b>Miscellaneous</b></p>
      <div class="mainpagediv"><p><a href="language/history.html">History</a>
        <a class="new" href="https://x/y?redlink=1">Vermelho</a></p></div>`);
    expect(indexCategories(index, 'c/language.html')).toEqual(
      new Map([
        ['c/language/basic_concepts.html', ['c/comment.html', 'c/language/scope.html']],
        ['Miscellaneous', ['c/language/history.html']],
      ]),
    );
  });

  it('página do índice vai para o volume do assunto; a de fora segue a anterior', () => {
    const categories = new Map([
      ['a.html', ['a1.html']],
      ['b.html', ['b1.html']],
    ]);
    const rules = {
      volumes: [
        { key: 'um', categories: ['a.html'] },
        { key: 'dois', categories: ['b.html'] },
      ],
    };
    const order = [
      'indice.html',
      'a.html',
      'citada.html',
      'a1.html',
      'b.html',
      'b1.html',
      'outra.html',
    ];
    const assigned = assignVolumes(order, categories, rules, (p) => p);
    expect(Object.fromEntries(assigned)).toEqual({
      'a.html': 'um',
      'citada.html': 'um',
      'a1.html': 'um',
      'b.html': 'dois',
      'b1.html': 'dois',
      'outra.html': 'dois',
    });
  });

  it('põe uma página depois de outra na ordem de leitura, e recusa o impossível', () => {
    expect(placeAfter(['a', 'x', 'b', 'c'], { x: 'b' })).toEqual(['a', 'b', 'x', 'c']);
    expect(placeAfter(['a', 'b'])).toEqual(['a', 'b']);
    expect(() => placeAfter(['a', 'b'], { a: 'sumiu' })).toThrow('ordem impossível');
  });
});
