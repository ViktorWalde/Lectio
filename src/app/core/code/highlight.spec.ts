import { CodeLine, TokenKind, highlightCode } from './highlight';

/** Só os tokens coloridos de uma linha, como "tipo:texto". */
const colored = (line: CodeLine) =>
  line.filter((t) => t.kind !== 'plain').map((t) => `${t.kind}:${t.text}`);

const kindOf = (lines: CodeLine[], text: string): TokenKind | undefined =>
  lines.flat().find((t) => t.text === text)?.kind;

describe('highlightCode', () => {
  it('C++: include, palavras-chave, tipos, funções, números e comentários', () => {
    const lines = highlightCode(
      [
        '#include <expected>',
        'enum class ParseErr { Empty };',
        'auto decode_frame(std::span<const uint8_t> raw) // decodifica',
        '  -> std::expected<Sample, ParseErr> { return 0x1F; }',
      ].join('\n'),
      'cpp',
    );
    expect(colored(lines[0])).toEqual(['meta:#include <expected>']);
    expect(colored(lines[1])).toEqual([
      'keyword:enum',
      'keyword:class',
      'type:ParseErr',
      'type:Empty',
    ]);
    expect(colored(lines[2])).toEqual([
      'keyword:auto',
      'function:decode_frame',
      'type:span',
      'keyword:const',
      'type:uint8_t',
      'comment:// decodifica',
    ]);
    expect(kindOf(lines, 'expected')).toBe('type');
    expect(kindOf(lines, '0x1F')).toBe('number');
  });

  it('o 8 de uint8_t não vira número; # fora do começo da linha não vira diretiva', () => {
    const lines = highlightCode('uint8_t x = a # b;', 'cpp');
    expect(colored(lines[0])).toEqual(['type:uint8_t']);
  });

  it('comentário e texto de várias linhas continuam coloridos em cada linha', () => {
    const lines = highlightCode('/* um\n   dois */ val x: Int\nval s = """a\nb"""', 'kotlin');
    expect(colored(lines[0])).toEqual(['comment:/* um']);
    expect(colored(lines[1])).toEqual(['comment:   dois */', 'keyword:val', 'type:Int']);
    expect(colored(lines[3])).toEqual(['string:b"""']);
  });

  it('textos: escapes, aspas sem fechar e string bruta do C++', () => {
    expect(colored(highlightCode('x = "a\\"b" + \'c', 'java')[0])).toEqual([
      'string:"a\\"b"',
      "string:'c",
    ]);
    const raw = highlightCode('auto s = R"(linha "1"\nlinha 2)";', 'cpp');
    expect(colored(raw[0])).toEqual(['keyword:auto', 'string:R"(linha "1"']);
    expect(colored(raw[1])).toEqual(['string:linha 2)"']);
  });

  it('Kotlin: anotações, palavras-chave e tipos', () => {
    const lines = highlightCode(
      '@Composable\nsuspend fun load(): List<Int> = coroutineScope {',
      'kotlin',
    );
    expect(colored(lines[0])).toEqual(['meta:@Composable']);
    expect(colored(lines[1])).toEqual([
      'keyword:suspend',
      'keyword:fun',
      'function:load',
      'type:List',
      'type:Int',
    ]);
  });

  it('Python e shell: comentário com #', () => {
    expect(colored(highlightCode('def f(): # nota', 'python')[0])).toEqual([
      'keyword:def',
      'function:f',
      'comment:# nota',
    ]);
    expect(colored(highlightCode('export PATH # nota', 'bash')[0])).toEqual([
      'keyword:export',
      'comment:# nota',
    ]);
  });

  it('linguagem desconhecida ou ausente: só texto, uma linha por linha', () => {
    expect(highlightCode('a\n\nb', 'cobol')).toEqual([
      [{ text: 'a', kind: 'plain' }],
      [],
      [{ text: 'b', kind: 'plain' }],
    ]);
    expect(highlightCode('x', undefined)).toEqual([[{ text: 'x', kind: 'plain' }]]);
  });

  it('o texto de todas as linhas, juntado, é o código original', () => {
    const code = '#include <x>\n/* a\nb */ int main() { return "s\\n".size(); }\n';
    const lines = highlightCode(code, 'cpp');
    expect(lines.map((l) => l.map((t) => t.text).join('')).join('\n')).toBe(code);
  });
});
