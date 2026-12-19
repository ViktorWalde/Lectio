/**
 * Arquivos da tradução por bloco (docs/11 §5): a leitura da pasta da tradução e as pendências,
 * o que falta traduzir, no formato do arquivo, para quem traduz.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Dicionário de trechos repetidos, comum às seções. */
export const DICTIONARY_FILE = '_comum.txt';

/** A tradução de cada seção (`<seção>.txt`) e o dicionário. Pasta que não existe: nada traduzido. */
export function readTranslations(core, dir) {
  const sections = new Map();
  let dictionary = new Map();
  if (!existsSync(dir)) return { sections, dictionary };
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith('.txt'))
    .sort()) {
    const text = readFileSync(join(dir, file), 'utf8');
    try {
      if (file === DICTIONARY_FILE) dictionary = core.parseDictionary(text);
      else sections.set(file.replace(/\.txt$/, ''), core.parseTranslationFile(text));
    } catch (err) {
      throw new Error(`${file}: ${err.message}`);
    }
  }
  return { sections, dictionary };
}

/** Grava, por seção, o que falta traduzir; a pasta é refeita a cada execução. */
export function writePending(core, dir, pages, input) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const page of pages) {
    const text = core.pendingText(page, input);
    if (!text) continue;
    const head = `# ${page.section.title} (${page.path}): troque o texto em inglês pela tradução.\n\n`;
    writeFileSync(join(dir, `${page.section.id}.txt`), `${head}${text}\n`);
  }
}

/**
 * As páginas de cada edição: o original em inglês, como veio, e a tradução bloco a bloco, com
 * as notas dos exemplos no idioma dela. Grava as pendências e devolve o relatório da tradução.
 */
export function translateEditions(core, plan, pages, examples, { dir, pending }) {
  const translation = core.emptyReport();
  const input = {
    ...readTranslations(core, dir),
    authored: examples.notes,
    noteTitle: core.NOTE_TITLE['pt-BR'],
  };
  const pagesIn = {
    en: structuredClone(pages),
    'pt-BR': structuredClone(pages).map((p) => core.translatePage(p, input, translation)),
  };
  writePending(core, pending, pagesIn.en, input);
  return { pagesIn, translation };
}

/** A linha do resumo da tradução no fim da ingestão. */
export function translationLine(t) {
  const counts = [
    `${t.translated} blocos traduzidos`,
    `${t.missing.length} faltando`,
    `${t.stale.length} desatualizados`,
    `${t.orphans.length} sem bloco`,
  ];
  return `Tradução: ${counts.join(', ')}`;
}
