import { ContentBlock, Section } from '../models';
import { buildWork } from '../../testing/content-fixtures';
import {
  TranslateText,
  keepSegments,
  looksLikeCode,
  translateBlock,
  translateSection,
  translateSegments,
  translationOrder,
  translationPair,
  withTranslatedSections,
} from './translate-work';

/** Tradutor falso: marca o texto traduzido e conta as chamadas. */
function fakeTranslator(transform = (t: string) => `EN[${t}]`) {
  const calls: string[] = [];
  const translate: TranslateText = async (text) => {
    calls.push(text);
    return transform(text);
  };
  return { translate, calls };
}

const paragraph: ContentBlock = {
  id: 'p1',
  type: 'paragraph',
  segments: [
    { text: 'Quando combinamos ' },
    { text: 'RAII', glossaryTerm: 'RAII' },
    { text: ' com ' },
    { text: 'std::expected', code: true },
    { text: ', o erro fica visível.' },
  ],
};

describe('par de idiomas e ordem', () => {
  it('português ⇄ inglês pelo idioma principal; outros idiomas não traduzem', () => {
    expect(translationPair('pt-BR')).toEqual({ source: 'pt', target: 'en' });
    expect(translationPair('en')).toEqual({ source: 'en', target: 'pt' });
    expect(translationPair('es')).toBeNull();
  });

  it('a seção aberta primeiro, depois as seguintes, por fim as anteriores', () => {
    const sections = ['a', 'b', 'c', 'd'].map((id) => ({ id }) as Section);
    expect(translationOrder(sections, 'c').map((s) => s.id)).toEqual(['c', 'd', 'a', 'b']);
    expect(translationOrder(sections, null).map((s) => s.id)).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('parágrafo: a frase inteira, com os trechos mantidos no lugar', () => {
  it('traduz numa chamada só e recoloca o termo do glossário e o código', async () => {
    const { translate, calls } = fakeTranslator((t) =>
      t.replace('Quando combinamos', 'When we combine').replace(' com ', ' with '),
    );
    const out = await translateSegments(paragraph.segments ?? [], translate);
    expect(calls).toHaveLength(1);
    expect(out).toEqual([
      { text: 'When we combine ' },
      { text: 'RAII', glossaryTerm: 'RAII' },
      { text: ' with ' },
      { text: 'std::expected', code: true },
      { text: ', o erro fica visível.' },
    ]);
  });

  it('se o tradutor mexe num trecho mantido, traduz pedaço a pedaço e guarda os espaços', async () => {
    const { translate } = fakeTranslator((t) => `EN[${t.replace('RAII', 'raii')}]`);
    const out = await translateSegments(paragraph.segments ?? [], translate);
    expect(out.map((s) => s.text)).toEqual([
      'EN[Quando combinamos] ',
      'RAII',
      ' EN[com] ',
      'std::expected',
      'EN[, o erro fica visível.]',
    ]);
    expect(out[1].glossaryTerm).toBe('RAII');
  });

  it('parágrafo só de código ou de termos não chama o tradutor', async () => {
    const { translate, calls } = fakeTranslator();
    await translateSegments([{ text: 'vector', code: true }, { text: ' ' }], translate);
    expect(calls).toEqual([]);
  });

  it('keepSegments recusa quando um trecho mantido sumiu', () => {
    expect(keepSegments('sem o termo', paragraph.segments ?? [])).toBeNull();
  });
});

describe('outros blocos', () => {
  it('código não passa pelo tradutor', async () => {
    const { translate, calls } = fakeTranslator();
    const code: ContentBlock = { id: 'c', type: 'code', language: 'cpp', codeContent: 'int x;' };
    expect(await translateBlock(code, translate)).toBe(code);
    expect(calls).toEqual([]);
  });

  it('nota: título e texto; tabela: cabeçalhos e células, menos as com cara de código', async () => {
    const { translate } = fakeTranslator();
    const callout = await translateBlock(
      { id: 'n', type: 'callout', calloutTitle: 'Dica', segments: [{ text: 'Use spans.' }] },
      translate,
    );
    expect(callout.calloutTitle).toBe('EN[Dica]');
    expect(callout.segments?.[0].text).toBe('EN[Use spans.]');
    const table = await translateBlock(
      {
        id: 't',
        type: 'table',
        tableHeaders: ['Tipo', 'Custo'],
        tableRows: [['std::span<T>', 'Nenhuma alocação']],
      },
      translate,
    );
    expect(table.tableHeaders).toEqual(['EN[Tipo]', 'EN[Custo]']);
    expect(table.tableRows).toEqual([['std::span<T>', 'EN[Nenhuma alocação]']]);
  });

  it('subtítulo e lista: o texto de cada um, com o código no meio mantido', async () => {
    const { translate } = fakeTranslator();
    const heading = await translateBlock(
      { id: 'h', type: 'heading', headingLevel: 3, segments: [{ text: 'Sintaxe' }] },
      translate,
    );
    expect(heading.segments).toEqual([{ text: 'EN[Sintaxe]' }]);
    const list = await translateBlock(
      {
        id: 'l',
        type: 'list',
        listItems: [[{ text: 'name', code: true }, { text: ' – o nome' }], [{ text: 'outro' }]],
      },
      translate,
    );
    // Cada item como um parágrafo: a frase inteira de uma vez, com o código recolocado.
    expect(list.listItems?.[0]).toContainEqual({ text: 'name', code: true });
    expect(list.listItems?.[0].map((seg) => seg.text).join('')).toBe('EN[name – o nome]');
    expect(list.listItems?.[1]).toEqual([{ text: 'EN[outro]' }]);
  });

  it('cara de código: símbolos, snake_case, camelCase, sem palavras', () => {
    for (const code of ['std::span', 'f(x)', 'unique_ptr', 'Vec<T>', 'getValue', 'O(1)', '0x1F']) {
      expect(looksLikeCode(code), code).toBe(true);
    }
    for (const text of ['Kotlin', 'Sem alocação', 'Tempo de compilação']) {
      expect(looksLikeCode(text), text).toBe(false);
    }
  });
});

describe('seção e obra', () => {
  it('bloco que falha fica no original e é contado; cancelar devolve null', async () => {
    const section: Section = {
      id: 's',
      order: 1,
      title: 'Título',
      estimatedMin: 1,
      blocks: [paragraph, { id: 'p2', type: 'paragraph', segments: [{ text: 'falha' }] }],
    };
    const translate: TranslateText = async (t) => {
      if (t === 'falha') throw new Error('QuotaExceededError');
      return `EN[${t}]`;
    };
    const done = await translateSection(section, translate, () => false);
    expect(done?.section.title).toBe('EN[Título]');
    expect(done?.section.blocks[1]).toBe(section.blocks[1]);
    expect(done?.failed).toBe(1);
    expect(await translateSection(section, translate, () => true)).toBeNull();
  });

  it('a obra exibida troca só as seções traduzidas', () => {
    const work = buildWork({ sections: 2 });
    const [first, second] = work.sections;
    const translated = new Map([[second.id, { ...second, title: 'Translated' }]]);
    const shown = withTranslatedSections(work, translated);
    expect(shown.sections[0]).toBe(first);
    expect(shown.sections[1].title).toBe('Translated');
    expect(withTranslatedSections(work, new Map())).toBe(work);
  });
});
