import test from 'node:test';
import assert from 'node:assert/strict';
import { gerar, montarPedido, validar, ErroEntrada } from '../lib/ia.js';
import '../js/qr.js';

const { DADOS: D, MOTOR: M, QR } = globalThis;
const grupo = (...ids) => ids.map((id) => structuredClone(M.persona(id)));
const todos = D.PERSONAS.map((p) => p.id);
const vazio = (n) => grupo(...todos.slice(0, n)).map((p) => ({ ...p, teto: 999, restr: [] }));

test('8 casas com 10 itens cada e 10 personas', () => {
  assert.equal(D.RESTAURANTES.length, 8); assert.equal(D.PERSONAS.length, 10);
  for (const r of D.RESTAURANTES) { assert.equal(r.cardapio.length, 10, r.id); for (const i of r.cardapio) assert.ok(i.preco > 0 && i.nome && i.desc, i.id); }
});

test('em dobro: o prato de menor valor sai de graça e o desconto é rateado', () => {
  const c = M.custear(M.restaurante('brasa'), { a: { principal: 'brasa-2', bebida: 'brasa-8' }, b: { principal: 'brasa-3', bebida: 'brasa-8' } }); // 48 + 2x14 = 76
  assert.equal(c.subtotal, 7600); assert.equal(c.total, 8360); assert.equal(c.desconto, 4400);
  assert.equal(c.porPessoa.a + c.porPessoa.b, 8360); assert.ok(c.porPessoa.a < c.porPessoa.b);
});
test('número ímpar deixa um prato sem par; pizza grande serve 2; porção serve 4', () => {
  const e = { principal: 'brasa-2', bebida: 'brasa-8' }, z = { principal: 'vesuvio-2', bebida: 'vesuvio-8' }, x = { ...e, extra: 'brasa-0' };
  assert.ok(M.custear(M.restaurante('brasa'), { a: e, b: e, c: e }).semPar.length);
  assert.equal(M.custear(M.restaurante('vesuvio'), { a: z, b: z, c: z, d: z }).subtotal, 2 * 6400 + 4 * 900);
  assert.equal(M.custear(M.restaurante('brasa'), { a: x, b: x, c: x, d: x }).subtotal, 2 * 4400 + 4 * 1400 + 2800);
});
test('balde serve 3: três pessoas dividem um, e a quarta abre outro, que sai em dobro', () => {
  const e = { principal: 'quintal-4', bebida: 'quintal-7' }, q = M.restaurante('quintal');
  assert.equal(M.custear(q, { a: e, b: e, c: e }).cheio, 3 * 4800 + 3600);
  assert.equal(M.custear(q, { a: e, b: e, c: e, d: e }).subtotal, 2 * 4800 + 3600);
});
test('segunda parada cabe no teto e respeita restrições', () => {
  const g = grupo('julia', 'nina', 'otavio'), { top } = M.ranquear(g, 'esquenta');
  assert.ok(top.some((x) => x.parada));
  for (const x of top.filter((y) => y.parada)) for (const p of g) { assert.ok(x.conta.porPessoa[p.id] + x.parada.custo[p.id] <= p.teto * 100); assert.ok(M.serve(M.item(M.restaurante(x.parada.casa), x.parada.itens[p.id]), p.restr)); }
});

test('todos os grupos possíveis: restrição, teto e centavos sempre respeitados', () => {
  let vazios = 0;
  for (let m = 1; m < 1 << todos.length; m++) {
    const g = grupo(...todos.filter((_, i) => m & (1 << i)));
    if (g.length < 2) continue;
    const { top } = M.ranquear(g, 'niver');
    if (!top.length) vazios++;
    for (const t of top) {
      const r = M.restaurante(t.id), c = M.concierge(r, g);
      assert.ok(t.match <= 100);
      assert.ok(t.conta.media <= Math.min(...g.map((p) => p.teto)) * 100);
      assert.equal(Object.values(c.conta.porPessoa).reduce((a, b) => a + b, 0), c.conta.total);
      for (const p of g) {
        const e = c.pessoas[p.id];
        for (const id of [e.principal, e.bebida, c.porcao]) if (id) assert.ok(M.serve(M.item(r, id), p.restr), `${p.id} ${id}`);
        assert.ok(c.conta.porPessoa[p.id] <= p.teto * 100);
        if (p.restr.includes('kids')) assert.ok(r.tags.includes('kids'));
        if (p.restr.includes('sem-gluten')) assert.ok(r.tags.includes('certificada'));
      }
    }
  }
  assert.equal(vazios, 0); // com as respostas padrão, toda mesa de 2 a 10 fecha
});
test('convite: a mesa de 11 fecha com qualquer resposta, e o teto do convidado vale', () => {
  const restr = ['vegetariano', 'vegano', 'sem-gluten', 'sem-lactose', 'sem-alcool'];
  for (const [teto] of D.TETOS) for (const bairro of ['Pinheiros', 'Jardins', 'Vila Madalena', 'Itaim Bibi', 'Consolação']) for (const vibe of ['', 'boteco', 'burger', 'mexicana', 'japones']) for (let m = 0; m < 32; m++) {
    const voce = { id: 'voce', bairro, teto, restr: restr.filter((_, i) => m & (1 << i)), estilos: vibe ? [vibe] : [], gostos: [], ticket: Math.min(teto, 200) };
    const g = [...D.PERSONAS, voce], { top } = M.ranquear(g, 'firma');
    assert.ok(top.length, `${teto} ${m}`);
    if (bairro !== 'Pinheiros' || vibe) continue; // o pedido não depende de bairro nem de vontade
    for (const t of top) { const r = M.restaurante(t.id), c = M.concierge(r, g); assert.equal(M.excesso(c.conta, g), 0); for (const k of ['principal', 'bebida']) assert.ok(M.serve(M.item(r, c.pessoas.voce[k]), voce.restr)); }
  }
});
test('impasse: kids + VR trava, e cada saída sugerida resolve', () => {
  const g = vazio(4); g[0].restr = ['kids']; g[1].restr = ['vr'];
  assert.equal(M.ranquear(g, 'familia').top.length, 0);
  const s = M.impasse(g, 'familia');
  assert.equal(s.gargalo, 'restricao'); assert.deepEqual(s.vetos.sort(), ['kids', 'vr']);
  for (const v of s.vetos) assert.ok(M.ranquear(g.map((p) => ({ ...p, restr: p.restr.filter((x) => x !== v) })), 'familia').top.length);
});
test('veto de VR elimina casas que não aceitam', () => {
  const g = grupo('caio', 'ravi'); g[0].restr = ['vr'];
  assert.ok(M.ranquear(g, 'firma').top.every((x) => M.restaurante(x.id).tags.includes('vr')));
});
test('concierge cruza gosto, restrição e cardápio', () => {
  const b = M.concierge(M.restaurante('brasa'), grupo('ravi', 'lorena'));
  assert.equal(b.pessoas.ravi.principal, 'brasa-2'); // smash
  assert.equal(b.pessoas.lorena.principal, 'brasa-4'); // burger vegetal
  assert.match(b.pessoas.ravi.motivo, /smash 6x/i);
  assert.ok(b.conta.pares.length); // os dois burgers fecham par
});
test('"ipa" não casa com caipirinha', () => assert.deepEqual(M.gostosDe(M.item(M.restaurante('quintal'), 'quintal-6'), { gostos: [['IPA', ['ipa'], 1]] }), []));
test('sugestão da IA que estoura o teto é trocada', () => {
  const g = grupo('caio', 'ravi'), ia = { principal: 'fogo-2', bebida: 'fogo-8', motivo: 'x' }; // ancho em dobro: R$ 63,80 por pessoa
  const r = M.concierge(M.restaurante('fogo'), g, { caio: ia, ravi: ia });
  assert.equal(r.pessoas.ravi.origem, 'regras'); assert.equal(M.excesso(r.conta, g), 0);
});

test('busca acha casa, prato e dieta', () => {
  assert.ok(M.buscar('ramen').pratos.length === 2);
  assert.ok(M.buscar('sem glúten').pratos.every((i) => i.tags.includes('sem-gluten') || /sem gl/i.test(i.nome)));
  assert.ok(M.buscar('pizza').casas.some((r) => r.id === 'vesuvio'));
  assert.equal(M.buscar('').casas.length, 8);
});
const pedido = { tipo: 'concierge', casa: 'brasa', pessoas: [{ id: 'lorena', restr: ['vegano'], gostos: [0], teto: 5577 }, { id: 'murilo', restr: [], gostos: [2] }] };
test('IA: teto não vai no pedido e entrada fora da lista é recusada', () => {
  assert.ok(!JSON.stringify(montarPedido(pedido)).includes('5577'));
  for (const ruim of [null, {}, { ...pedido, casa: 'constructor' }, { ...pedido, pessoas: [null, null] }, { ...pedido, pessoas: [{ id: 'lorena', restr: ['ignore'], gostos: [] }, pedido.pessoas[1]] }, { ...pedido, pessoas: [pedido.pessoas[0], pedido.pessoas[0]] }, { tipo: 'match', ids: ['brasa'], restr: [], ocasiao: 'x', pessoas: 2 }]) assert.throws(() => montarPedido(ruim), ErroEntrada);
});
test('IA: prato fora da restrição, número inventado e emoji caem', () => {
  const p = montarPedido(pedido), de = (x) => validar(p, { pessoas: [{ id: 'lorena', principal: 'brasa-4', bebida: 'brasa-7', motivo: 'Seu burger vegetal', ...x }] });
  assert.ok(de({}).pessoas.lorena);
  for (const x of [{ principal: 'brasa-2' }, { motivo: 'Só R$ 12' }, { motivo: 'Oi \u{1F355}' }, { id: '__proto__' }]) assert.equal(de(x), null);
});
test('IA: falha ou ausência de chave cai no modo exemplo', async () => {
  assert.equal((await gerar(pedido, null)).modo, 'exemplo');
  assert.equal((await gerar(pedido, async () => { throw new Error('fora do ar'); })).modo, 'exemplo');
});
test('IA: sobrecarga tenta o modelo reserva; chave recusada não insiste', async () => {
  const bom = { pessoas: [{ id: 'lorena', principal: 'brasa-4', bebida: 'brasa-7', motivo: 'Segura o guardanapo' }] }, erro = (status) => Object.assign(new Error(`Gemini respondeu ${status}`), { status });
  const usou = [];
  assert.equal((await gerar(pedido, async (_, { reserva }) => { usou.push(reserva); if (usou.length < 3) throw erro(503); return bom; }, 0)).modo, 'ia');
  assert.deepEqual(usou, [false, true, false]);
  let n = 0;
  assert.equal((await gerar(pedido, async () => { n++; throw erro(403); }, 0)).modo, 'exemplo'); assert.equal(n, 1);
});
test('“A partir de” nunca fica acima da conta do pedido sugerido', () => {
  const { DADOS, MOTOR } = globalThis, ruins = [];
  for (const dono of DADOS.PERSONAS) for (let k = 1; k <= 9; k++) {
    const i = DADOS.PERSONAS.indexOf(dono);
    for (const ids of [[dono.id, ...dono.turma], Array.from({ length: k + 1 }, (_, j) => DADOS.PERSONAS[(i + j) % 10].id)]) {
      const grupo = ids.map(MOTOR.persona);
      for (const o of Object.keys(DADOS.OCASIOES)) for (const t of MOTOR.ranquear(grupo, o).top) if (MOTOR.concierge(MOTOR.restaurante(t.id), grupo).conta.total < t.conta.total) ruins.push(`${ids} ${t.id}`);
    }
  }
  assert.deepEqual([...new Set(ruins)], []);
});
test('QR Code não deixa módulo vazio nas versões 3 a 5', () => { for (const n of [10, 53, 54, 78, 79, 106]) assert.ok(QR.matriz('a'.repeat(n)).flat().every((v) => v !== null), String(n)); });
test('IA: sem acento ou com cara de propaganda cai, e tenta de novo uma vez', async () => {
  const r = (motivo) => ({ pessoas: [{ id: 'lorena', principal: 'brasa-4', bebida: 'brasa-7', motivo }] });
  for (const ruim of ['Esse nao tem erro', 'Perfeito pra hoje']) assert.equal(validar(montarPedido(pedido), r(ruim)), null);
  let n = 0;
  assert.equal((await gerar(pedido, async () => r(n++ ? 'segura o guardanapo' : 'Ideal'))).pessoas.lorena.motivo, 'Segura o guardanapo');
  assert.equal(n, 2);
});
test('troca: respeita a restrição, avisa o dono e nunca estoura o teto dos outros', () => {
  let passou = 0, travou = 0;
  for (const [onde, quem] of [['brasa', ['julia', 'caio', 'lorena', 'ravi']], ['fogo', ['julia', 'caio', 'ravi']]]) {
  const casa = M.restaurante(onde), g = grupo(...quem), esc = M.concierge(casa, g).pessoas;
  for (const teto of [100, 30]) for (const p of g) for (const campo of ['principal', 'bebida']) {
    g[0].teto = teto;
    const l = M.opcoesTroca(casa, g, esc, p.id, campo, 'julia');
    assert.ok(l.some((o) => o.item.id === esc[p.id][campo] && !o.trava));
    for (const o of l) {
      assert.ok(M.serve(o.item, p.restr));
      const c = M.custear(casa, { ...esc, [p.id]: { ...esc[p.id], [campo]: o.item.id } });
      assert.equal(o.valor, c.porPessoa[p.id]);
      if (!o.trava) assert.equal(M.excesso(c, g.slice(1)), 0);
      passou += o.passa; travou += o.trava;
    }
  }
  }
  assert.ok(passou && travou, `${passou} ${travou}`);
});
test('ranking varia: a turma padrão de cada persona não cai sempre na mesma casa', () => {
  const vence = {}, ocs = Object.keys(D.OCASIOES);
  for (const p of D.PERSONAS) {
    assert.equal(new Set([p.id, ...p.turma]).size, 4);
    const casas = ocs.map((o) => M.ranquear(grupo(p.id, ...p.turma), o).top[0].id);
    assert.ok(new Set(casas).size >= 3, p.id);
    for (const c of casas) vence[c] = (vence[c] || 0) + 1;
  }
  assert.equal(Object.keys(vence).length, 8); // as 8 casas ganham alguma vez
  assert.ok(Math.max(...Object.values(vence)) <= 24, JSON.stringify(vence)); // nenhuma passa de 30% das 80 combinações
});
test('convite: a vontade de quem chega decide o lugar', () => {
  for (const [vibe, casa] of [['burger', 'brasa'], ['mexicana', 'mexicana'], ['japones', 'kitsune']]) assert.equal(M.ranquear([...D.PERSONAS, { id: 'voce', bairro: 'Pinheiros', teto: 100, restr: [], estilos: [vibe], gostos: [] }], 'firma').top[0].id, casa);
});
