// Prepara a saída do build para o GitHub Pages (rode depois de `ng build`):
// - 404.html = index.html: o Pages não reescreve rotas; para /ler/obra/secao ele serve o
//   404.html, que carrega o app, e o roteador lê a URL. Sem isso, recarregar dá 404.
// - 3rdpartylicenses.txt dentro da pasta publicada: as licenças MIT, Apache-2.0, 0BSD e
//   OFL-1.1 das dependências pedem que o aviso acompanhe o software. O Angular o grava ao
//   lado de browser/, fora do que vai para o ar.
import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const out = 'dist/lectiolume';
const site = join(out, 'browser');

const required = [join(site, 'index.html'), join(out, '3rdpartylicenses.txt')];
const missing = required.filter((file) => !existsSync(file));
if (missing.length) {
  console.error(`Faltam arquivos do build de produção: ${missing.join(', ')}`);
  console.error('Rode antes: npx ng build --base-href /<repositório>/');
  process.exit(1);
}

copyFileSync(join(site, 'index.html'), join(site, '404.html'));
copyFileSync(join(out, '3rdpartylicenses.txt'), join(site, '3rdpartylicenses.txt'));
console.log(`Pronto para o GitHub Pages: ${site} (404.html e 3rdpartylicenses.txt)`);
