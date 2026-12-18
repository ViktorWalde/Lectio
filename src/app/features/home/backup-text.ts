import { BackupError, BackupSummary } from '../../core/backup/backup';

export type BackupProblem = BackupError | 'too-large' | 'empty';

const PROBLEMS: Record<BackupProblem, string> = {
  'not-json': 'Este arquivo não é um backup do Lectiolume.',
  'not-backup': 'Este arquivo não é um backup do Lectiolume.',
  'newer-version':
    'Este backup foi feito por uma versão mais nova do app. Recarregue a página e tente de novo.',
  'too-large': 'Arquivo grande demais para um backup do Lectiolume (limite de 5 MB).',
  empty: 'Este backup não traz nenhum dado.',
};

export const problemText = (problem: BackupProblem): string => PROBLEMS[problem];

const DATE = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "progresso em 3 obras, 5 grifos e as preferências visuais"; vazio: sem itens. */
export function backupItems(s: BackupSummary): string[] {
  return [
    s.works > 0 ? `progresso em ${count(s.works, 'obra', 'obras')}` : '',
    s.annotations > 0 ? count(s.annotations, 'grifo', 'grifos') : '',
    s.steps > 0 ? count(s.steps, 'etapa de trilha', 'etapas de trilha') : '',
    s.pins > 0 ? count(s.pins, 'fixado', 'fixados') : '',
    s.recents > 0 ? count(s.recents, 'recente', 'recentes') : '',
    s.preferences ? 'as preferências visuais' : '',
  ].filter(Boolean);
}

/** Resumo para conferir antes de importar. */
export function describeBackup(items: readonly string[], exportedAt: number | null): string {
  const list =
    items.length > 1 ? `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}` : items[0];
  const when = exportedAt === null ? 'Backup' : `Backup de ${DATE.format(exportedAt)}`;
  return `${when}: ${list}.`;
}
