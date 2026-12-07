// Toda a matemática do simulador. A IA sugere e escreve; restrição, preço, pareamento e orçamento são decididos aqui. Dinheiro em centavos.
// grupo = [{id, teto (reais), restr: [...], bairro, gostos: [[rótulo, palavras]]}]
(() => {
  const D = globalThis.DADOS;
  const restaurante = (id) => D.RESTAURANTES.find((r) => r.id === id);
  const persona = (id) => D.PERSONAS.find((p) => p.id === id);
  const reais = (c) => `R$ ${(c / 100).toFixed(2).replace('.', ',')}`;
  const limpo = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const item = (casa, id) => casa.cardapio.find((i) => i.id === id);

  function km([a, b], [c, d]) {
    return Math.hypot((d - b) * 111.32 * Math.cos((a * Math.PI) / 180), (c - a) * 110.57);
  }
  /** Estimativa: linha reta x 1,4 a 22 km/h, mais 4 minutos. */
  const minutos = (p, q) => Math.round(((km(p, q) * 1.4) / 22) * 60 + 4);

  // ---------- Restrições ----------
  const DA_CASA = ['kids', 'vr'];
  /** 'sem-alcool' só vale para bebidas; 'kids' e 'vr' são da casa, não do prato. */
  const serve = (i, restr) => restr.every((r) => DA_CASA.includes(r) || (r === 'sem-alcool' && i.cat !== 'Bebidas') || i.tags.includes(r));
  function compativeis(casa, restr) {
    const ok = casa.cardapio.filter((i) => serve(i, restr));
    return { principais: ok.filter((i) => i.cat === 'Principais'), bebidas: ok.filter((i) => i.cat === 'Bebidas'), extras: ok.filter((i) => ['Entradas', 'Sobremesas'].includes(i.cat)) };
  }
  /** Motivos, sem nomes, pelos quais a casa não atende às restrições do grupo. */
  function bloqueios(casa, grupo) {
    const m = new Set();
    if (grupo.some((p) => p.restr.includes('vr')) && !casa.tags.includes('vr')) m.add('não aceita VR/VA');
    for (const { restr } of grupo) {
      if (restr.includes('kids') && !casa.tags.includes('kids')) m.add('não tem área kids');
      if (restr.includes('sem-gluten') && !casa.tags.includes('certificada')) m.add('sem preparo separado para celíacos');
      const c = compativeis(casa, restr);
      if (!c.principais.length || !c.bebidas.length) m.add(`sem prato ou bebida para: ${restr.filter((r) => !DA_CASA.includes(r)).map((r) => D.RESTRICOES[r].toLowerCase()).join(' + ')}`);
    }
    return [...m];
  }

  // ---------- Conta da mesa ----------
  /** Divide centavos conforme os pesos, sem perder nem sobrar nada. */
  function ratear(total, pesos) {
    const soma = pesos.reduce((a, b) => a + b, 0) || 1;
    const partes = pesos.map((p) => Math.floor((total * p) / soma + 1e-9));
    for (let i = 0, falta = total - partes.reduce((a, b) => a + b, 0); falta > 0; i++, falta--) partes[i % partes.length]++;
    return partes;
  }
  /**
   * escolhas: {pessoa: {principal, bebida, extra?}} com ids de itens. Principal "para dividir" serve 2; o balde serve 3; a porção da mesa serve 4.
   * Em dobro: a cada 2 itens participantes da mesma categoria, o de menor valor sai de graça, e o desconto
   * é rateado entre todos que pediram um item participante.
   */
  function custear(casa, escolhas) {
    const ids = Object.keys(escolhas);
    const bruto = {}, pesos = Object.fromEntries(ids.map((id) => [id, 0])), pares = [], semPar = [];
    let cheio = 0;
    for (const campo of ['principal', 'bebida', 'extra']) {
      const porItem = new Map(), unidades = [];
      for (const id of ids) if (escolhas[id][campo]) porItem.set(escolhas[id][campo], [...(porItem.get(escolhas[id][campo]) || []), id]);
      for (const [iid, quem] of porItem) {
        const i = item(casa, iid), por = i.tags.includes('para-dividir') ? { principal: 2, bebida: 3, extra: 4 }[campo] : 1, n = Math.ceil(quem.length / por);
        for (const q of quem) bruto[q] = { valor: (n * i.preco) / quem.length, i };
        cheio += n * i.preco;
        if (i.dobro) for (let k = 0; k < n; k++) unidades.push({ item: i.id, nome: i.nome, preco: i.preco, quem: quem.slice(k * por, (k + 1) * por) });
      }
      unidades.sort((a, b) => b.preco - a.preco);
      let gratis = 0;
      for (let k = 0; k + 1 < unidades.length; k += 2) { pares.push([unidades[k], unidades[k + 1]]); gratis += unidades[k + 1].preco; }
      if (unidades.length % 2) semPar.push(unidades.at(-1));
      const soma = unidades.reduce((s, u) => s + u.preco, 0), fator = soma ? 1 - gratis / soma : 1;
      for (const id of ids) {
        if (!escolhas[id][campo]) continue;
        const { valor, i } = bruto[id];
        pesos[id] += valor * (i.dobro ? fator : 1);
      }
    }
    const lista = ids.map((id) => pesos[id]);
    const subtotal = Math.round(lista.reduce((a, b) => a + b, 0));
    const desconto = cheio - subtotal, servico = Math.round(subtotal * D.SERVICO), total = subtotal + servico;
    const partes = ratear(total, lista);
    return { cheio, desconto, subtotal, servico, total, media: Math.ceil(total / ids.length), economia: Math.floor((desconto * (1 + D.SERVICO)) / ids.length), porPessoa: Object.fromEntries(ids.map((id, i) => [id, partes[i]])), pares, semPar };
  }

  const excesso = (c, grupo) => grupo.reduce((s, p) => s + Math.max(0, c.porPessoa[p.id] - Math.round(p.teto * 100)), 0);

  /** Conta base: o prato e a bebida mais baratos que servem para cada um. Busca local: primeiro cabe no teto de cada pessoa, depois reduz o total. */
  function planoBase(casa, grupo) {
    const barato = (l, peso = (i) => i.preco) => [...l].sort((a, b) => peso(a) - peso(b))[0];
    const efetivo = (i) => i.preco / (i.dobro ? 2 : 1) / (i.tags.includes('para-dividir') ? 2 : 1);
    const opcoes = Object.fromEntries(grupo.map((p) => [p.id, compativeis(casa, p.restr)]));
    const esc = Object.fromEntries(grupo.map((p) => [p.id, { principal: barato(opcoes[p.id].principais, efetivo).id, bebida: barato(opcoes[p.id].bebidas).id }]));
    let c = custear(casa, esc);
    // Troca o item de uma pessoa, de uma dupla ou de todas que podem pedir o mesmo: o balde em dobro só compensa quando a mesa divide.
    const tentar = (campo, quem, novo) => {
      const antes = quem.map((p) => esc[p.id][campo]);
      if (antes.every((x) => x === novo)) return false;
      for (const p of quem) esc[p.id][campo] = novo;
      const n = custear(casa, esc);
      if ((excesso(n, grupo) - excesso(c, grupo) || n.total - c.total) < 0) { c = n; return true; }
      quem.forEach((p, i) => { esc[p.id][campo] = antes[i]; });
      return false;
    };
    for (let melhorou = true; melhorou;) {
      melhorou = false;
      for (const [campo, lista] of [['principal', 'principais'], ['bebida', 'bebidas']]) {
        for (const p of grupo) for (const o of opcoes[p.id][lista]) if (tentar(campo, [p], o.id)) melhorou = true;
        for (const o of casa.cardapio) { const quem = grupo.filter((p) => opcoes[p.id][lista].includes(o)); if (quem.length > 1 && tentar(campo, quem, o.id)) melhorou = true; for (let i = 0; i < quem.length; i++) for (let j = i + 1; j < quem.length; j++) if (tentar(campo, [quem[i], quem[j]], o.id)) melhorou = true; }
      }
    }
    return { escolhas: esc, conta: c };
  }

  // ---------- Gosto ----------
  const texto = (i) => limpo(`${i.nome} ${i.desc}`);
  const tem = (t, palavra) => new RegExp(`\\b${palavra}`).test(t); // "ipa" não pode casar com "caipirinha"
  const gostosDe = (i, p) => p.gostos.filter(([, palavras]) => palavras.some((w) => tem(texto(i), w))).map(([r]) => r);

  /**
   * Quanto a casa combina com o histórico da pessoa, de 0 a 1. Cada gosto vale o número de vezes que ela pediu aquilo em 90 dias:
   * inteiro se a casa tem um principal que serve, metade se só tem bebida, entrada ou sobremesa. O gosto mais pedido, sozinho, já dá 1.
   */
  function afinidade(casa, p) {
    const c = compativeis(casa, p.restr), bate = (l, g) => l.some((i) => g[1].some((w) => tem(texto(i), w)));
    const soma = p.gostos.reduce((t, g) => t + g[2] * (bate(c.principais, g) ? 1 : bate([...c.bebidas, ...c.extras], g) ? 0.5 : 0), 0);
    return soma ? Math.min(1, soma / Math.max(...p.gostos.map((g) => g[2]))) : 0;
  }

  /**
   * Elimina casas por restrição e por orçamento (conta base no menor teto, e a parte de cada um no próprio teto). Pontua o resto de 0 a 100:
   * gosto 45, ocasião 25, economia 10, deslocamento 10, nota 10.
   */
  function ranquear(grupo, ocasiao) {
    const menor = Math.min(...grupo.map((p) => p.teto)) * 100;
    const [, , tags, casas] = D.OCASIOES[ocasiao];
    const limitar = (x) => Math.max(0, Math.min(1, x));
    const top = [], fora = [];
    for (const r of D.RESTAURANTES) {
      const motivos = bloqueios(r, grupo);
      if (motivos.length) { fora.push({ id: r.id, tipo: 'restricao', motivos }); continue; }
      const { conta, escolhas } = planoBase(r, grupo);
      if (conta.media > menor || excesso(conta, grupo)) { fora.push({ id: r.id, tipo: 'orcamento', motivos: ['não cabe no bolso de todo mundo'] }); continue; }
      // Quem diz a vontade de hoje pesa 5: o que a pessoa acabou de pedir vale mais que o histórico. Quem não tem histórico nem vontade não pesa.
      let gostam = 0, pesoTotal = 0;
      for (const p of grupo) {
        const hoje = p.estilos?.length, peso = hoje ? 5 : p.gostos.length ? 1 : 0;
        pesoTotal += peso;
        gostam += peso * (hoje ? Number(p.estilos.some((k) => D.ESTILOS[k][1].includes(r.id))) : afinidade(r, p));
      }
      const kmMedio = grupo.reduce((s, p) => s + km(D.BAIRROS[p.bairro], r.pos) * 1.4, 0) / grupo.length;
      const maxMin = Math.max(...grupo.map((p) => minutos(D.BAIRROS[p.bairro], r.pos)));
      const pontos = {
        gosto: 45 * (0.35 + 0.65 * (gostam / (pesoTotal || 1))),
        ocasiao: casas.includes(r.id) ? 25 : tags.some((t) => r.tags.includes(t)) ? 15 : 7,
        economia: 10 * limitar(conta.desconto / conta.cheio / 0.35),
        deslocamento: 10 * limitar((60 - maxMin) / 45),
        nota: 10 * limitar((r.nota - 4.4) / 0.5),
      };
      for (const k in pontos) pontos[k] = Math.round(pontos[k]);
      top.push({ id: r.id, match: Object.values(pontos).reduce((a, b) => a + b, 0), pontos, n: grupo.length, maxMin, kmMedio, conta, escolhas, parada: D.OCASIOES[ocasiao][4] ? segundaParada(r, grupo, conta) : null });
    }
    top.sort((a, b) => b.match - a.match || a.conta.media - b.conta.media);
    return { top: top.slice(0, 3), outras: top.slice(3).map((t) => t.id), fora };
  }

  /**
   * Sem nenhuma casa para o grupo: aponta o gargalo e saídas que resolvem de verdade (cada uma é recalculada antes de ser sugerida).
   * precos mostra o valor da casa por pessoa, nunca quanto falta no teto de alguém.
   */
  function impasse(grupo, ocasiao) {
    const livres = D.RESTAURANTES.filter((r) => !bloqueios(r, grupo).length);
    const precos = livres.map((r) => ({ id: r.id, media: planoBase(r, grupo).conta.media })).sort((a, b) => a.media - b.media).slice(0, 2);
    const chamar = grupo.length < 10 ? D.PERSONAS.filter((p) => !grupo.some((g) => g.id === p.id) && ranquear([...grupo, p], ocasiao).top.length).map((p) => p.id).slice(0, 2) : [];
    const vetos = restricoesDe(grupo).filter((x) => ranquear(grupo.map((p) => ({ ...p, restr: p.restr.filter((y) => y !== x) })), ocasiao).top.length);
    return { gargalo: livres.length ? 'orcamento' : 'restricao', precos, chamar, vetos: vetos.filter((x) => DA_CASA.includes(x)) };
  }

  /** Bairro mais perto do ponto médio do grupo. */
  function centroide(grupo) {
    const pos = [0, 1].map((i) => grupo.reduce((s, p) => s + D.BAIRROS[p.bairro][i], 0) / grupo.length);
    return Object.keys(D.BAIRROS).sort((a, b) => km(D.BAIRROS[a], pos) - km(D.BAIRROS[b], pos))[0];
  }
  /** Roteiro de 2 paradas: sobremesa ou bebida na casa mais próxima que serve para todos e ainda cabe no teto de cada um. */
  function segundaParada(casa, grupo, conta) {
    const perto = D.RESTAURANTES.filter((r) => r !== casa && !bloqueios(r, grupo).length).map((r) => ({ r, km: km(casa.pos, r.pos) * 1.3 })).filter((x) => x.km <= 3).sort((a, b) => a.km - b.km);
    for (const { r, km: dist } of perto) {
      const itens = {}, custo = {};
      for (const p of grupo) {
        const doces = r.cardapio.filter((i) => i.cat === 'Sobremesas' && serve(i, p.restr));
        const i = [...(doces.length ? doces : compativeis(r, p.restr).bebidas)].sort((a, b) => a.preco - b.preco)[0];
        itens[p.id] = i.id; custo[p.id] = Math.round(i.preco * (1 + D.SERVICO));
      }
      const media = Math.ceil(grupo.reduce((s, p) => s + custo[p.id], 0) / grupo.length);
      if (grupo.every((p) => conta.porPessoa[p.id] + custo[p.id] <= p.teto * 100) && conta.media + media <= Math.min(...grupo.map((p) => p.teto)) * 100) return { casa: r.id, km: Math.round(dist * 10) / 10, itens, custo, media };
    }
    return null;
  }
  /** Conta base de 2 pessoas sem restrição, para mostrar "a partir de" nas listas. */
  const aPartirDe = (r) => planoBase(r, ['a', 'b'].map((id) => ({ id, teto: 999, restr: [] }))).conta.media;

  const restricoesDe = (grupo) => [...new Set(grupo.flatMap((p) => p.restr))];
  function motivoMatch(t, grupo) {
    const r = restaurante(t.id), restr = restricoesDe(grupo);
    return `${restr.length ? `Todo mundo come (${restr.map((x) => D.RESTRICOES[x].toLowerCase().replace(' (celíaco)', '')).join(', ')})` : `Nota ${String(r.nota).replace('.', ',')}`}${r.tags.includes('vr') ? ', aceita VR' : ''} e tem ${r.beneficio.toLowerCase()}.`;
  }

  /**
   * Pedido sugerido por pessoa. Parte da conta base e troca pelo que cada um mais gosta, desde que ninguém passe do próprio teto.
   * A porção é uma só para a mesa: serve para todas as restrições, e o lugar dela no teto fica reservado sempre que a conta base deixa.
   * ia: {pessoa: {principal, bebida, motivo}} entra como primeira opção e passa pelas mesmas checagens.
   */
  function concierge(casa, grupo, ia = {}) {
    const { escolhas: esc } = planoBase(casa, grupo);
    const cabe = () => !excesso(custear(casa, esc), grupo);
    const podeTrocar = cabe();
    const todas = restricoesDe(grupo), porcoes = casa.cardapio.filter((i) => i.cat === 'Entradas' && i.tags.includes('para-dividir') && serve(i, todas)).sort((a, b) => a.preco - b.preco);
    const porExtra = (id) => { for (const p of grupo) esc[p.id].extra = id; };
    const porcao = porcoes[0]?.id || null; let porcaoCabe = false;
    if (porcao) { porExtra(porcao); porcaoCabe = cabe(); if (!porcaoCabe) porExtra(null); }
    // Ordem: sugestão da IA, gosto da pessoa, prato em dobro (para não quebrar o par da mesa), carne para quem come carne, e preço perto do que ela costuma gastar.
    const ordenar = (lista, p, primeiro, fatia) => {
      const semCarne = (i) => i.cat === 'Principais' && i.tags.includes('vegetariano') && !p.restr.some((r) => ['vegano', 'vegetariano'].includes(r));
      const longe = (i) => Math.abs(i.preco - p.ticket * 100 * fatia);
      return [...lista].sort((a, b) => (b.id === primeiro) - (a.id === primeiro) || gostosDe(b, p).length - gostosDe(a, p).length || b.dobro - a.dobro || semCarne(a) - semCarne(b) || longe(a) - longe(b));
    };
    if (podeTrocar) for (const campo of ['principal', 'bebida']) for (const p of grupo) {
      const antes = esc[p.id][campo], lista = compativeis(casa, p.restr)[campo === 'principal' ? 'principais' : 'bebidas'];
      const escolhido = ordenar(lista, p, ia[p.id]?.[campo], campo === 'principal' ? 0.6 : 0.25).find((o) => { esc[p.id][campo] = o.id; return cabe(); });
      if (!escolhido) esc[p.id][campo] = antes;
    }
    porExtra(null); // a porção só entra na conta quando a mesa aceita
    const pessoas = Object.fromEntries(grupo.map((p) => {
      const { principal, bebida } = esc[p.id], s = ia[p.id], deIa = Boolean(s) && s.principal === principal && s.bebida === bebida;
      return [p.id, { principal, bebida, origem: deIa ? 'ia' : 'regras', motivo: deIa ? s.motivo : motivoPedido(casa, p, { principal, bebida }) }];
    }));
    return { pessoas, porcao, porcaoCabe, conta: custear(casa, esc) };
  }
  function motivoPedido(casa, p, e) {
    const g = [...new Set([...gostosDe(item(casa, e.principal), p), ...gostosDe(item(casa, e.bebida), p)])].map((r) => p.gostos.find((x) => x[0] === r));
    const restr = p.restr.filter((r) => !DA_CASA.includes(r)).map((r) => D.RESTRICOES[r].toLowerCase());
    return `${g.length ? `Você pediu ${g.map(([r, , n]) => `${r.toLowerCase()} ${n}x`).join(' e ')} em 90 dias. A gente reparou.` : 'Seu pedido de sempre não tem aqui, mas esse é uma boa e cabe no bolso.'}${restr.length ? ` Respeita: ${restr.join(', ')}.` : ''}`;
  }

  /**
   * O que a pessoa pode pôr no lugar da sugestão (campo: 'principal' ou 'bebida'), já com a conta refeita. Só entra item que respeita a restrição dela.
   * passa: o dono do celular fica acima do próprio teto, mas pode escolher. trava: a troca estouraria o teto de outra pessoa.
   */
  function opcoesTroca(casa, grupo, escolhas, id, campo, dono) {
    const outros = grupo.filter((p) => p.id !== dono), eu = grupo.filter((p) => p.id === dono);
    return compativeis(casa, grupo.find((p) => p.id === id).restr)[campo === 'principal' ? 'principais' : 'bebidas'].map((i) => {
      const c = custear(casa, { ...escolhas, [id]: { ...escolhas[id], [campo]: i.id } });
      return { item: i, valor: c.porPessoa[id], passa: excesso(c, eu) > 0, trava: i.id !== escolhas[id][campo] && excesso(c, outros) > 0 };
    });
  }

  // ---------- Busca ----------
  function buscar(q) {
    const termo = limpo(q.trim()).replace(/-/g, ' ');
    const bate = (...t) => limpo(t.join(' ')).replace(/-/g, ' ').includes(termo);
    return {
      casas: D.RESTAURANTES.filter((r) => bate(r.nome, r.tipo, r.bairro, r.beneficio, ...r.tags.map((t) => D.TAGS[t]))),
      pratos: termo ? D.RESTAURANTES.flatMap((r) => r.cardapio.filter((i) => bate(i.nome, i.desc, i.tags.map((t) => D.DIETAS[t]).join(' '))).map((i) => ({ ...i, casa: r }))) : [],
    };
  }

  globalThis.MOTOR = { restaurante, persona, reais, limpo, item, km, minutos, serve, compativeis, bloqueios, ratear, custear, planoBase, excesso, gostosDe, afinidade, ranquear, impasse, centroide, segundaParada, aPartirDe, restricoesDe, motivoMatch, concierge, buscar, opcoesTroca };
})();
