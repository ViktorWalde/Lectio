import { hasClass, isElement } from './dom';
import { SKIPPED_CLASSES } from './inline';

/**
 * Quais páginas do arquivo offline entram numa obra e em que ordem. Os caminhos são relativos à
 * raiz do idioma no arquivo (ex.: `c/language/pointer.html`).
 */

/** Caminho da página para onde o link aponta, sem âncora; null se é externo ou da mesma página. */
export function resolveLink(from: string, href: string): string | null {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) return null;
  const path = href.split('#')[0].split('?')[0];
  if (!path) return null;
  const parts = from.split('/').slice(0, -1);
  for (const piece of path.split('/')) {
    if (piece === '..') parts.pop();
    else if (piece && piece !== '.') parts.push(piece);
  }
  return parts.join('/');
}

/** Páginas citadas no conteúdo, na ordem em que aparecem; a barra de navegação não conta. */
export function pageLinks(root: Element, from: string): string[] {
  const found = new Set<string>();
  for (const a of root.querySelectorAll('a[href]')) {
    if (insideSkipped(a, root)) continue;
    const path = resolveLink(from, a.getAttribute('href') ?? '');
    if (path?.endsWith('.html') && path !== from) found.add(path);
  }
  return [...found];
}

function insideSkipped(el: Element, root: Element): boolean {
  for (let n: Element | null = el; n && n !== root; n = n.parentElement) {
    if (isElement(n) && hasClass(n, ...SKIPPED_CLASSES)) return true;
  }
  return false;
}

/**
 * Caminho oficial da página no wiki. O arquivo offline grava cada redirecionamento como cópia
 * da página de destino (`types.html` e `compatible_type.html` são a página `type`); o nome
 * oficial vem do `wgPageName` do MediaWiki, no script do cabeçalho do HTML.
 */
export function canonicalPath(html: string, path: string): string {
  const name = /"wgPageName":"([^"]+)"/.exec(html)?.[1];
  return name ? `${name}.html` : path;
}

/** Recorte de uma obra: um caminho exato ou, terminando em `/`, uma pasta inteira. */
export const inScope =
  (scope: readonly string[]) =>
  (path: string): boolean =>
    scope.some((s) => (s.endsWith('/') ? path.startsWith(s) : path === s));

/**
 * Ordem de leitura a partir de uma página-índice: as páginas do índice na ordem dele, e cada
 * página fora do índice logo depois da primeira que a cita. Determinística: a mesma versão do
 * arquivo dá sempre a mesma ordem.
 */
export function readingOrder(
  start: string,
  linksOf: (path: string) => readonly string[],
  include: (path: string) => boolean,
): string[] {
  const order = [start];
  const seen = new Set(order);
  for (let i = 0; i < order.length; i++) {
    const fresh = linksOf(order[i]).filter((p) => include(p) && !seen.has(p));
    for (const p of fresh) seen.add(p);
    order.splice(i + 1, 0, ...fresh);
  }
  return order;
}

/** Id da seção pelo caminho: `c/language/pointer.html` → `c-language-pointer`. Vai na URL. */
export const sectionIdFor = (path: string): string =>
  path.replace(/\.html$/, '').replace(/[^A-Za-z0-9_-]+/g, '-');
