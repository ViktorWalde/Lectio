/**
 * Migrações do localStorage: como trazer cada chave da versão anterior para o formato atual,
 * em vez de descartar os dados do leitor quando o formato muda.
 *
 * Para mudar um formato: crie a chave nova (`lectio.vN+1.*`) em STORAGE_KEYS e registre aqui
 * a chave antiga e a função que converte o valor. A chave antiga pode ter a própria migração
 * (as versões se encadeiam). O validador da chave nova confere o resultado.
 */
export interface StorageMigration {
  /** Chave da versão anterior. */
  readonly from: string;
  /** Converte o JSON da versão anterior no formato da atual. */
  readonly migrate: (raw: unknown) => unknown;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Progresso v1 → v2: sai `spreadIndex`. A abertura do Livro passou a ser derivada de
 * `lastBlockId`, que já era gravado em v1 nos dois modos de leitura.
 */
export function progressV1toV2(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const out: Record<string, unknown> = {};
  for (const [workId, record] of Object.entries(raw)) {
    if (!isRecord(record)) continue;
    const migrated = { ...record };
    delete migrated['spreadIndex'];
    out[workId] = migrated;
  }
  return out;
}

/** Chave atual → como obtê-la da versão anterior. */
export const STORAGE_MIGRATIONS: Readonly<Record<string, StorageMigration>> = {
  'lectio.v2.progress': { from: 'lectio.v1.progress', migrate: progressV1toV2 },
};
