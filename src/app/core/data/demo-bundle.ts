import { StaticContent } from '../content/static-source';
import { CATALOG } from './catalog';
import { GLOSSARY } from './glossary';
import { LEARNING_TRACKS } from './tracks';

/** Todo o acervo de demonstração. Só demo-content.ts o carrega, por import() preguiçoso. */
export const DEMO_BUNDLE: StaticContent = {
  works: CATALOG,
  glossary: GLOSSARY,
  tracks: LEARNING_TRACKS,
};
