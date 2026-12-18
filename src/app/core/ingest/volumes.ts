import { flatText, hasClass, tagOf } from './dom';
import { resolveLink } from './scope';

/** Um volume de uma série: um assunto do índice da fonte (ou mais de um, juntos). */
export interface VolumeSpec {
  /** Vai no id da obra: `<id da série>-<key>`. */
  readonly key: string;
  /** Páginas de assunto do índice que formam o volume, na ordem; a primeira abre o volume. */
  readonly categories: readonly string[];
}

/** Como dividir as páginas de uma obra em volumes por assunto. */
export interface VolumeRules {
  readonly volumes: readonly VolumeSpec[];
  /**
   * Páginas fora do índice que a ordem de leitura põe longe do assunto delas: página → a
   * página depois da qual ela entra (e cujo volume ela segue).
   */
  readonly follows?: Readonly<Record<string, string>>;
}

/**
 * Assuntos do índice da linguagem (`c/language.html`): cada `<p><b>` com o nome do assunto
 * (e o link da página dele, se houver), seguido de um `div.mainpagediv` com os links das
 * páginas. Devolve assunto (caminho ou nome) → páginas, com os caminhos a partir da raiz.
 */
export function indexCategories(root: Element, from: string): Map<string, string[]> {
  const categories = new Map<string, string[]>();
  for (const bold of root.querySelectorAll('p > b')) {
    const head = bold.querySelector('a[href]');
    const path = head && resolveLink(from, head.getAttribute('href') ?? '');
    const list = nextPageList(bold.parentElement);
    // Assunto sem página própria ("Miscellaneous"): a chave é o nome.
    categories.set(path ?? flatText(bold), list ? linksIn(list, from) : []);
  }
  return categories;
}

function nextPageList(p: Element | null): Element | null {
  const next = p?.nextElementSibling;
  return next && tagOf(next) === 'div' && hasClass(next, 'mainpagediv') ? next : null;
}

function linksIn(el: Element, from: string): string[] {
  const pages = [...el.querySelectorAll('a[href]')]
    .map((a) => resolveLink(from, a.getAttribute('href') ?? ''))
    .filter((p): p is string => !!p?.endsWith('.html'));
  return [...new Set(pages)];
}

/**
 * Volume de cada página, na ordem de leitura. A página de assunto e as que o índice lista sob
 * ele vão para o volume do assunto; uma página fora do índice vai para o volume da página
 * anterior na ordem de leitura (a que a citou primeiro: readingOrder a põe logo depois; ou a
 * de `follows`, depois de placeAfter). Página sem volume fica de fora da conta: o chamador
 * decide (a validação reclama).
 */
export function assignVolumes(
  order: readonly string[],
  categories: ReadonlyMap<string, readonly string[]>,
  rules: VolumeRules,
  canonical: (path: string) => string,
): Map<string, string> {
  const indexed = indexedVolumes(categories, rules, canonical);
  const assigned = new Map<string, string>();
  let previous: string | undefined;
  for (const path of order) {
    const key = indexed.get(path) ?? previous;
    if (key) assigned.set(path, key);
    previous = key;
  }
  return assigned;
}

/** Volume das páginas que o índice lista: a página de assunto e as páginas dele. */
function indexedVolumes(
  categories: ReadonlyMap<string, readonly string[]>,
  rules: VolumeRules,
  canonical: (path: string) => string,
): Map<string, string> {
  const indexed = new Map<string, string>();
  const claim = (path: string, key: string): void => {
    if (!indexed.has(canonical(path))) indexed.set(canonical(path), key);
  };
  for (const volume of rules.volumes) {
    for (const category of volume.categories) {
      claim(category, volume.key);
      for (const page of categories.get(category) ?? []) claim(page, volume.key);
    }
  }
  return indexed;
}

/** A ordem de leitura com cada página de `follows` logo depois da página indicada. */
export function placeAfter(
  order: readonly string[],
  follows: Readonly<Record<string, string>> = {},
): string[] {
  const out = order.filter((path) => !(path in follows));
  for (const [path, after] of Object.entries(follows)) {
    const at = out.indexOf(after);
    if (at < 0 || !order.includes(path)) throw new Error(`ordem impossível: ${path} → ${after}`);
    out.splice(at + 1, 0, path);
  }
  return out;
}
