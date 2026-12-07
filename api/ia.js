import { gerar, chamarGemini, ErroEntrada } from '../lib/ia.js';

// Limite em memória, por instância: proteção de melhor esforço para a cota gratuita.
let dia = '';
let usadas = 0;

async function lerCorpo(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  let t = '';
  for await (const parte of req) { t += parte; if (t.length > 5000) throw new ErroEntrada('Entrada grande demais.'); }
  return JSON.parse(t);
}

export default async function handler(req, res) {
  const responder = (status, obj) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(obj)); };
  if (req.method !== 'POST') return responder(405, { erro: 'Use POST.' });
  try {
    const entrada = await lerCorpo(req);
    const hoje = new Date().toISOString().slice(0, 10);
    if (hoje !== dia) { dia = hoje; usadas = 0; }
    const apiKey = process.env.GEMINI_API_KEY;
    const podeUsar = apiKey && usadas < (Number(process.env.DAILY_CAP) || 300);
    const gerador = podeUsar ? (p, { reserva, prazo }) => { usadas++; return chamarGemini(p, { apiKey, prazo, modelo: reserva ? 'gemini-3.1-flash-lite' : process.env.GEMINI_MODEL || undefined }); } : null;
    const r = await gerar(entrada, gerador);
    if (r.modo === 'exemplo') r.porque = !apiKey ? 'sem-chave' : !podeUsar ? 'limite' : 'falha';
    return responder(200, r);
  } catch (e) {
    if (e instanceof ErroEntrada || e instanceof SyntaxError) return responder(400, { erro: 'Entrada inválida.' });
    console.error(e.name);
    return responder(500, { erro: 'Erro interno.' });
  }
}
