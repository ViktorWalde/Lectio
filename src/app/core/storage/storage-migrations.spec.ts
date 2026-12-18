import { STORAGE_KEYS } from './local-store';
import { STORAGE_MIGRATIONS, progressV1toV2 } from './storage-migrations';

describe('progressV1toV2', () => {
  it('remove spreadIndex e mantém o resto do registro', () => {
    const v1 = { a: { workId: 'a', lastBlockId: 'a-b3', percent: 40, spreadIndex: 2 } };
    expect(progressV1toV2(v1)).toEqual({ a: { workId: 'a', lastBlockId: 'a-b3', percent: 40 } });
  });

  it('descarta entradas que não são registros e deixa valores inválidos para o validador', () => {
    expect(progressV1toV2({ a: 3, b: null })).toEqual({});
    expect(progressV1toV2('lixo')).toBe('lixo');
  });
});

describe('STORAGE_MIGRATIONS', () => {
  it('só migra para chaves que existem, a partir de versões anteriores', () => {
    const current = new Set<string>(Object.values(STORAGE_KEYS));
    for (const [to, { from }] of Object.entries(STORAGE_MIGRATIONS)) {
      expect(current.has(to)).toBe(true);
      expect(current.has(from)).toBe(false);
    }
  });
});
