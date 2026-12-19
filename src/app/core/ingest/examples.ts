import { ContentBlock, RunSettings } from '../models';
import { authoredSegments } from './guide';
import type { VolumePage } from './guide';

/**
 * Ajuste de um exemplo da fonte no botão Executar. O exemplo é achado pela página e por um
 * trecho que só o código dele tem: o id do bloco muda quando a conversão muda, o código não.
 */
interface ExampleRuleBase {
  /** Caminho da página no arquivo (`c/language/inline.html`). */
  readonly page: string;
  /** Trecho do código que identifica o exemplo na página. */
  readonly code: string;
  /** Por que o exemplo tem ajuste: fica no código, para quem mantém. */
  readonly why: string;
  /** Nota do Lectiolume logo depois do exemplo, nos dois idiomas (com `código`). */
  readonly note?: Readonly<Record<'en' | 'pt-BR', string>>;
}

/** Toda regra muda o botão: ou o tira, ou troca compilador e opções. */
export type ExampleRule = ExampleRuleBase &
  (
    | {
        /** Não roda sozinho (trecho de programa, vários arquivos, erro de propósito). */
        readonly runnable: false;
        readonly runWith?: never;
      }
    | { readonly runnable?: never; readonly runWith: RunSettings }
  );

/** Título da nota do Lectiolume em cada idioma. */
export const NOTE_TITLE: Readonly<Record<'en' | 'pt-BR', string>> = {
  en: 'Lectiolume note',
  'pt-BR': 'Nota do Lectiolume',
};

/** Id da nota que segue o exemplo: o do bloco de código, com `.nota`. */
export const noteId = (codeBlockId: string): string => `${codeBlockId}.nota`;

export interface AppliedExamples {
  /** Regra que não achou exatamente um exemplo: a página ou o código mudou. */
  readonly problems: string[];
  /** As notas postas nas páginas, com o texto da tradução (id da nota → texto). */
  readonly notes: ReadonlyMap<string, string>;
}

/**
 * Aplica as regras nas páginas convertidas: tira o botão, troca compilador e opções e põe a
 * nota (em inglês, a do original) depois do exemplo.
 */
export function applyExampleRules(
  pages: readonly VolumePage[],
  rules: readonly ExampleRule[],
): AppliedExamples {
  const problems: string[] = [];
  const notes = new Map<string, string>();
  for (const rule of rules) {
    const blocks = pages.find((p) => p.path === rule.page)?.section.blocks ?? [];
    // Só os exemplos com o botão: a saída e os outros arquivos do mesmo exemplo repetem o trecho.
    const found = blocks.filter((b) => b.runnable && b.codeContent?.includes(rule.code));
    if (found.length !== 1) {
      problems.push(`exemplo ${rule.page} "${rule.code}": ${found.length} blocos, e não 1`);
      continue;
    }
    const [block] = found;
    if (rule.runnable === false) delete block.runnable;
    if (rule.runWith) block.runWith = { ...rule.runWith };
    if (rule.note) {
      const id = noteId(block.id);
      blocks.splice(blocks.indexOf(block) + 1, 0, noteBlock(id, block, rule.note.en));
      notes.set(id, rule.note['pt-BR']);
    }
  }
  return { problems, notes };
}

function noteBlock(id: string, after: ContentBlock, text: string): ContentBlock {
  const note: ContentBlock = {
    id,
    type: 'callout',
    calloutKind: 'note',
    calloutTitle: NOTE_TITLE.en,
    segments: authoredSegments(text),
  };
  if (after.indent) note.indent = after.indent;
  return note;
}
