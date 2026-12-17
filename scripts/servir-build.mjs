/**
 * Serve a pasta build/ como a Vercel serve: mesmos cabeçalhos do vercel.json
 * (CSP, X-Frame-Options...) e fallback de SPA para o index.html.
 *
 * Uso: node scripts/servir-build.mjs [porta]   (padrão 3300)
 * Depois: E2E_DEMO_URL=http://localhost:3300 npx playwright test --project=demo
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';

const PORTA = Number(process.argv[2] ?? 3300);
const RAIZ = resolve('build');
const config = JSON.parse(await readFile('vercel.json', 'utf8'));

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml', '.txt': 'text/plain', '.map': 'application/json',
};

/** Converte o "source" do vercel.json (ex.: /static/(.*)) em regex. */
function casa(source, caminho) {
  return new RegExp(`^${source.replace(/\(\.\*\)/g, '.*')}$`).test(caminho);
}

async function arquivoExiste(caminho) {
  try {
    return (await stat(caminho)).isFile();
  } catch {
    return false;
  }
}

createServer(async (req, res) => {
  const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  for (const regra of config.headers ?? []) {
    if (casa(regra.source, caminho)) {
      for (const { key, value } of regra.headers) res.setHeader(key, value);
    }
  }

  // Impede sair da pasta build (path traversal).
  let arquivo = normalize(join(RAIZ, caminho));
  if (!arquivo.startsWith(RAIZ + sep) && arquivo !== RAIZ) {
    res.writeHead(400).end();
    return;
  }
  if (!(await arquivoExiste(arquivo))) arquivo = join(RAIZ, 'index.html'); // fallback da SPA

  res.setHeader('Content-Type', TIPOS[extname(arquivo)] ?? 'application/octet-stream');
  res.end(await readFile(arquivo));
}).listen(PORTA, () => console.log(`build servido em http://localhost:${PORTA}`));
