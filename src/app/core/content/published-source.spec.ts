import { GlossaryEntry, LearningTrack } from '../models';
import { buildWork } from '../../testing/content-fixtures';
import { combineSources } from './combined-source';
import { WorkNotFoundError } from './content-source';
import { parseManifest, updateManifest } from './manifest';
import { FetchJson, publishedSource } from './published-source';
import { staticContentSource } from './static-source';

const work = buildWork({ id: 'cppreference-c', sections: 2, blocksPerSection: 2 });
const track: LearningTrack = {
  id: 'trilha-c',
  title: 'Linguagem C',
  subtitle: '',
  level: '',
  accent: 'sage',
  steps: [],
};
const manifest = updateManifest(undefined, {
  works: [{ work, file: 'cppreference-c/en.json' }],
  tracks: [track],
});
const entry: GlossaryEntry = { term: 'termo', category: 'Teste', definition: 'definição' };

/** Servidor de mentira: cada caminho devolve o JSON dado e conta os pedidos. */
function server(files: Record<string, unknown>) {
  const calls: string[] = [];
  const fetchJson: FetchJson = async (path) => {
    calls.push(path);
    if (!(path in files)) throw new Error(`404 ${path}`);
    return files[path];
  };
  return { calls, fetchJson };
}

describe('updateManifest', () => {
  it('guarda a ficha sem o texto, com o arquivo, e troca a anterior de mesmo id', () => {
    const [entry] = manifest.works;
    expect(entry).not.toHaveProperty('sections');
    expect(entry.file).toBe('cppreference-c/en.json');
    expect(entry.estimatedMin).toBe(work.sections.reduce((acc, s) => acc + s.estimatedMin, 0));

    const other = buildWork({ id: 'a-obra' });
    const withOther = updateManifest(manifest, { works: [{ work: other, file: 'a.json' }] });
    const again = updateManifest(withOther, { works: [{ work, file: 'novo.json' }] });
    expect(again.works.map((w) => [w.id, w.file])).toEqual([
      ['a-obra', 'a.json'],
      ['cppreference-c', 'novo.json'],
    ]);
    expect(again.tracks).toEqual([track]);
  });

  it('põe os volumes de uma série em ordem e tira os que a série refeita não tem mais', () => {
    const series = (volume: number) => ({ id: 'c', title: 'C', volume, volumes: 2 });
    const second = { ...buildWork({ id: 'c-b' }), series: series(2) };
    const first = { ...buildWork({ id: 'c-z' }), series: series(1) };
    const before = updateManifest(manifest, {
      works: [{ work: buildWork({ id: 'velha' }), file: 'c/velha.json' }],
    });
    const after = updateManifest(before, {
      works: [
        { work: second, file: 'c/b.json' },
        { work: first, file: 'c/z.json' },
      ],
      replaces: (e) => e.file.startsWith('c/'),
    });
    expect(after.works.map((w) => w.id)).toEqual(['c-z', 'c-b', 'cppreference-c']);
  });

  it('recusa um manifesto sem a lista de obras ou com ficha sem arquivo', () => {
    expect(() => parseManifest(null)).toThrow();
    expect(() => parseManifest({ works: [{ id: 'x' }] })).toThrow();
    expect(() => parseManifest({ works: [], tracks: [{ id: 't' }] })).toThrow();
    expect(parseManifest(manifest)).toEqual(manifest);
  });
});

describe('publishedSource', () => {
  const files = { 'content/manifest.json': manifest, 'content/cppreference-c/en.json': work };

  it('lê o manifesto na partida e baixa a obra só ao abrir, uma vez', async () => {
    const { calls, fetchJson } = server(files);
    const source = publishedSource(fetchJson);
    const catalog = await source.loadCatalog();
    expect(catalog.works.map((w) => w.id)).toEqual(['cppreference-c']);
    expect(catalog.works[0]).not.toHaveProperty('file');
    expect(calls).toEqual(['content/manifest.json']);

    expect(await source.loadWork('cppreference-c')).toEqual(work);
    await source.loadWork('cppreference-c');
    expect(calls).toEqual(['content/manifest.json', 'content/cppreference-c/en.json']);
  });

  it('rejeita obra fora do manifesto e arquivo de outra obra', async () => {
    const wrong = { ...files, 'content/cppreference-c/en.json': buildWork({ id: 'outra' }) };
    const source = publishedSource(server(wrong).fetchJson);
    await expect(source.loadWork('ghost')).rejects.toBeInstanceOf(WorkNotFoundError);
    await expect(source.loadWork('cppreference-c')).rejects.toThrow('inválido');
  });

  it('obra com edições: baixa o arquivo do idioma pedido; sem pedido ou sem a edição, o padrão', async () => {
    const editions = [
      { language: 'pt-BR', kind: 'translation' as const, file: 'c/um.pt-BR.json' },
      { language: 'en', kind: 'original' as const, file: 'c/um.en.json' },
    ];
    const pt = { ...buildWork({ id: 'um' }), editions };
    const en = { ...pt, language: 'en' };
    const withEditions = updateManifest(undefined, {
      works: [{ work: pt, file: 'c/um.pt-BR.json' }],
    });
    expect(withEditions.works[0].editions).toEqual(editions);
    const { calls, fetchJson } = server({
      'content/manifest.json': withEditions,
      'content/c/um.pt-BR.json': pt,
      'content/c/um.en.json': en,
    });
    const source = publishedSource(fetchJson);
    expect(await source.loadWork('um')).toEqual(pt);
    expect(await source.loadWork('um', 'en')).toEqual(en);
    expect(await source.loadWork('um', 'pt-BR')).toEqual(pt);
    expect(await source.loadWork('um', 'fr')).toEqual(pt);
    expect(calls).toEqual([
      'content/manifest.json',
      'content/c/um.pt-BR.json',
      'content/c/um.en.json',
    ]);
  });

  it('tenta de novo depois de uma falha de rede', async () => {
    let online = false;
    const { fetchJson } = server(files);
    const source = publishedSource((path) =>
      online ? fetchJson(path) : Promise.reject(new Error('offline')),
    );
    await expect(source.loadCatalog()).rejects.toThrow('offline');
    online = true;
    expect((await source.loadCatalog()).works).toHaveLength(1);
  });
});

describe('combineSources', () => {
  const demo = buildWork({ id: 'demo' });
  const combined = combineSources([
    publishedSource(server({ 'content/manifest.json': manifest }).fetchJson),
    staticContentSource(() => ({ works: [demo], glossary: { termo: entry }, tracks: [] })),
  ]);

  it('junta as fichas na ordem das fontes, e os verbetes de todas', async () => {
    const catalog = await combined.loadCatalog();
    expect(catalog.works.map((w) => w.id)).toEqual(['cppreference-c', 'demo']);
    expect(Object.keys(catalog.glossary)).toEqual(['termo']);
  });

  it('abre cada obra na fonte que a tem e rejeita a que nenhuma tem', async () => {
    expect(await combined.loadWork('demo')).toBe(demo);
    await expect(combined.loadWork('ghost')).rejects.toBeInstanceOf(WorkNotFoundError);
  });

  it('não esconde uma falha que não é "obra não encontrada"', async () => {
    const broken = combineSources([publishedSource(server({}).fetchJson)]);
    await expect(broken.loadWork('demo')).rejects.toThrow('404');
  });
});
