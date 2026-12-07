// Estado e telas. As ações ficam em app.js.
(() => {
  const D = globalThis.DADOS, M = globalThis.MOTOR, ic = globalThis.ic, R = M.reais;
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const CODIGO = 'CF-842-GRP', LINK = 'comerfora.exemplo/sala/GALERA-842';
  const CUPONS = ['brasa', 'nonna', 'mexicana']; // cupons que toda persona já tem
  const inicial = () => ({
    eu: 'julia', auto: true, convite: false, tela: 'home', hist: [], folha: null, busca: '', filtro: '', q: { faixa: '', tag: '' }, hub: [], ordem: 'km', casa: 'brasa', dieta: '', loja: 'Mercados', sacola: [],
    grupo: ['julia', ...M.persona('julia').turma], votos: {}, ocasiao: null, preferida: null, quem: null, rascunho: null, res: null, textos: null, gerando: '',
    filtros: null, reserva: null, aba: 'julia', dividir: 'comanda', ocultos: {}, cupons: {}, gift: {}, entregas: {}, visitas: [],
  });
  const S = inicial();

  // ---------- Peças ----------
  const eu = () => M.persona(S.eu);
  const av = (id) => { const p = M.persona(id); return `<span class="av" style="background:linear-gradient(145deg,${p.cor})" title="${p.nome}">${p.nome.split(' ').map((x) => x[0]).join('')}</span>`; };
  const foto = (r, extra = '') => `<span class="foto">${arte(r.id)}${extra}</span>`;
  const bt = (a, t, cls = '', mais = '') => `<button class="bt ${cls}" data-a="${a}" ${mais}>${t}</button>`;
  const chip = (a, v, t, on) => `<button class="chip ${on ? 'on' : ''}" data-a="${a}" data-v="${v}" aria-pressed="${Boolean(on)}">${t}</button>`;
  const topo = (t) => `<div class="topo"><button data-a="voltar" aria-label="Voltar">${ic('voltar')}</button><h2>${t}</h2></div>`;
  const nota = (r) => `<span class="nota">${ic('estrela')} ${String(r.nota).replace('.', ',')}</span>`;
  const kmTxt = (r) => `${dist(r).toFixed(1).replace('.', ',')} km`;
  const vazio = (t) => `<div class="card cinza">${t}</div>`;
  const gostosVisiveis = (id) => M.persona(id).gostos.map((g, i) => [g, i]).filter(([, i]) => !(S.ocultos[id] || []).includes(i));
  const comVoto = (id) => ({ ...M.persona(id), ...S.votos[id], gostos: gostosVisiveis(id).map(([g]) => g) });
  const grupoVotado = () => S.grupo.filter((id) => S.votos[id]).map(comVoto);
  const cuponsDe = () => [...new Set([...CUPONS, ...(S.cupons[S.eu] || [])])];
  const cupomDe = (id) => cuponsDe().includes(id);
  const iniciais = (r) => r.nome.split(' ').filter((x) => /^[A-Z]/.test(x)).map((x) => x[0]).join('').slice(0, 2);
  const dist = (r) => M.km(D.BAIRROS[eu().bairro], r.pos) * 1.2;
  const listaNomes = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0]);
  const tetoTxt = (v) => D.TETOS.find(([x]) => x === v)?.[1] || `Até R$ ${v}`;
  const contaReserva = () => {
    const v = S.reserva, e = Object.fromEntries(v.grupo.map((p) => [p.id, { ...v.plano.pessoas[p.id], extra: v.porcao ? v.plano.porcao : null }]));
    return M.custear(M.restaurante(v.id), e);
  };
  const restante = () => { const s = Math.max(0, Math.round((S.reserva.fim - Date.now()) / 1000)); return [s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':'); };

  function cardCasa(r, comCupom) {
    return `<div class="card cardr"><button class="bloco" data-a="abrir" data-v="${r.id}">${foto(r, `<span class="benef">${r.beneficio}</span><span class="sobre"><span class="logo">${iniciais(r)}</span><b>${r.nome}</b></span>`)}<span class="corpo"><span class="lin entre"><span class="p2">${r.bairro} · ${kmTxt(r)}</span>${nota(r)}</span><span class="p2">${r.faixa} · A partir de ${R(M.aPartirDe(r))}/pessoa</span><span class="chips"><span class="selo c">Totem check-in ativo</span>${r.tags.includes('vr') ? '<span class="selo c">Aceita VR</span>' : ''}${r.tags.includes('clube') ? '<span class="selo r">Clube</span>' : ''}</span></span></button>${comCupom && !cupomDe(r.id) ? `<div class="corpo" style="padding-top:0">${bt('cupom', 'Pegar cupom grátis', 'sec', `data-v="${r.id}"`)}</div>` : ''}</div>`;
  }
  // Opções de troca do pedido aberto, com a conta da mesa refeita.
  const opcoes = (campo) => {
    const v = S.reserva, esc = Object.fromEntries(v.grupo.map((p) => [p.id, { ...v.plano.pessoas[p.id], extra: v.porcao ? v.plano.porcao : null }]));
    return M.opcoesTroca(M.restaurante(v.id), v.grupo, esc, S.aba, campo, S.eu);
  };
  const folhaTroca = (campo, titulo) => {
    const e = S.reserva.plano.pessoas[S.aba], sug = (e.sugestao || e)[campo], meu = S.aba === S.eu;
    return `<h2>${titulo}</h2><p class="p2">${meu ? 'Só aparece o que você pode comer e beber.' : `Só aparece o que serve pra ${M.persona(S.aba).curto}.`}</p><div class="trocas">${opcoes(campo).map((o) => `<button class="card bloco ${o.item.id === e[campo] ? 'on' : ''}" data-a="trocar" data-v="${campo}:${o.item.id}" aria-pressed="${o.item.id === e[campo]}" ${o.trava ? 'disabled' : ''}>${linhaItem(o.item)}<span class="p2">${o.trava ? 'Não cabe no bolso da mesa' : `Total ${meu ? 'seu' : `de ${M.persona(S.aba).curto}`}: <b>${R(o.valor)}</b>${meu && o.passa ? ' · passa do seu teto' : ''}`}${o.item.id === sug ? ' · sugestão' : ''}</span></button>`).join('')}</div>`;
  };
  const FILTROS_HUB = { clube: ['Clube iFood', (r) => r.tags.includes('clube')], vr: ['Aceita VR', (r) => r.tags.includes('vr')], ate60: ['Até R$ 60/pessoa', (r) => M.aPartirDe(r) <= 6000], musica: ['Música ao vivo', (r) => r.tags.includes('musica')] };
  const ORDENS = { km: ['Mais perto', (r) => dist(r)], nota: ['Melhor nota', (r) => -r.nota], preco: ['Menor preço', (r) => M.aPartirDe(r)] };
  const linhaItem = (i, casa) => `<div class="item"><div class="cresce"><b>${i.nome}</b><p class="p2">${casa ? `${casa.nome} · ` : ''}${i.desc}</p><span class="chips">${i.dobro ? '<span class="selo">Em dobro</span>' : ''}${i.tags.filter((t) => !(i.tags.includes('vegano') && ['vegetariano', 'sem-lactose'].includes(t))).map((t) => `<span class="selo c">${D.DIETAS[t]}</span>`).join('')}</span></div><b class="preco">${R(i.preco)}</b></div>`;

  function resultadoBusca() {
    const { casas, pratos } = M.buscar(S.busca), f = S.q;
    const ok = (r) => (!f.faixa || r.faixa === f.faixa) && (!f.tag || r.tags.includes(f.tag));
    const cs = casas.filter(ok), ps = pratos.filter((i) => ok(i.casa));
    return `${cs.length ? `<h2>Restaurantes (${cs.length})</h2>${cs.map((r) => cardCasa(r)).join('')}` : ''}${ps.length ? `<h2>Pratos (${ps.length})</h2><div class="card">${ps.map((i) => `<button class="bloco" data-a="abrir" data-v="${i.casa.id}">${linhaItem(i, i.casa)}</button>`).join('')}</div>` : ''}${!cs.length && !ps.length ? vazio('Não achamos nada. Tenta "vegano", "ramen" ou "pizza".') : ''}`;
  }

  // ---------- Telas ----------
  const T = {
    home: () => `
      <div class="lin entre"><button data-a="folha" data-v="endereco"><b>R. Fictícia, 840 - ${eu().bairro}</b> ${ic('baixo')}</button><button class="sino" data-a="folha" data-v="sino" aria-label="Notificações">${ic('sino')}</button></div>
      <button class="busca falsa" data-a="nav" data-v="busca">${ic('busca')}<span>Buscar em todo o iFood</span></button>
      <div class="grade">${[['talher', 'Restaurantes', 'nav', 'busca'], ['cesta', 'Mercados'], ['estrela', 'Clube iFood', 'clube', ''], ['taca', 'Comer Fora', 'ir', 'hub'], ['cruz', 'Farmácias'], ['garrafa', 'Bebidas'], ['pata', 'Pet'], ['sacola', 'Shopping']].map(([i, n, a, v]) => `<button data-a="${a || 'loja'}" data-v="${v ?? n}">${v === 'hub' ? '<span class="novo">NOVO · EM GRUPO</span>' : ''}${ic(i)}${n}</button>`).join('')}</div>
      <div class="chips rola banners"><button class="hero" data-a="ir" data-v="hub"><b>Rolê em grupo, sem novela</b><p>Junta de 2 a 10 pessoas e come em dobro no salão</p><span>Montar o rolê</span></button><button class="hero" data-a="ir" data-v="perfil"><b>Cupom parado não mata a fome</b><p>Você tem ${cuponsDe().length} do Comer Fora pra usar</p><span>Ver cupons</span></button></div>
      <h2>Famosos no iFood</h2><div class="chips rola">${D.RESTAURANTES.map((r) => `<button class="famoso" data-a="abrir" data-v="${r.id}">${foto(r)}${r.nome.split(' ').slice(0, 2).join(' ').replace(/ [&do]+$/, '')}</button>`).join('')}</div>
      <h2>Peça de novo</h2><div class="chips rola">${eu().pedidos.map(([n, v], i) => `<button class="card peca" data-a="repetir" data-v="${i}"><b>${n}</b><span class="p2">${R(v)}</span></button>`).join('')}</div>
      <h2>Lojas</h2><div>${[...D.RESTAURANTES].sort((a, b) => dist(a) - dist(b)).map((r) => `<button class="loja" data-a="abrir" data-v="${r.id}">${foto(r)}<span><b>${r.nome}</b><span class="p2">${nota(r)} · ${r.tipo} · ${kmTxt(r)}</span><span class="p2">${20 + Math.round(dist(r) * 4)} min · ${eu().clube ? '<span class="verdet">Entrega grátis no Clube</span>' : R(499 + Math.round(dist(r)) * 100)}</span></span></button>`).join('')}</div>`,

    loja: () => { const total = S.sacola.reduce((s, [, v]) => s + v, 0); return `${topo(S.loja)}<p class="p2">Entrega simulada em ${eu().bairro}</p><div class="card">${D.LOJAS[S.loja].map(([n, v], i) => `<div class="item"><div class="cresce"><b>${n}</b><p class="p2">${R(v)}</p></div><button class="chip" data-a="sacola" data-v="${i}">Adicionar</button></div>`).join('')}</div>${bt('pedir', S.sacola.length ? `Pedir ${S.sacola.length} ${S.sacola.length > 1 ? 'itens' : 'item'} · ${R(total)}` : 'Sacola vazia', '', S.sacola.length ? '' : 'disabled')}`; },

    busca: () => `<h1>Busca</h1><div class="busca">${ic('busca')}<input id="busca" data-i="busca" value="${esc(S.busca)}" placeholder="Restaurante, prato ou dieta" aria-label="Buscar"></div>
      <div class="chips rola">${['vegano', 'sem glúten', 'ramen', 'pizza', 'tacos'].map((t) => chip('termo', t, t, S.busca === t)).join('')}</div>
      <div class="chips rola">${['$', '$$', '$$$'].map((x) => chip('q.faixa', x, x, S.q.faixa === x)).join('')}${['vr', 'clube', 'kids', 'certificada', 'musica', 'pet'].map((x) => chip('q.tag', x, D.TAGS[x], S.q.tag === x)).join('')}</div><div id="lista" class="pilha">${resultadoBusca()}</div>`,

    hub: () => {
      const l = D.RESTAURANTES.filter((r) => S.hub.every((f) => FILTROS_HUB[f][1](r))).sort((a, b) => ORDENS[S.ordem][1](a) - ORDENS[S.ordem][1](b));
      return `${topo('Comer Fora')}<p class="p2">${ic('mapa')} ${eu().bairro}, São Paulo</p><div class="chips">${chip('ir', 'perfil', `Meus cupons (${cuponsDe().length})`)}<button class="chip verde" data-a="nav" data-v="pedidos">Salão e reservas</button></div>
      <div class="destaque"><h2>Bora marcar esse rolê?</h2><p>Cada um diz quanto topa gastar e o que não come. A gente acha a mesa.</p><span class="avs">${S.grupo.map(av).join('')}</span>${bt('ir', 'Montar o rolê', 'branco', 'data-v="ocasiao"')}${S.ocasiao ? '<button class="sublinha" data-a="ir" data-v="grupo">Voltar pra mesa que já tá aberta</button>' : ''}</div>
      <div class="chips rola"><button class="chip" data-a="ordem">Ordenar: ${ORDENS[S.ordem][0]} ${ic('baixo')}</button>${Object.entries(FILTROS_HUB).map(([k, [n]]) => chip('hubf', k, n, S.hub.includes(k))).join('')}</div>${l.map((r) => cardCasa(r, true)).join('') || vazio('Com esses filtros não sobrou ninguém. Tira um?')}`;
    },

    casa: () => {
      const r = M.restaurante(S.casa), itens = r.cardapio.filter((i) => !S.dieta || i.tags.includes(S.dieta));
      return `<div class="capa"><button data-a="voltar" aria-label="Voltar">${ic('voltar')}</button>${foto(r)}</div><h1>${r.nome}</h1><p class="p2">${nota(r)} · ${r.tipo} · ${r.faixa} · ${r.bairro} · ${kmTxt(r)}</p><div class="chips">${r.tags.map((t) => `<span class="selo c">${D.TAGS[t]}</span>`).join('')}</div>
      <div class="card cverde"><span class="selo">Comer Fora</span><h3>${r.beneficio}</h3><p class="p2">${r.regra} Horário mais tranquilo: ${r.vazio}.</p></div>
      ${bt('montarAqui', 'Quero levar a galera aqui')}${bt('cupom', cupomDe(r.id) ? `${ic('check')} Cupom na mão` : 'Pegar cupom grátis', 'sec', `data-v="${r.id}"`)}
      <h2>Cardápio</h2><div class="chips rola">${['vegano', 'vegetariano', 'sem-gluten', 'sem-lactose', 'sem-alcool'].map((d) => chip('dieta', d, D.DIETAS[d], S.dieta === d)).join('')}</div>
      ${['Entradas', 'Principais', 'Bebidas', 'Sobremesas'].map((c) => { const l = itens.filter((i) => i.cat === c); return l.length ? `<h3>${c}</h3><div class="card">${l.map((i) => linhaItem(i)).join('')}</div>` : ''; }).join('')}${itens.length ? '' : vazio('Nada com esse filtro por aqui.')}${r.tags.includes('certificada') ? '' : '<p class="mini">Itens sem glúten desta casa dividem a cozinha com farinha. Se você é celíaco, vai nas casas com preparo separado.</p>'}`;
    },

    ocasiao: () => `${topo('Qual é a boa?')}${passo(1)}${S.preferida ? `<p class="p2">Sua torcida: ${M.restaurante(S.preferida).nome}</p>` : ''}
      <div class="duas">${Object.entries(D.OCASIOES).map(([k, [n, d]]) => `<button class="cena ${S.ocasiao === k ? 'on' : ''}" data-a="ocasiao" data-v="${k}" aria-pressed="${S.ocasiao === k}">${arte(k)}<span><b>${n}</b><small>${d}</small></span></button>`).join('')}</div>`,

    grupo: () => {
      if (S.gerando === 'top') return `${topo('Negociando com a galera')}<div class="card cinza"><h3>Calma que já sai</h3>${filtros(S.filtros)}</div><div class="esq"></div><div class="esq"></div>`;
      const n = S.grupo.length, falta = S.grupo.filter((id) => !S.votos[id]).length, meu = S.votos[S.eu], amigos = S.grupo.filter((id) => id !== S.eu);
      return `${topo(D.OCASIOES[S.ocasiao][0])}${passo(2)}
      <div class="card"><div class="lin">${av(S.eu)}<div class="cresce"><b>${eu().curto} (você)</b><p class="mini">Já veio dos seus últimos pedidos</p></div><button class="chip" data-a="votarComo" data-v="${S.eu}">Editar</button></div><div class="chips"><span class="selo c">${tetoTxt(meu.teto)}</span>${selosRestr(meu.restr)}${(meu.estilos || []).map((k) => `<span class="selo c">${D.ESTILOS[k][0]}</span>`).join('')}</div></div>
      <div class="lin entre"><div><h3>Mesa pra quantos?</h3><p class="mini">De 2 a 10 pessoas</p></div><div class="lin passoN"><button data-a="tamanho" data-v="-1" aria-label="Tirar uma pessoa" ${n <= 2 ? 'disabled' : ''}>−</button><b>${n}</b><button data-a="tamanho" data-v="1" aria-label="Chamar mais uma pessoa" ${n >= 10 ? 'disabled' : ''}>+</button></div></div>
      ${S.convite ? `<div class="card">${amigos.map((id) => { const v = S.votos[id]; return `<div class="lin entra">${av(id)}<div class="cresce"><b>${M.persona(id).curto}</b>${v ? `<div class="chips">${selosRestr(v.restr)}</div>` : '<p class="mini">Visualizou e não respondeu</p>'}</div>${v ? `<span class="selo">${ic('check')} Orçamento ok</span>` : ''}</div>`; }).join('')}</div>` : `<div class="lin"><span class="avs cresce">${amigos.map(av).join('')}</span><button class="chip" data-a="folha" data-v="amigos">Trocar a galera</button></div>`}
      ${S.convite ? `${bt('gerar', falta ? `Falta${falta > 1 ? 'm' : ''} ${falta} resposta${falta > 1 ? 's' : ''}` : 'Achar nosso lugar', '', falta ? 'disabled' : '')}${bt('folha', 'Trocar a galera', 'neutro', 'data-v="amigos"')}` : bt('convidar', 'Mandar o link pra galera')}`;
    },

    convidado: () => {
      const v = S.rascunho, p = M.persona(S.quem), dono = S.quem === S.eu, tetos = D.TETOS.some(([x]) => x === p.teto) ? D.TETOS : [[p.teto, `Até R$ ${p.teto}`], ...D.TETOS];
      return `${dono ? topo('Do seu jeito') : `<div class="url">${LINK}</div><p class="p2">Abre no navegador. Sem login, sem baixar nada</p><h1>${p.curto}, ${eu().curto} te chamou: ${D.OCASIOES[S.ocasiao][0]}</h1>`}
      <h3>Até quanto rola hoje?</h3><div class="duas">${[...tetos].sort((a, b) => a[0] - b[0]).map(([x, n]) => chip('teto', x, n, v.teto === x)).join('')}</div><p class="mini">Só você vê esse valor.</p>
      <h3>Não abro mão de</h3><div class="chips">${Object.entries(D.RESTRICOES).map(([k, n]) => chip('restr', k, n, v.restr.includes(k))).join('')}</div>
      <h3>Tá com vontade de quê? (opcional)</h3><div class="chips rola">${Object.entries(D.ESTILOS).map(([k, [n]]) => chip('estilo', k, n, (v.estilos || []).includes(k))).join('')}</div>${bt('votar', dono ? 'Salvar' : 'Fechou, tô dentro')}`;
    },
    convidadoOk: () => { const prox = S.grupo.find((id) => !S.votos[id]); return `<div class="url">${LINK}</div><div class="card cverde festa"><h1>Anotado, ${M.persona(S.quem).curto}!</h1><p>Quando todo mundo responder, a gente mostra onde cabe a galera inteira.</p></div>${prox ? bt('votarComo', `Abrir o link como ${M.persona(prox).curto}`, 'sec', `data-v="${prox}"`) : ''}${bt('ir', 'Ver a mesa', '', 'data-v="grupo"')}`; },

    top3: () => {
      const { top, outras, fora } = S.res, f = S.preferida && M.restaurante(S.preferida), bloq = f && fora.find((x) => x.id === f.id);
      const explica = fora.length ? `<div class="card cinza"><h3>Por que ${fora.length === 1 ? '1 casa ficou' : `${fora.length} casas ficaram`} de fora</h3>${fora.map((x) => `<div><b>${M.restaurante(x.id).nome}</b><p class="p2">${x.motivos.join('; ')}</p></div>`).join('')}</div>` : '';
      const pref = !f ? '' : bloq ? `<div class="card cverm"><b>${f.nome} não serve para este grupo:</b> ${bloq.motivos.join('; ')}.</div>` : outras.includes(f.id) ? `<div class="card cinza"><b>${f.nome} também serve para todos</b>, só não entrou no Top 3.${bt('reservar', 'Quero esse mesmo assim', 'sec', `data-v="${f.id}"`)}</div>` : '';
      if (!top.length) {
        const s = S.saidas;
        return `${topo('Deu ruim, mas tem jeito')}<div class="card cverm"><b>${s.gargalo === 'orcamento' ? 'Travou no preço.' : 'Travou na lista de exigências.'}</b><p>Restrição alimentar e bolso dos outros a gente não negocia.</p></div>
          ${s.vetos.length || s.chamar.length ? '<h3>Isso aqui resolve</h3>' : ''}${s.vetos.map((x) => bt('abrirMao', `Abrir mão de "${D.RESTRICOES[x]}"`, '', `data-v="${x}"`)).join('')}${s.chamar.map((id) => bt('amigo', `Chamar ${M.persona(id).curto} e fechar um par em dobro`, 'sec', `data-v="${id}"`)).join('')}
          ${s.precos.length ? `<div class="card cinza"><h3>Bateu na trave</h3>${s.precos.map((x) => `<div class="lin entre"><span>${M.restaurante(x.id).nome}</span><b class="preco">${R(x.media)}/pessoa</b></div>`).join('')}</div>` : ''}${pref}${explica}${bt('votarComo', 'Mudar minha resposta', 'neutro', `data-v="${S.eu}"`)}`;
      }
      return `${topo('Deu match!')}${passo(3)}<div class="card cinza">${top.length === 1 ? 'Achamos 1 lugar' : `Separamos ${top.length} lugares`} em ${listaNomes([...new Set(top.map((x) => M.restaurante(x.id).bairro))])}. As ${top[0].n} pessoas comem e ninguém estoura o bolso.</div>${pref}
      ${top.map((x, i) => { const r = M.restaurante(x.id), c = x.conta, s = x.parada; return `<div class="card cardr">${foto(r, `<span class="benef v">${x.match}% match do grupo</span><span class="sobre"><span class="logo">${i + 1}º</span><b>${r.nome}</b></span>`)}<div class="corpo"><p class="p2">${nota(r)} · ${r.bairro} · em média ${x.kmMedio.toFixed(1).replace('.', ',')} km de cada um</p><div class="chips"><span class="selo">Cupom em dobro ativo</span><span class="selo">${ic('check')} Atende a todas as restrições</span></div>
        <p>${esc(S.textos.motivos[x.id])}</p>${S.textos.modo === 'ia' ? `<span class="selo ia">${ic('brilho')} Escrito pela IA</span>` : ''}
        <div class="card cverde"><div class="lin entre"><h3>Sai com quanto?</h3><span class="selo c">Calculado por código</span></div><table><tr><td>${x.n} pratos e ${x.n} bebidas</td><td>${R(c.cheio)}</td></tr>${c.desconto ? `<tr><td>${r.beneficio}</td><td>- ${R(c.desconto)}</td></tr>` : ''}<tr><td>Serviço de 10%</td><td>${R(c.servico)}</td></tr><tr class="tot"><td>Conta base da mesa</td><td>${R(c.total)}</td></tr></table><div class="valor"><span class="p2">A partir de </span>${R(c.media)}<span class="p2"> por pessoa</span></div>${c.economia ? `<b class="verdet">${R(c.economia)} a menos pra cada um</b>` : ''}<p class="mini">Com o prato e a bebida mais em conta. Quem pedir algo a mais paga a mais, dentro do próprio teto.</p></div>
        ${s ? `<div class="card cinza"><h3>Parada 2: ${M.restaurante(s.casa).nome}</h3><p class="p2">A ${String(s.km).replace('.', ',')} km, para ${M.item(M.restaurante(s.casa), Object.values(s.itens)[0]).cat === 'Sobremesas' ? 'a sobremesa' : 'um drink'}. Mais ${R(s.media)} por pessoa, e ainda cabe pra todo mundo.</p></div>` : D.OCASIOES[S.ocasiao][4] ? '<p class="mini">Hoje sem parada 2: nenhuma por perto coube no bolso de todo mundo.</p>' : ''}
        ${bt('reservar', 'Fechou! Reservar a mesa', i ? 'sec' : '', `data-v="${r.id}"`)}${bt('abrir', 'Espiar o cardápio', 'neutro', `data-v="${r.id}"`)}</div></div>`; }).join('')}${explica}`;
    },

    voucher: () => {
      const v = S.reserva, r = M.restaurante(v.id), n = v.grupo.length;
      return `${topo('Mesa garantida')}<div class="ticket"><h2>${r.nome}</h2><p class="p2">Hoje, ${r.vazio.split(' ')[0]} · Mesa para ${n} · ${r.beneficio}</p><hr>${QR.svg(`${CODIGO} (prototipo, sem valor)`)}<div class="cod">${CODIGO}</div><p class="p2">Expira em <b id="tempo">${restante()}</b></p></div>
      ${v.parada ? `<p class="p2">Depois: ${M.restaurante(v.parada.casa).nome}. Já separamos esse valor do seu teto.</p>` : ''}
      ${v.check ? `<div class="validado">${ic('check')}<span><b>A galera chegou.</b> Em dobro liberado${v.crm ? ' e novidades do restaurante ativadas' : ''}.</span></div>${bt('ir', 'E aí, o que pedir?', '', 'data-v="concierge"')}` : `<div class="card"><span class="avs">${v.grupo.map((p) => av(p.id)).join('')}</span><label class="lin"><input type="checkbox" data-i="crm" ${v.crm ? 'checked' : ''}> Quero saber das novidades deste restaurante</label></div>${bt('checkin', `${ic('celular')} Simular check-in no totem`, 'pulsa')}`}`;
    },

    concierge: () => {
      const v = S.reserva, r = M.restaurante(v.id);
      if (!v.plano) return `${topo('O que pedir?')}<p class="p2" role="status">Lendo o cardápio por vocês...</p><div class="esq"></div><div class="esq"></div>`;
      const c = contaReserva(), ordem = [...v.grupo].sort((a, b) => (b.id === S.eu) - (a.id === S.eu)), nomes = (ids) => listaNomes(ids.map((id) => M.persona(id).curto));
      const cab = `${topo('O que pedir?')}<p class="p2">${r.nome}</p><div class="chips rola">${ordem.map((p) => `<button class="chip pil ${S.aba === p.id ? 'on' : ''}" data-a="aba" data-v="${p.id}" aria-pressed="${S.aba === p.id}">${av(p.id)}${p.curto}</button>`).join('')}${chip('aba', 'mesa', 'Pares da mesa', S.aba === 'mesa')}</div>`;
      const pe = `<p class="mini">Isso é uma sugestão. O pedido é com o garçom.</p>${bt('ir', v.fechada ? 'Ver a conta' : 'Ver quanto dá pra cada um', '', 'data-v="conta"')}`, p = v.grupo.find((x) => x.id === S.aba);
      if (!p) {
        const u = (x) => `${x.nome} <span class="p2">(${nomes(x.quem)})</span>`;
        return `${cab}${c.pares.length ? c.pares.map(([a, b]) => `<div class="card"><div class="lin entre"><span>${u(a)}</span><b class="preco">${R(a.preco)}</b></div><div class="lin entre"><span>${u(b)}</span><span class="selo">Grátis</span></div></div>`).join('') : vazio('Nenhum par com os pratos escolhidos.')}${c.semPar.map((x) => `<p class="mini">${x.nome} (${nomes(x.quem)}) ficou sem par. O desconto é dividido entre todos que pediram item em dobro.</p>`).join('')}
        <div class="card cverde"><table><tr><td>Sem desconto</td><td>${R(c.cheio)}</td></tr><tr><td>Em dobro</td><td>- ${R(c.desconto)}</td></tr><tr><td>Serviço de 10%</td><td>${R(c.servico)}</td></tr><tr class="tot"><td>Total previsto da mesa</td><td>${R(c.total)}</td></tr></table></div>${pe}`;
      }
      const e = v.plano.pessoas[p.id], i = (id) => M.item(r, id), par = c.pares.find((x) => x.some((y) => y.quem.includes(p.id) && y.item === e.principal));
      const junto = par ? [...new Set(par.flatMap((y) => y.quem))].filter((id) => id !== p.id) : [], teto = v.tetos[p.id], meu = p.id === S.eu;
      const passou = meu && M.excesso(c, [p]) > 0, rotulo = (k, t) => (e.sugestao && e.sugestao[k] !== e[k] ? (meu ? 'Você escolheu' : `${p.curto} escolheu`) : t);
      const troca = (k, t) => (v.fechada ? '' : bt('folha', t, 'neutro', `data-v="${k}"`));
      return `${cab}<div class="card">${e.origem === 'ia' ? `<span class="selo ia">${ic('brilho')} A IA sugere</span>` : `<span class="selo c">${rotulo('principal', 'A gente sugere')}</span>`}${linhaItem(i(e.principal))}${junto.length ? `<p class="selo">Faz par em dobro com ${nomes(junto)}</p>` : ''}${troca('principal', 'Trocar prato')}</div><div class="card"><span class="selo c">${rotulo('bebida', 'Pra acompanhar')}</span>${linhaItem(i(e.bebida))}${troca('bebida', 'Trocar bebida')}</div>
      ${v.plano.porcao ? `<div class="card"><span class="selo c">Pra beliscar junto</span>${linhaItem(i(v.plano.porcao))}<p class="mini">Todo mundo da mesa pode comer.${v.plano.porcaoCabe ? '' : ' Fica fora da conta de hoje: quem quiser, divide à parte.'}</p>${v.plano.porcaoCabe && !v.fechada ? bt('porcao', v.porcao ? 'Tirar da mesa' : 'Bota na mesa', 'neutro') : ''}</div>` : ''}
      <p>${esc(e.motivo)}${passou ? ` Passa do seu teto de R$ ${teto}${v.parada ? ', contando a parada 2' : ''}. Você que manda.` : meu && teto !== 999 ? ` Cabe no seu teto de R$ ${teto}.` : ''}</p>${e.origem === 'ia' ? `<span class="selo ia">${ic('brilho')} Escrito pela IA</span>` : ''}${p.restr.some((x) => ['sem-gluten', 'sem-lactose', 'vegano'].includes(x)) ? '<p class="mini">Alergia ou intolerância: confirme o preparo com a casa.</p>' : ''}
      <div class="card cverde"><p>Previsão pra ${p.curto}, com em dobro e serviço</p><div class="valor">${R(c.porPessoa[p.id])}</div></div>${pe}`;
    },

    conta: () => {
      const v = S.reserva, c = contaReserva(), r = M.restaurante(v.id), ids = v.grupo.map((p) => p.id), igual = M.ratear(c.total, ids.map(() => 1)), dentro = ids.includes(S.eu);
      return `${topo('Quanto dá pra cada um')}<p class="p2">A gente faz a divisão. O pagamento é direto na casa.</p><div class="chips">${chip('dividir', 'comanda', 'Cada um o seu', S.dividir === 'comanda')}${chip('dividir', 'igual', 'Rachar igual', S.dividir === 'igual')}</div>${S.dividir === 'igual' ? '<p class="mini">Rachar igual pode apertar o bolso de alguém.</p>' : ''}
      <div class="card"><table>${ids.map((id, i) => `<tr><td>${M.persona(id).curto}</td><td>${R(S.dividir === 'igual' ? igual[i] : c.porPessoa[id])}</td></tr>`).join('')}<tr class="tot"><td>${r.nome}, com serviço</td><td>${R(c.total)}</td></tr></table></div>${v.parada ? `<p class="p2">A parada 2 (${M.restaurante(v.parada.casa).nome}) é paga lá, cerca de ${R(v.parada.media)} por pessoa.</p>` : ''}
      ${dentro ? `<p class="p2">Você costuma pagar com ${eu().pagamento === 'VR/VA' ? 'VR/VA' : 'crédito'}${eu().vr ? (r.tags.includes('vr') ? '. Esta casa aceita VR.' : '. Esta casa não aceita VR, use outro meio.') : '.'}</p>` : ''}
      ${v.fechada ? `<div class="card cverm festa"><h2>Cashback guardado!</h2><p>As ${ids.length} pessoas da mesa já têm uma desculpa pra marcar o próximo.</p></div>${bt('nav', 'Ver meus pedidos', 'neutro', 'data-v="pedidos"')}${bt('ir', 'Marcar o próximo rolê', '', 'data-v="ocasiao"')}` : `<div class="card cverm"><h3>Gostou da sugestão?</h3>${bt('fechar$', 'Pegar cashback pra próxima')}<p class="mini">Simulação: nada é cobrado nem creditado.</p></div>`}`;
    },

    pedidos: () => {
      const v = S.reserva, vis = S.visitas.filter((x) => x.ids.includes(S.eu));
      return `<h1>Pedidos</h1>${v && !v.fechada ? `<div class="card cverm"><h3>Voucher ativo</h3><p>${M.restaurante(v.id).nome}, mesa para ${v.grupo.length}</p>${bt('ir', v.plano ? 'Voltar para a mesa' : 'Abrir voucher', '', `data-v="${v.plano ? 'concierge' : 'voucher'}"`)}</div>` : ''}
      <h2>Comer Fora</h2>${vis.length ? vis.map((x) => `<div class="card"><b>${M.restaurante(x.casa).nome}</b><p class="p2">Hoje · check-in com ${x.ids.length} pessoas · mesa de ${R(x.total)}</p></div>`).join('') : vazio('Nenhum rolê por aqui ainda. Bora resolver isso?')}
      <h2>Delivery</h2><p class="p2">${eu().n90} pedidos em 90 dias · ticket médio de R$ ${eu().ticket}</p><div class="card">${(S.entregas[S.eu] || []).map(([n, x]) => `<div class="item"><div class="cresce"><b>${esc(n)}</b><p class="p2">Agora · pedido simulado</p></div><b class="preco">${R(x)}</b></div>`).join('')}${eu().pedidos.map(([n, x, d], i) => `<div class="item"><div class="cresce"><b>${n}</b><p class="p2">Há ${d} dias · ${R(x)}</p></div><button class="chip" data-a="repetir" data-v="${i}">Pedir de novo</button></div>`).join('')}</div>`;
    },

    perfil: () => {
      const p = eu(), oc = S.ocultos[p.id] || [], cup = cuponsDe();
      return `<h1>Perfil</h1><div class="card lin">${av(p.id)}<div style="margin:0"><h3>${p.nome}, ${p.idade}</h3><p class="p2">${p.perfil} · ${p.bairro}</p></div></div>
      <div class="duas"><div class="card ${p.clube ? 'croxo' : 'cinza'}"><p>Clube iFood</p><b>${p.clube ? 'Ativo' : 'Não assina'}</b></div><div class="card cinza"><p>Cashback</p><b>${S.gift[p.id] ? 'Tem pra usar' : 'Ainda não tem'}</b></div></div><div class="card cinza"><p>Benefícios VR/VA</p><div class="valor">${p.vr ? R(p.vr) : 'Sem cartão'}</div><p class="p2">Pagamento preferido: ${p.pagamento}</p></div>
      <div class="card"><h2>Seu Taste Graph</h2><p class="p2">Seus últimos ${p.n90} pedidos contaram isso pra gente. Não quer que use? Toca pra desligar.</p><div class="chips">${p.gostos.map(([t], i) => chip('gosto', i, t, !oc.includes(i))).join('')}</div>${bt('privacidade', oc.length === p.gostos.length ? 'Voltar a usar meu histórico' : 'Não usar meu histórico (LGPD)', 'neutro')}</div>
      <h2>Meus cupons</h2>${cup.length ? cup.map((id) => `<button class="card bloco" data-a="abrir" data-v="${id}"><b>${M.restaurante(id).nome}</b><p class="p2">${M.restaurante(id).beneficio}</p></button>`).join('') : `${vazio('Resgate cupons grátis na aba Comer Fora.')}${bt('nav', 'Ver cupons', 'sec', 'data-v="hub"')}`}`;
    },

  };

  const passo = (n) => `<div class="passo" role="img" aria-label="Passo ${n} de 3">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}<span>Passo ${n} de 3</span></div>`;
  const selosRestr = (l) => l.map((r) => `<span class="selo v">${D.RESTRICOES[r]}</span>`).join('') || '<span class="selo c">Sem restrições</span>';
  const filtros = ({ passo: n, linhas }) => `<ul class="filtros">${linhas.map(([antes, depois], i) => `<li class="${i < n ? 'ok' : ''}">${ic(i < n ? 'check' : 'brilho')}<span>${i < n ? depois : antes}</span></li>`).join('')}</ul>`;
  const FOLHAS = {
    principal: () => folhaTroca('principal', 'Bora de quê?'), bebida: () => folhaTroca('bebida', 'E pra beber?'),
    amigos: () => `<h2>Quem vai? (${S.grupo.length} de 10)</h2><div class="duas">${D.PERSONAS.filter((p) => p.id !== S.eu).map((p) => { const on = S.grupo.includes(p.id); return `<button class="chip pil ${on ? 'on' : ''}" data-a="amigo" data-v="${p.id}" aria-pressed="${on}">${av(p.id)}${p.curto}</button>`; }).join('')}</div>`,
    endereco: () => `<h2>Endereço</h2><p>R. Fictícia, 840 - ${eu().bairro}. O endereço acompanha o perfil logado.</p>`,
    sino: () => `<h2>Notificações</h2><p>${S.reserva && !S.reserva.fechada ? `Sua mesa no ${M.restaurante(S.reserva.id).nome} está reservada.` : S.ocasiao ? `${Object.keys(S.votos).filter((id) => S.grupo.includes(id)).length} de ${S.grupo.length} pessoas já responderam.` : `Tem cupom em dobro perto de ${eu().bairro}.`}</p>`,
  };

  /** Os números da mesa só fazem sentido (e só aparecem) depois que todo mundo respondeu. */
  const respondida = () => S.convite && S.grupo.every((id) => S.votos[id]);
  function telemetria() {
    const g = S.grupo.map(comVoto), res = M.ranquear(g, S.ocasiao || 'niver');
    return { teto: Math.min(...g.map((p) => p.teto)), restr: M.restricoesDe(g), centro: M.centroide(g), servem: 8 - res.fora.length, veto: res.fora.filter((x) => x.tipo === 'restricao').length, bolso: res.fora.filter((x) => x.tipo === 'orcamento').length };
  }
  /** Decisão estruturada. Tetos individuais ficam de fora de propósito. */
  function raioX() {
    if (!respondida()) return { grupo: { pessoas: S.grupo.length, respostas: S.convite ? grupoVotado().length : 0 }, aviso: 'Os números da mesa aparecem quando todo mundo responder.' };
    const x = telemetria(), v = S.reserva, o = { grupo: { pessoas: S.grupo.length, respostas: grupoVotado().length, teto_seguro: x.teto === 999 ? null : x.teto, vetos: x.restr, centroide: x.centro }, filtros: { casas: 8, fora_por_veto: x.veto, fora_por_orcamento: x.bolso, servem: x.servem } };
    if (S.res) o.match = { ocasiao: S.ocasiao, origem_dos_textos: S.textos.modo === 'ia' ? 'llm' : 'regras', top: S.res.top.map((t) => ({ casa: t.id, match: t.match, pontos: t.pontos, por_pessoa: t.conta.media / 100, total: t.conta.total / 100, desconto: t.conta.desconto / 100, parada_2: t.parada?.casa || null })), fora: S.res.fora };
    if (v?.plano) { const r = M.restaurante(v.id), c = contaReserva(), n = (id) => (id ? M.item(r, id).nome : null); o.concierge = { casa: v.id, pedidos: v.grupo.map((p) => { const e = v.plano.pessoas[p.id]; return { pessoa: p.curto, historico_usado: p.gostos.map(([g]) => g), vetos: p.restr, prato: n(e.principal), bebida: n(e.bebida), origem: { ia: 'llm', pessoa: 'escolha_da_pessoa' }[e.origem] || 'regras', total: c.porPessoa[p.id] / 100 }; }), porcao_da_mesa: n(v.plano.porcao), pares_em_dobro: c.pares.map(([a, b]) => ({ paga: a.nome, gratis: b.nome, pessoas: [...a.quem, ...b.quem] })), total_mesa: c.total / 100 }; }
    return o;
  }

  globalThis.TELAS = { listaNomes, S, inicial, T, FOLHAS, eu, comVoto, grupoVotado, gostosVisiveis, contaReserva, restante, resultadoBusca, opcoes, respondida, telemetria, raioX, esc, av, ORDENS, bt, chip, foto, nota, linhaItem, filtros, selosRestr };
})();
