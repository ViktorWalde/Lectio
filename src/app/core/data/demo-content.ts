import { ContentSource } from '../content/content-source';
import { staticContentSource } from '../content/static-source';

/**
 * Acervo de demonstração: placeholder até a ingestão da documentação oficial. Fica num chunk
 * à parte, baixado na primeira consulta — o mesmo caminho assíncrono que a fonte real terá.
 */
export const DEMO_CONTENT: ContentSource = staticContentSource(() =>
  import('./demo-bundle').then((m) => m.DEMO_BUNDLE),
);
