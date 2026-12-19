import { SOURCE_CATALOG } from '../content/source-catalog';
import { SourceRecord } from '../content/sources';
import { Work } from '../models';
import { CPPREFERENCE_C } from './cppreference-c';
import { validateWork } from './validate';

const cppreference = SOURCE_CATALOG.find((s) => s.id === 'cppreference')!;

function work(overrides: Partial<Work> = {}): Work {
  return {
    ...CPPREFERENCE_C.work['pt-BR'],
    sections: [
      {
        id: 'c-language-pointer',
        order: 1,
        title: 'Pointer declaration',
        estimatedMin: 1,
        blocks: [
          { id: 'c-language-pointer.intro.0', type: 'paragraph', segments: [{ text: 'Texto.' }] },
          {
            id: 'c-language-pointer..3A.0',
            type: 'heading',
            headingLevel: 3,
            segments: [{ text: ':' }],
          },
        ],
      },
    ],
    ...overrides,
  };
}

describe('validação da obra gerada', () => {
  it('a obra do piloto, com crédito e licença da fonte, passa nas duas edições', () => {
    expect(validateWork(work(), cppreference)).toEqual([]);
    const original = { ...work(), ...CPPREFERENCE_C.work.en };
    expect(validateWork(original, cppreference)).toEqual([]);
  });

  it('o plano do piloto aponta para uma fonte do catálogo, com a licença dela', () => {
    expect(cppreference.id).toBe(CPPREFERENCE_C.sourceId);
    expect(CPPREFERENCE_C.work['pt-BR'].licenseCode).toBe(cppreference.license);
    expect(CPPREFERENCE_C.work.en.licenseCode).toBe(cppreference.license);
    expect(CPPREFERENCE_C.archive.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('recusa fonte que só pode ser citada e licença diferente da fonte', () => {
    const referenceOnly: SourceRecord = { ...cppreference, licenseConfirmed: false };
    expect(validateWork(work(), referenceOnly)).toContain(
      'a fonte cppreference não deixa republicar o texto: só referência',
    );
    expect(validateWork(work({ licenseCode: 'CC-BY-4.0' }), cppreference)).toContain(
      'licença CC-BY-4.0 diferente da fonte (CC-BY-SA-3.0)',
    );
  });

  it('recusa obra sem link da fonte ou com crédito sem o link da licença', () => {
    const problems = validateWork(
      work({ sourceUrl: null, attribution: 'cppreference' }),
      cppreference,
    );
    expect(problems).toEqual(['obra sem link da fonte', 'o crédito não traz o link da licença']);
  });

  it('recusa ids repetidos, ids inseguros para a URL e blocos vazios', () => {
    const base = work();
    const section = base.sections[0];
    const broken = work({
      sections: [
        section,
        {
          ...section,
          id: 'c/language/x',
          blocks: [
            { id: 'c-language-pointer.intro.0', type: 'paragraph', segments: [{ text: 'dup' }] },
            { id: 'bloco com espaço', type: 'paragraph', segments: [{ text: ' ' }] },
          ],
        },
      ],
    });
    expect(validateWork(broken, cppreference)).toEqual([
      'id repetido: c-language-pointer.intro.0',
      'id de seção inválido: c/language/x',
      'id de bloco inválido: bloco com espaço',
      'bloco vazio: bloco com espaço',
    ]);
  });

  it('recusa obra sem seções e seção sem blocos', () => {
    expect(validateWork(work({ sections: [] }), cppreference)).toEqual(['obra sem seções']);
    const empty = work();
    empty.sections[0].blocks = [];
    expect(validateWork(empty, cppreference)).toEqual(['seção sem blocos: c-language-pointer']);
  });
});
