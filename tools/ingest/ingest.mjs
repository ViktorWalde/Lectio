#!/usr/bin/env node
/**
 * Ingestão de conteúdo (docs/09): coleta uma fonte numa versão fixa, converte nos blocos do
 * leitor, divide em volumes por assunto com o guia, resolve os links, valida e grava a edição
 * em public/content/ (um arquivo por volume). Uso: npm run ingest -- cppreference-c
 *
 * A conversão fica em src/app/core/ingest (TypeScript puro, com testes). Este script faz só o
 * que precisa de rede, disco e jsdom. Os downloads ficam em node_modules/.cache/lectio-ingest.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

import { report, writeReport, writeSeries } from './output.mjs';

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
  const pages = [];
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
    const spec = { path, order: pages.length + 1, ...pick(plan, 'codeLanguage', 'siteBase') };
    const page = core.normalizePage(doc, spec);
    pages.push({ path, section: page.section });
    gaps.merge(page.gaps);
  }
  return { pages, gaps: gaps.toRecord(), duplicates };
}

/**
 * Página de palavra-chave (fora do recorte) que só aponta para a página que explica o uso:
 * o link vai direto para essa página. null se não é dessas ou não aponta para o recorte.
 */
function aliasFinder(core, base, plan, canonical, include) {
  const found = new Map();
  return (path) => {
    if (!plan.series.aliasDirs?.some((dir) => path.startsWith(dir))) return null;
    if (!existsSync(join(base, path))) return null;
    if (!found.has(path)) {
      const links = core.pageLinks(core.contentRoot(parse(base, path), path), path);
      found.set(path, links.map(canonical).find((p) => p && include(p)) ?? null);
    }
    return found.get(path);
  };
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
  const read = core.readingOrder(canonical(plan.start), linksOf, include);
  const order = core.placeAfter(read, plan.series.follows);
  const { pages, gaps, duplicates } = convertPages(core, base, plan, order);

  const official = (path) => canonical(path) ?? path;
  const index = core.contentRoot(parse(base, plan.start), plan.start);
  const categories = core.indexCategories(index, plan.start);
  const assigned = core.assignVolumes(order, categories, plan.series, official);
  const { codeLanguage } = plan;
  const input = {
    spec: plan.series,
    guides: plan.guides,
    meta: plan.work,
    pages,
    assigned,
    codeLanguage,
  };
  const alias = aliasFinder(core, base, plan, canonical, include);
  const built = core.buildSeries(input, { canonical: official, alias, siteBase: plan.siteBase });

  const problems = [...built.problems, ...built.works.flatMap((w) => core.validateWork(w, source))];
  const summary = report(built.works, {
    gaps,
    links: built.links,
    duplicates,
    missing: [...missing].sort(),
    unreached: unreached(base, plan, order, canonical),
  });
  writeReport(join(CACHE, `${name}.report.json`), summary);
  if (problems.length > 0) throw new Error(`obra inválida:\n- ${problems.join('\n- ')}`);

  writeSeries(core, plan, built, OUT);
  say(
    `${plan.series.title}: ${built.works.length} volumes, ${summary.sections} seções, ${summary.blocks} blocos`,
  );
  say(`Links: ${built.links.internal} no acervo, ${built.links.external} no site da fonte`);
  say(`Relatório: ${join(CACHE, `${name}.report.json`)}`);
}

main(process.argv[2]).catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
