import type { BilingualGuide } from '../guide';
import { BASICS as BASICS_EN } from './en/basics';
import { EXPRESSIONS as EXPRESSIONS_EN } from './en/expressions';
import { STATEMENTS as STATEMENTS_EN } from './en/statements';
import { DECLARATIONS as DECLARATIONS_EN } from './en/declarations';
import { INITIALIZATION as INITIALIZATION_EN } from './en/initialization';
import { FUNCTIONS as FUNCTIONS_EN } from './en/functions';
import { PREPROCESSOR as PREPROCESSOR_EN } from './en/preprocessor';
import { MISCELLANEOUS as MISCELLANEOUS_EN } from './en/miscellaneous';
import { BASICS as BASICS_PT } from './pt/basics';
import { EXPRESSIONS as EXPRESSIONS_PT } from './pt/expressions';
import { STATEMENTS as STATEMENTS_PT } from './pt/statements';
import { DECLARATIONS as DECLARATIONS_PT } from './pt/declarations';
import { INITIALIZATION as INITIALIZATION_PT } from './pt/initialization';
import { FUNCTIONS as FUNCTIONS_PT } from './pt/functions';
import { PREPROCESSOR as PREPROCESSOR_PT } from './pt/preprocessor';
import { MISCELLANEOUS as MISCELLANEOUS_PT } from './pt/miscellaneous';

/**
 * O guia da série da linguagem C, na ordem da série: um arquivo por volume e idioma, em pt/
 * (a edição padrão, em português com os termos técnicos em inglês) e en/ (a do original).
 */
export const C_GUIDES: readonly BilingualGuide[] = [
  { 'pt-BR': BASICS_PT, en: BASICS_EN },
  { 'pt-BR': EXPRESSIONS_PT, en: EXPRESSIONS_EN },
  { 'pt-BR': STATEMENTS_PT, en: STATEMENTS_EN },
  { 'pt-BR': DECLARATIONS_PT, en: DECLARATIONS_EN },
  { 'pt-BR': INITIALIZATION_PT, en: INITIALIZATION_EN },
  { 'pt-BR': FUNCTIONS_PT, en: FUNCTIONS_EN },
  { 'pt-BR': PREPROCESSOR_PT, en: PREPROCESSOR_EN },
  { 'pt-BR': MISCELLANEOUS_PT, en: MISCELLANEOUS_EN },
];
