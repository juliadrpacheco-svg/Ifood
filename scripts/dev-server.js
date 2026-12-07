// Servidor local sem dependências. Só publica index.html, estilo.css, /js e /api/ia.
import http from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORTA = Number(process.env.PORT) || 3100;
if (existsSync(join(RAIZ, '.env'))) {
  for (const l of readFileSync(join(RAIZ, '.env'), 'utf8').split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}
const { default: ia } = await import('../api/ia.js');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

http.createServer(async (req, res) => {
  const caminho = req.url.split('?')[0];
  if (caminho === '/api/ia') return ia(req, res);
  const arq = caminho === '/' ? '/index.html' : caminho;
  if (!/^\/(index\.html|estilo\.css|js\/[a-z0-9]+\.js)$/.test(arq)) { res.statusCode = 404; return res.end('Não encontrado'); }
  try {
    const corpo = await readFile(join(RAIZ, arq));
    res.setHeader('Content-Type', `${TIPOS[extname(arq)]}; charset=utf-8`);
    res.setHeader('Cache-Control', 'no-store');
    res.end(corpo);
  } catch { res.statusCode = 404; res.end('Não encontrado'); }
}).listen(PORTA, '127.0.0.1', () => console.log(`Simulador em http://localhost:${PORTA} (${process.env.GEMINI_API_KEY ? 'com chave de IA' : 'sem chave de IA: textos de exemplo'})`));
