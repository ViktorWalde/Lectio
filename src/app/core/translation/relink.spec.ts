import { Section } from '../models';
import { relink, translatedLinks } from './relink';
import { translateSegments, translationOrder } from './translate-work';

const link = { workId: 'w', sectionId: 's' };

describe('links na tradução', () => {
  it('traduz o texto de cada link sozinho; código com link fica de fora', async () => {
    const links = await translatedLinks(
      [{ text: 'Each ' }, { text: ' identifier ', link }, { text: 'printf', code: true, link }],
      async (t) => (t === 'identifier' ? 'identificador' : t),
    );
    expect(links).toEqual([{ text: 'identificador', link }]);
  });

  it('acha o texto traduzido na frase, sem diferenciar maiúsculas, e põe o link nele', () => {
    const out = relink(
      [{ text: 'Cada Identificador que aparece em ' }, { text: 'main', code: true }],
      [
        { text: 'identificador', link },
        { text: 'sumiu', link },
      ],
    );
    expect(out).toEqual([
      { text: 'Cada ' },
      { text: 'Identificador', link },
      { text: ' que aparece em ' },
      { text: 'main', code: true },
    ]);
  });

  it('a frase traduzida inteira volta com os links', async () => {
    const dictionary: Record<string, string> = {
      'Each identifier is visible.': 'Cada identificador é visível.',
      identifier: 'identificador',
    };
    const out = await translateSegments(
      [{ text: 'Each ' }, { text: 'identifier', link }, { text: ' is visible.' }],
      async (t) => dictionary[t] ?? t,
    );
    expect(out).toEqual([
      { text: 'Cada ' },
      { text: 'identificador', link },
      { text: ' é visível.' },
    ]);
  });

  it('seção com idioma próprio (o guia em português) não entra na tradução', () => {
    const s = (id: string, language?: string): Section => ({
      id,
      order: 1,
      title: id,
      estimatedMin: 1,
      blocks: [],
      ...(language ? { language } : {}),
    });
    const order = translationOrder([s('guia', 'pt-BR'), s('a'), s('b')], 'a');
    expect(order.map((x) => x.id)).toEqual(['a', 'b']);
  });
});
