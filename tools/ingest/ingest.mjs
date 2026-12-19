#!/usr/bin/env node
/**
 * Ingestão de conteúdo (docs/09): coleta uma fonte numa versão fixa, converte nos blocos do
 * leitor, divide em volumes por assunto com o guia, resolve os links, valida e grava a edição
 * em public/content/ (um arquivo por volume). Uso: npm run ingest -- cppreference-c
 *
 * A conversão fica em src/app/core/ingest (TypeScript puro, com testes). Este script faz só o
 * que precisa de rede, disco e jsdom. Os downloads ficam em node_modules/.cache/lectio-ingest.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

import { extract, fetchArchive, sha256 } from './archive.mjs';
import { report, writeReport, writeSeries } from './output.mjs';
import { translateEditions, translationLine } from './translations.mjs';

const ROOT = process.cwd();
const CACHE = join(ROOT, 'node_modules/.cache/lectio-ingest');
const OUT = join(ROOT, 'public/content');
const say = (line) => process.stdout.write(`${line}\n`);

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
  const base = extract(await fetchArchive(plan.archive, CACHE, say), plan.archive, CACHE);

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
  const examples = core.applyExampleRules(pages, plan.examples);

  // A tradução (camada 1, docs/11 §5) sai das páginas em inglês, antes de montar os volumes.
  const kept = pages.filter((p) => !plan.series.drop?.includes(p.path));
  const { pagesIn, translation } = translateEditions(core, plan, kept, examples, {
    dir: join(ROOT, plan.translations),
    pending: join(CACHE, 'pendentes'),
  });

  const alias = aliasFinder(core, base, plan, canonical, include);
  const site = { canonical: official, alias, siteBase: plan.siteBase };
  const built = Object.fromEntries(
    core.GUIDE_LANGUAGES.map((language) => [
      language,
      core.buildSeries(
        {
          spec: plan.series,
          language,
          guides: plan.guides.map((g) => g[language]),
          meta: plan.work[language],
          pages: pagesIn[language],
          assigned,
          codeLanguage: plan.codeLanguage,
        },
        site,
      ),
    ]),
  );
  const works = Object.values(built).flatMap((b) => b.works);

  const problems = [
    ...examples.problems,
    ...plan.guides.flatMap(core.bilingualProblems),
    ...Object.values(built).flatMap((b) => b.problems),
    ...works.flatMap((w) => core.validateWork(w, source)),
    ...translation.problems.map((p) => `tradução: ${p}`),
  ];
  const summary = report(built.en.works, {
    gaps,
    links: built.en.links,
    duplicates,
    missing: [...missing].sort(),
    unreached: unreached(base, plan, order, canonical),
    translation,
  });
  writeReport(join(CACHE, `${name}.report.json`), summary);
  if (problems.length > 0) throw new Error(`obra inválida:\n- ${problems.join('\n- ')}`);

  writeSeries(core, plan, built, OUT);
  say(
    `${plan.series.title['pt-BR']}: ${built.en.works.length} volumes, ${summary.sections} seções, ${summary.blocks} blocos`,
  );
  say(`Links: ${built.en.links.internal} no acervo, ${built.en.links.external} no site da fonte`);
  say(translationLine(translation));
  if (translation.missing.length > 0) say(`Pendentes: ${join(CACHE, 'pendentes')}`);
  say(`Relatório: ${join(CACHE, `${name}.report.json`)}`);
}

main(process.argv[2]).catch((err) => {
  process.stderr.write(`${err.message}\n`);
  process.exitCode = 1;
});
