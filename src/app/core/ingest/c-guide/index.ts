import type { VolumeGuide } from '../guide';
import { BASICS } from './basics';
import { EXPRESSIONS } from './expressions';
import { STATEMENTS } from './statements';
import { DECLARATIONS } from './declarations';
import { INITIALIZATION } from './initialization';
import { FUNCTIONS } from './functions';
import { PREPROCESSOR } from './preprocessor';
import { MISCELLANEOUS } from './miscellaneous';

/** O guia da série da linguagem C, um arquivo por volume, na ordem da série. */
export const C_GUIDES: readonly VolumeGuide[] = [
  BASICS,
  EXPRESSIONS,
  STATEMENTS,
  DECLARATIONS,
  INITIALIZATION,
  FUNCTIONS,
  PREPROCESSOR,
  MISCELLANEOUS,
];
