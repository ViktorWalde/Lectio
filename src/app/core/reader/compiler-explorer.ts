/**
 * Link que abre um exemplo no Compiler Explorer (godbolt.org), já compilado e executado. O
 * código vai dentro do próprio link (estado do cliente em base64), então nada é enviado ao
 * site antes de a pessoa tocar no botão. Formato: https://godbolt.org/clientstate/<base64>.
 */

const SITE = 'https://godbolt.org/clientstate/';

/** Compiladores de C conferidos em godbolt.org/api/compilers/c: x86-64 gcc 16.2. */
const COMPILERS: Readonly<Record<string, string>> = { c: 'cg162' };

const OPTIONS = '-O2 -Wall';

/** Linguagens com compilador configurado; as outras ficam sem o botão. */
export const canRun = (language: string | undefined): boolean =>
  !!language && language in COMPILERS;

export function compilerExplorerUrl(source: string, language: string): string {
  const compiler = { id: COMPILERS[language], options: OPTIONS, libs: [] };
  const state = {
    sessions: [
      {
        id: 1,
        language,
        source,
        compilers: [],
        executors: [
          {
            compilerVisible: false,
            compilerOutputVisible: true,
            arguments: '',
            argumentsVisible: false,
            stdin: '',
            stdinVisible: false,
            compiler,
          },
        ],
      },
    ],
  };
  return SITE + base64Url(asciiJson(state));
}

/** JSON só com ASCII: o resto vira `\uXXXX`, e cada caractere é um byte. */
function asciiJson(value: unknown): string {
  return JSON.stringify(value).replace(
    /[\u007f-￿]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Base64 com o alfabeto de URL (`-` e `_`), sem `=`, de um texto ASCII. */
export function base64Url(ascii: string): string {
  let out = '';
  for (let i = 0; i < ascii.length; i += 3) {
    const n =
      (ascii.charCodeAt(i) << 16) |
      ((ascii.charCodeAt(i + 1) || 0) << 8) |
      (ascii.charCodeAt(i + 2) || 0);
    const chars = Math.min(4, ascii.length - i + 1);
    for (let k = 0; k < chars; k++) out += ALPHABET[(n >> (18 - 6 * k)) & 63];
  }
  return out;
}
