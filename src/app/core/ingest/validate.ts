import { licenseTerms } from '../content/licenses';
import { SourceRecord, sourceUse } from '../content/sources';
import { Section, Work } from '../models';
import { extractBlockText } from '../reader/block-text';

/** Id de bloco: vira id de DOM, fragmento de URL e chave de grifo; o banco guarda até 120. */
const BLOCK_ID = /^[A-Za-z0-9_.-]{1,120}$/;
/** Id de seção: vai num segmento da URL (`/ler/:obra/:secao`). */
const SECTION_ID = /^[A-Za-z0-9_-]{1,120}$/;

/**
 * Problemas que impedem publicar uma obra gerada pelo pipeline (docs/11, § 8). Lista vazia:
 * pode publicar.
 */
export function validateWork(work: Work, source: SourceRecord): string[] {
  return [...creditProblems(work, source), ...structureProblems(work)];
}

function creditProblems(work: Work, source: SourceRecord): string[] {
  const problems: string[] = [];
  if (sourceUse(source) !== 'translate') {
    problems.push(`a fonte ${source.id} não deixa republicar o texto: só referência`);
  }
  if (work.licenseCode !== source.license) {
    problems.push(`licença ${work.licenseCode} diferente da fonte (${source.license})`);
  }
  if (!work.sourceUrl) problems.push('obra sem link da fonte');
  const licenseUrl = licenseTerms(source.license)?.url;
  if (!licenseUrl || !work.attribution.includes(licenseUrl)) {
    problems.push('o crédito não traz o link da licença');
  }
  return problems;
}

function structureProblems(work: Work): string[] {
  if (work.sections.length === 0) return ['obra sem seções'];
  const problems: string[] = [];
  const seen = new Set<string>();
  const unique = (id: string): void => {
    if (seen.has(id)) problems.push(`id repetido: ${id}`);
    seen.add(id);
  };
  for (const section of work.sections) {
    unique(section.id);
    for (const block of section.blocks) unique(block.id);
    problems.push(...sectionProblems(section));
  }
  return problems;
}

function sectionProblems(section: Section): string[] {
  const problems: string[] = [];
  if (!SECTION_ID.test(section.id)) problems.push(`id de seção inválido: ${section.id}`);
  if (section.blocks.length === 0) problems.push(`seção sem blocos: ${section.id}`);
  for (const block of section.blocks) {
    if (!BLOCK_ID.test(block.id)) problems.push(`id de bloco inválido: ${block.id}`);
    if (!extractBlockText(block).trim()) problems.push(`bloco vazio: ${block.id}`);
  }
  return problems;
}
