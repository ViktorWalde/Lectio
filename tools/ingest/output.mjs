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
 * Grava os volumes em `out`, apaga da pasta da edição os arquivos que sobraram de antes e põe
 * as fichas e a trilha no manifesto que a estante lê na partida (core/content/manifest.ts).
 */
export function writeSeries(core, plan, built, out) {
  const dir = join(out, plan.outputDir);
  mkdirSync(dir, { recursive: true });
  const files = built.works.map((work) => ({
    work,
    file: `${plan.outputDir}${work.id.replace(`${plan.series.id}-`, '')}.${work.language}.json`,
  }));
  const kept = new Set(files.map(({ file }) => basename(file)));
  for (const old of readdirSync(dir).filter((f) => f.endsWith('.json') && !kept.has(f))) {
    rmSync(join(dir, old));
  }
  for (const { work, file } of files) writeFileSync(join(out, file), json(work));

  const path = join(out, core.MANIFEST_FILE);
  const current = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined;
  const replaces = (entry) => entry.file.startsWith(plan.outputDir);
  writeFileSync(
    path,
    json(core.updateManifest(current, { works: files, tracks: [built.track], replaces })),
  );
}
