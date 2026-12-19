/**
 * Normalização do pipeline de conteúdo (docs/09): funções puras, sem rede nem disco. O script
 * tools/ingest/ingest.mjs as usa com o DOM do jsdom; os testes, com o do ambiente de teste.
 */
export { MANIFEST_FILE, updateManifest } from '../content/manifest';
export { buildSeries } from './build-series';
export { SOURCE_CATALOG } from '../content/source-catalog';
export { CPPREFERENCE_C } from './cppreference-c';
export type { CppreferencePlan } from './cppreference-c';
export { contentRoot, normalizePage } from './cppreference-page';
export { applyExampleRules, NOTE_TITLE } from './examples';
export { GUIDE_LANGUAGES } from './guide';
export { bilingualProblems } from './guide-checks';
export { emptyReport, translatePage } from './translation';
export { pendingText } from './translation-pending';
export { parseDictionary, parseTranslationFile } from './translation-source';
export { Gaps } from './gaps';
export { canonicalPath, inScope, pageLinks, readingOrder } from './scope';
export { validateWork } from './validate';
export { assignVolumes, indexCategories, placeAfter } from './volumes';
