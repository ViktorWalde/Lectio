#!/usr/bin/env node
/**
 * Ingestão de conteúdo (docs/09): coleta uma fonte numa versão fixa, converte nos blocos do
 * leitor, valida e grava a edição em public/content/. Uso: npm run ingest -- cppreference-c
 *
 * A conversão fica em src/app/core/ingest (TypeScript puro, com testes). Este script faz só o
 * que precisa de rede, disco e jsdom. Os downloads ficam em node_modules/.cache/lectio-ingest.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

const ROOT = process.cwd();
const CACHE = join(ROOT, 'node_modules/.cache/lectio-ingest');
const OUT = join(ROOT, 'public/content');
const say = (line) => process.stdout.write(`${line}\n`);
const sha256 = (data) => createHash('sha256').update(data).digest('hex');

/** Compila o núcleo da ingestão (TypeScript) num módulo para o Node. */
async function loadCore() {
  const outfile = join(CACHE, 'core.mjs');
  await build({
    entryPoints: [join(ROOT, 'src/app/core/ingest/index.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    outfile,
    logLevel: 'warning',
  });
  return import(`${pathToFileURL(outfile).href}?v=${Date.now()}`);
}

/** Baixa o arquivo fixado (se ainda não está no cache) e recusa qualquer hash diferente. */
async function fetchArchive(pin) {
  mkdirSync(CACHE, { recursive: true });
  const file = join(CACHE, basename(new URL(pin.url).pathname));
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
function extract(file, pin) {
  const dir = join(CACHE, basename(file).replace(/\.tar\.xz$/, ''));
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  execFileSync('tar', ['-xJf', file, '-C', dir, ...pin.extract.map((p) => pin.root + p)]);
  return join(dir, pin.root);
}

/** Lê a página sem rodar scripts nem buscar recursos (o padrão do jsdom). */
const parse = (base, path) => new JSDOM(readFileSync(join(base, path), 'utf8')).window.document;

/**
 * Páginas do arquivo pelo nome oficial no wiki: as cópias de redirecionamento (types.html,
 * compatible_type.html) viram a página de destino (type.html). Link quebrado vira null.
 */
function pageCatalog(core, base) {
  const names = new Map();
  const missing = new Set();
  const canonical = (path) => {
    if (names.has(path)) return names.get(path);
    let name = null;
    if (existsSync(join(base, path))) {
      const found = core.canonicalPath(readFileSync(join(base, path), 'utf8'), path);
      name = existsSync(join(base, found)) ? found : path;
    } else missing.add(path);
    names.set(path, name);
    return name;
  };
  return { canonical, missing };
}

function convertPages(core, base, plan, order) {
  const gaps = new core.Gaps();
  const sections = [];
  const duplicates = [];
  const seen = new Map();
  for (const path of order) {
    const doc = parse(base, path);
    const hash = sha256(core.contentRoot(doc, path).innerHTML);
    if (seen.has(hash)) {
      duplicates.push(`${path} = ${seen.get(hash)}`);
      continue;
    }
    seen.set(hash, path);
    const spec = { path, order: sections.length + 1, ...pick(plan, 'codeLanguage', 'siteBase') };
    const page = core.normalizePage(doc, spec);
    sections.push(page.section);
    gaps.merge(page.gaps);
  }
  return { sections, gaps: gaps.toRecord(), duplicates };
}

const pick = (obj, ...keys) => Object.fromEntries(keys.map((k) => [k, obj[k]]));

/** Páginas das pastas do recorte que nenhuma página da obra cita (cópias não contam). */
function unreached(base, plan, order, canonical) {
  const taken = new Set(order);
  return plan.scope
    .filter((s) => s.endsWith('/'))
    .flatMap((dir) => readdirSync(join(base, dir), { recursive: true }).map((f) => dir + f))
    .filter((p) => p.endsWith('.html') && !taken.has(canonical(p)))
    .sort();
}

function report(work, result, extra) {
  const blocks = work.sections.flatMap((s) => s.blocks);
  const byType = {};
  for (const b of blocks) byType[b.type] = (byType[b.type] ?? 0) + 1;
  return { sections: work.sections.length, blocks: blocks.length, byType, ...result, ...extra };
}

/** Põe a ficha da obra no manifesto que a estante lê na partida (core/content/manifest.ts). */
function writeManifest(core, work, file) {
  const path = join(OUT, core.MANIFEST_FILE);
  const current = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined;
  const manifest = core.upsertManifest(current, work, file);
  writeFileSync(path, `${JSON.stringify(manifest, null, 1)}\n`);
}

async function main(name) {
  const core = await loadCore();
  const plan = { 'cppreference-c': core.CPPREFERENCE_C }[name];
  if (!plan)
    throw new Error(`fonte desconhecida: ${name ?? '(nenhuma)'}. Disponível: cppreference-c`);
  const source = core.SOURCE_CATALOG.find((s) => s.id === plan.sourceId);
  const base = extract(await fetchArchive(plan.archive), plan.archive);

  const include = core.inScope(plan.scope);
  const { canonical, missing } = pageCatalog(core, base);
  const linksOf = (path) =>
    core
      .pageLinks(core.contentRoot(parse(base, path), path), path)
      .filter(include)
      .map(canonical)
      .filter((p) => p && include(p));
  const order = core.readingOrder(canonical(plan.start), linksOf, include);
  const { sections, gaps, duplicates } = convertPages(core, base, plan, order);
  const work = { ...plan.work, sections };

  const problems = core.validateWork(work, source);
  const summary = report(
    work,
    { gaps, duplicates },
    { missing: [...missing].sort(), unreached: unreached(base, plan, order, canonical) },
  );
  writeFileSync(join(CACHE, `${name}.report.json`), `${JSON.stringify(summary, null, 2)}\n`);
  if (problems.length > 0) throw new Error(`obra inválida:\n- ${problems.join('\n- ')}`);

  const out = join(OUT, plan.output);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(work, null, 1)}\n`);
  writeManifest(core, work, plan.output);
  say(`${work.title}: ${summary.sections} seções, ${summary.blocks} blocos → ${out}`);
  say(`Relatório: ${join(CACHE, `${name}.report.json`)}`);
}

main(process.argv[2]).catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
