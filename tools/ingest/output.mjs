/**
 * Saída da ingestão: o relatório de conferência e os arquivos que o site lê (um por volume e
 * o manifesto). Separado de ingest.mjs, que coleta e converte.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const json = (data, indent = 1) => `${JSON.stringify(data, null, indent)}\n`;

/** Contagens por tipo de bloco e as seções de cada volume, mais o que a ingestão anotou. */
export function report(works, extra) {
  const blocks = works.flatMap((w) => w.sections.flatMap((s) => s.blocks));
  const byType = {};
  for (const b of blocks) byType[b.type] = (byType[b.type] ?? 0) + 1;
  const volumes = Object.fromEntries(works.map((w) => [w.id, w.sections.map((s) => s.id)]));
  const sections = works.reduce((n, w) => n + w.sections.length, 0);
  return { sections, blocks: blocks.length, byType, ...extra, volumes };
}

export function writeReport(file, summary) {
  writeFileSync(file, json(summary, 2));
}

/**
 * Grava as edições de cada volume em `out` (a padrão, a tradução, primeiro), apaga da pasta os
 * arquivos que sobraram de antes e põe as fichas da edição padrão e a trilha no manifesto que a
 * estante lê na partida (core/content/manifest.ts). Cada obra lista as próprias edições.
 */
export function writeSeries(core, plan, built, out) {
  const dir = join(out, plan.outputDir);
  mkdirSync(dir, { recursive: true });
  const [standard] = core.GUIDE_LANGUAGES;
  const fileOf = (work) =>
    `${plan.outputDir}${work.id.replace(`${plan.series.id}-`, '')}.${work.language}.json`;
  const editionsOf = (id) =>
    core.GUIDE_LANGUAGES.map((language) => {
      const work = built[language].works.find((w) => w.id === id);
      const kind = language === plan.work.en.language ? 'original' : 'translation';
      return { language, kind, file: fileOf(work) };
    });
  const files = core.GUIDE_LANGUAGES.flatMap((language) =>
    built[language].works.map((work) => ({
      work: { ...work, editions: editionsOf(work.id) },
      file: fileOf(work),
    })),
  );
  const kept = new Set(files.map(({ file }) => basename(file)));
  for (const old of readdirSync(dir).filter((f) => f.endsWith('.json') && !kept.has(f))) {
    rmSync(join(dir, old));
  }
  for (const { work, file } of files) writeFileSync(join(out, file), json(work));

  const path = join(out, core.MANIFEST_FILE);
  const current = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined;
  const replaces = (entry) => entry.file.startsWith(plan.outputDir);
  const shelf = files.filter(({ work }) => work.language === standard);
  const tracks = [built[standard].track];
  writeFileSync(path, json(core.updateManifest(current, { works: shelf, tracks, replaces })));
}
