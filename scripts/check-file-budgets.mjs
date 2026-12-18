#!/usr/bin/env node
/**
 * Orçamento de tamanho por papel do arquivo (regra anti god file).
 * Ver docs/07-regras-de-engenharia.md. Uso: node scripts/check-file-budgets.mjs
 *
 * - Acima do limite: falha (exit 1). Divida por responsabilidade antes de crescer.
 * - Acima de 85%: aviso. Ainda passa, mas o próximo recurso pede uma divisão.
 * - Muitos inject() num arquivo: aviso. Orquestrador legítimo coordena poucas
 *   peças coesas; passou disso, provavelmente juntou responsabilidades demais.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const WARN_AT = 0.85;
const MAX_INJECTS = 7;

/** Primeira regra que casar define o papel. `max: null` = isento (conteúdo, não código). */
const RULES = [
  {
    role: 'dados de demonstração',
    test: (p) => p.startsWith('src/app/core/data/') && !p.endsWith('.spec.ts'),
    max: null,
  },
  {
    role: 'teste de unidade',
    test: (p) => p.endsWith('.spec.ts') && p.startsWith('src/'),
    max: 250,
  },
  { role: 'teste e2e', test: (p) => p.startsWith('e2e/') && p.endsWith('.ts'), max: 250 },
  { role: 'template', test: (p) => p.endsWith('.html') && p.startsWith('src/app/'), max: 150 },
  {
    role: 'estilo global',
    test: (p) => p.startsWith('src/styles') && p.endsWith('.css'),
    max: 250,
  },
  {
    role: 'estilo de componente',
    test: (p) => p.endsWith('.css') && p.startsWith('src/app/'),
    max: 200,
  },
  { role: 'código', test: (p) => p.endsWith('.ts') && p.startsWith('src/'), max: 200 },
  { role: 'ferramenta', test: (p) => p.endsWith('.mjs') && p.startsWith('tools/'), max: 200 },
];

const SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  '.angular',
  '.git',
  '__screenshots__',
  'test-results',
]);

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else yield relative(ROOT, full).split(sep).join('/');
  }
}

const files = ['src', 'e2e', 'tools'].flatMap((dir) => [...walk(join(ROOT, dir))]);
const failures = [];
const warnings = [];
const byRole = new Map();

for (const path of files) {
  const rule = RULES.find((r) => r.test(path));
  if (!rule) continue;
  const text = readFileSync(path, 'utf8');
  const lines = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  const stats = byRole.get(rule.role) ?? {
    count: 0,
    max: rule.max,
    biggest: { path: '', lines: 0 },
  };
  stats.count++;
  if (lines > stats.biggest.lines) stats.biggest = { path, lines };
  byRole.set(rule.role, stats);

  if (rule.max !== null && lines > rule.max)
    failures.push(`${path}: ${lines} linhas (limite ${rule.max}, ${rule.role})`);
  else if (rule.max !== null && lines > rule.max * WARN_AT)
    warnings.push(`${path}: ${lines}/${rule.max} linhas (${rule.role})`);

  // inject() de produção; TestBed.inject() dos testes não conta.
  const injects = (text.match(/(?<![.\w])inject\(/g) ?? []).length;
  if (path.endsWith('.ts') && !path.endsWith('.spec.ts') && injects > MAX_INJECTS)
    warnings.push(`${path}: ${injects} inject() — responsabilidades demais?`);
}

console.log('Orçamento de arquivos por papel');
for (const [role, s] of byRole) {
  const limit = s.max === null ? 'isento' : `limite ${s.max}`;
  console.log(
    `  ${role.padEnd(22)} ${String(s.count).padStart(3)} arquivos · ${limit.padEnd(11)} · maior: ${s.biggest.lines} (${s.biggest.path})`,
  );
}
for (const w of warnings) console.log(`  aviso: ${w}`);
for (const f of failures) console.error(`  ERRO: ${f}`);
if (failures.length) {
  console.error(
    `\n${failures.length} arquivo(s) acima do orçamento. Divida por responsabilidade (docs/07-regras-de-engenharia.md).`,
  );
  process.exit(1);
}
console.log(`\nOK: ${files.length} arquivos dentro do orçamento.`);
