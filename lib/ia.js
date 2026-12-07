// A IA sugere pedidos e escreve textos. Os fatos são montados aqui no servidor, a partir de escolhas fechadas.
// Os orçamentos secretos nunca saem do navegador: quem confere se a sugestão cabe no bolso é o motor, lá.
import '../js/dados.js';
import '../js/motor.js';

const { DADOS: D, MOTOR: M } = globalThis;

export class ErroEntrada extends Error {}
const falha = () => { throw new ErroEntrada('Entrada inválida.'); };
const listaDe = (v, validos, max) => (Array.isArray(v) && v.length <= max && new Set(v).size === v.length && v.every((x) => validos.includes(x)) ? v : falha());
const casas = D.RESTAURANTES.map((r) => r.id);
const restricoes = Object.keys(D.RESTRICOES);

export function montarPedido(e) {
  if (e?.tipo === 'match') {
    const ids = listaDe(e.ids, casas, 3), restr = listaDe(e.restr, restricoes, 7);
    if (!ids.length || !Object.hasOwn(D.OCASIOES, e.ocasiao) || !Number.isInteger(e.pessoas) || e.pessoas < 2 || e.pessoas > 11) falha();
    return { tipo: 'match', ids, formato: '{"casas":[{"id":"...","motivo":"..."}]}',
      tarefa: 'Para cada casa, escreva 1 ou 2 frases curtas (até 170 caracteres no total) dizendo por que essa turma devia ir. Diga a comida ou um item da estrutura e ligue com a ocasião. Não fale de nota, nome da casa, "em dobro", opção vegana, lactose ou outra restrição: tudo isso já aparece na tela. Cada casa começa de um jeito diferente. Exemplos do tom, com outras casas: "Tem mesa grande e samba. A firma vai fingir que não sabe a letra." / "Dá pra ouvir a fofoca inteira, porque aqui é silencioso."',
      fatos: { ocasiao: D.OCASIOES[e.ocasiao][0], pessoas: e.pessoas, 
        casas: ids.map(M.restaurante).map((r) => ({ id: r.id, nome: r.nome, cozinha: r.tipo, nota: String(r.nota).replace('.', ','), beneficio: r.beneficio, estrutura: r.tags.filter((t) => t !== 'certificada' && (t !== 'kids' || e.ocasiao === 'familia' || restr.includes('kids'))).map((t) => D.TAGS[t]) })) } };
  }
  if (e?.tipo === 'concierge') {
    if (!casas.includes(e.casa) || !Array.isArray(e.pessoas) || e.pessoas.length < 2 || e.pessoas.length > 10) falha();
    const casa = M.restaurante(e.casa), curto = (i) => ({ id: i.id, nome: i.nome, descricao: i.desc, em_dobro: i.dobro });
    listaDe(e.pessoas.map((p) => p?.id), D.PERSONAS.map((p) => p.id), 10);
    const opcoes = {};
    const pessoas = e.pessoas.map((x) => {
      const p = M.persona(x.id), restr = listaDe(x.restr, restricoes, 7);
      const gostos = listaDe(x.gostos, p.gostos.map((_, i) => i), 10).map((i) => p.gostos[i][0]);
      const c = M.compativeis(casa, restr);
      if (!c.principais.length || !c.bebidas.length) falha();
      opcoes[p.id] = { principal: c.principais.map((i) => i.id), bebida: c.bebidas.map((i) => i.id) };
      return { id: p.id, nome: p.curto, costuma_pedir: gostos, restricoes: restr.filter((r) => !['kids', 'vr'].includes(r)).map((r) => D.RESTRICOES[r]), opcoes: opcoes[p.id] };
    });
    return { tipo: 'concierge', opcoes, formato: '{"pessoas":[{"id":"...","principal":"id","bebida":"id","motivo":"..."}]}',
      tarefa: 'Você é o concierge da mesa. Para cada pessoa, escolha 1 principal e 1 bebida, usando só os ids em "opcoes" dela e cruzando com o que ela costuma pedir. Se nada combinar, prefira um principal em_dobro. Escreva um motivo (até 140 caracteres) falando direto com a pessoa, sem citar ids nem preços, sem cumprimentar e sem dizer o nome dela, que já aparece na tela. Fale do prato escolhido por um apelido curto em minúsculas ("smash", "burger vegetal"), usando a descrição dele no cardápio, e feche com um comentário leve sobre o ato de comer ou dividir a mesa. Só fale do costume da pessoa se o prato for do mesmo tipo. Nunca diga o que a casa não tem, nunca compare com outra comida e não invente nada sobre a vida dela. Cada motivo começa de um jeito diferente e nenhum repete a piada do outro. Exemplos do tom, com outros pratos: "Você vive pedindo pastel. Esse vem com vinagrete, e a gente não vai contar quantos." / "Nhoque com molho de tomate. Já separa o pão pra limpar o prato." / "Moqueca chega borbulhando. Espera esfriar, a gente sabe que você não vai esperar."',
      fatos: { casa: casa.nome, cardapio: casa.cardapio.map(curto), pessoas } };
  }
  return falha();
}

// Frase de propaganda ou português sem acento também reprovam.
const RUIM = /(?<!\p{L})(perfeit[oa]s?|ideal|imperdível|delicios[oa]s?|ótima pedida|digestão|passar mal|glúten|alergia|nao|entao|voce|situacao|hamburguer|limao|opcao|terca)(?!\p{L})/iu;
const maiuscula = (t) => t.trim().replace(/(?:^|[.!?]\s+)\p{Ll}/gu, (l) => l.toUpperCase());
const numeros = (t) => String(t).match(/\d+(?:[.,]\d+)?/g) || [];

/** Devolve os textos aprovados ou null. Número fora dos fatos, emoji, id desconhecido ou item fora da restrição reprovam. */
export function validar(p, resp) {
  const permitidos = new Set(numeros(JSON.stringify(p.fatos).replace(/"[a-z]+-\d+"/g, '')));
  const textoOk = (t, max) => typeof t === 'string' && t.trim() && t.length <= max && !/\p{Extended_Pictographic}/u.test(t) && !RUIM.test(t) && numeros(t).every((n) => permitidos.has(n));
  if (p.tipo === 'match') {
    const motivos = {};
    for (const id of p.ids) {
      const c = Array.isArray(resp?.casas) && resp.casas.find((x) => x?.id === id);
      if (!c || !textoOk(c.motivo, 240)) return null;
      motivos[id] = maiuscula(c.motivo);
    }
    return { motivos };
  }
  // Concierge: a sugestão inválida de uma pessoa cai sozinha; as outras continuam.
  const pessoas = {};
  for (const x of Array.isArray(resp?.pessoas) ? resp.pessoas : []) {
    if (!x || typeof x.id !== 'string' || !Object.hasOwn(p.opcoes, x.id)) continue;
    const o = p.opcoes[x.id];
    if (o.principal.includes(x.principal) && o.bebida.includes(x.bebida) && textoOk(x.motivo, 220)) pessoas[x.id] = { principal: x.principal, bebida: x.bebida, motivo: maiuscula(x.motivo) };
  }
  return Object.keys(pessoas).length ? { pessoas } : null;
}

// Formato obrigatório da resposta: sem ele, o modelo às vezes devolve JSON quebrado.
const formatoDe = ({ tipo }) => { const campos = tipo === 'match' ? ['id', 'motivo'] : ['id', 'principal', 'bebida', 'motivo'], nome = tipo === 'match' ? 'casas' : 'pessoas'; return { type: 'OBJECT', required: [nome], properties: { [nome]: { type: 'ARRAY', items: { type: 'OBJECT', required: campos, properties: Object.fromEntries(campos.map((c) => [c, { type: 'STRING' }])) } } } }; };

export async function chamarGemini(p, { apiKey, modelo = 'gemini-3.5-flash-lite', prazo = 6000 }) {
  const system = `Você escreve os textos do iFood Comer Fora, em português do Brasil. A voz é de amigo engraçado do grupo: fala "a gente", "pra", "tá", com frases curtas e humor seco de situação real (reunião, grupo do WhatsApp, atraso, fofoca). Primeiro a informação, depois uma graça leve, se couber. A frase tem que fazer sentido sozinha: na dúvida, seja claro e não engraçado. Nunca brinque com dinheiro, conta, VR, pobreza, vergonha, bebedeira, solteirice, nacionalidade, cultura de um povo, corpo ou restrição alimentar. Proibido soar como propaganda: nada de "perfeito", "ideal", "ótima pedida", "combina muito bem", "experiência", "delicioso", "imperdível", "que tal", "para refrescar", "bem gelado". No máximo uma exclamação. Escreva com todos os acentos. Não copie os exemplos. Use somente os fatos recebidos. Não invente números, pratos, prêmios ou qualidades. Não faça contas. Não use emojis. Responda só com JSON no formato ${p.formato}`;
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: `${p.tarefa}\n\nFATOS:\n${JSON.stringify(p.fatos)}` }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: formatoDe(p) },
    }),
    signal: AbortSignal.timeout(prazo),
  });
  if (!r.ok) throw Object.assign(new Error(`Gemini respondeu ${r.status}`), { status: r.status });
  const d = await r.json();
  return JSON.parse((d?.candidates?.[0]?.content?.parts || []).map((x) => x.text || '').join(''));
}

// O Gemini às vezes responde 503 (sobrecarga) ou demora. Nesses casos vale tentar de novo; chave errada ou pedido inválido, não.
const passageiro = (e) => e.status >= 500 || e.status === 429 || e.name === 'TimeoutError';
const PRAZO = 11500; // o navegador desiste em 14 segundos

/** Devolve {modo:'ia', ...} ou {modo:'exemplo'}; nesse caso o navegador usa as regras. Até 3 chamadas, no máximo 2 com texto reprovado. */
export async function gerar(entrada, gerador, pausa = 300) {
  const p = montarPedido(entrada), inicio = Date.now(), resta = () => PRAZO - (Date.now() - inicio);
  if (!gerador) return { modo: 'exemplo' };
  for (let n = 0, reprovados = 0, reserva = false; n < 3 && reprovados < 2 && resta() > 1500; n++) {
    try {
      const ok = validar(p, await gerador(p, { reserva, prazo: Math.min(6000, resta()) }));
      if (ok) return { modo: 'ia', ...ok };
      reprovados++;
    } catch (e) {
      if (e instanceof SyntaxError) { reprovados++; continue; }
      console.error('Falha da IA:', e.name === 'Error' ? e.message : e.name);
      if (!passageiro(e)) break;
      reserva = !reserva; // alterna entre o modelo principal e o reserva
      await new Promise((ok) => setTimeout(ok, pausa));
    }
  }
  return { modo: 'exemplo' };
}
