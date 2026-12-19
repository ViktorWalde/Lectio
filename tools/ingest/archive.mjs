/**
 * O arquivo da fonte numa versão fixa: download com conferência do hash e extração só das
 * pastas do plano. Fica no cache da ingestão (node_modules/.cache/lectio-ingest).
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

export const sha256 = (data) => createHash('sha256').update(data).digest('hex');

/** Baixa o arquivo fixado (se ainda não está no cache) e recusa qualquer hash diferente. */
export async function fetchArchive(pin, cache, say) {
  mkdirSync(cache, { recursive: true });
  const file = join(cache, basename(new URL(pin.url).pathname));
  if (!existsSync(file) || sha256(readFileSync(file)) !== pin.sha256) {
    say(`Baixando ${pin.url}`);
    const res = await fetch(pin.url);
    if (!res.ok) throw new Error(`download recusado: HTTP ${res.status}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  const got = sha256(readFileSync(file));
  if (got !== pin.sha256) {
    rmSync(file);
    throw new Error(`o arquivo baixado não é o fixado (sha256 ${got})`);
  }
  return file;
}

/** Extrai só as pastas do plano, numa pasta limpa a cada execução. */
export function extract(file, pin, cache) {
  const dir = join(cache, basename(file).replace(/\.tar\.xz$/, ''));
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  execFileSync('tar', ['-xJf', file, '-C', dir, ...pin.extract.map((p) => pin.root + p)]);
  return join(dir, pin.root);
}
