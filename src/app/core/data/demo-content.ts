import { ContentSource } from '../content/content-source';
import { CATALOG } from './catalog';
import { GLOSSARY } from './glossary';
import { LEARNING_TRACKS } from './tracks';

/** Acervo de demonstração: placeholder até a ingestão da documentação oficial. */
export const DEMO_CONTENT: ContentSource = {
  works: CATALOG,
  glossary: GLOSSARY,
  tracks: LEARNING_TRACKS,
};
