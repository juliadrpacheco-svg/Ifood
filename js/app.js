// Navegação do portal, painel guiado e ações do iPhone.
(() => {
  const D = globalThis.DADOS, M = globalThis.MOTOR, ic = globalThis.ic;
  const { S, inicial, T, FOLHAS, grupoVotado, gostosVisiveis, contaReserva, restante, resultadoBusca, opcoes, respondida, telemetria, raioX, av, ORDENS, selosRestr } = globalThis.TELAS;
  const { FLUXO, FALAS, GUIA, PASSOS } = globalThis.PORTAL;
  const $ = (s) => document.querySelector(s);
  let geracao = 0; // descarta respostas antigas quando algo mudou no meio do caminho

  // ---------- Dados guardados ----------
  // O rolê fica salvo neste navegador (localStorage), sem servidor. Navegador que bloqueia isso segue funcionando, só não lembra.
  const GAVETA = 'comer-fora-1', comecou = () => Boolean(S.ocasiao || S.visitas.length || S.reserva);
  const guardar = () => { try { localStorage.setItem(GAVETA, JSON.stringify(S)); } catch { /* sem espaço ou bloqueado */ } };
  function recuperar() {
    try {
      const v = JSON.parse(localStorage.getItem(GAVETA));
      if (!v) return;
      Object.assign(S, v, { gerando: '', folha: null });
      if (S.reserva) { S.reserva.pedindo = false; if (S.reserva.fim < Date.now()) S.reserva.fim = Date.now() + 2 * 3600e3; } // voucher de demonstração não vence entre um ensaio e outro
      completar(); // a página fechou enquanto a galera respondia
      desenhar();
      if (S.reserva?.check && !S.reserva.plano) montarPlano(); // a página fechou enquanto a IA respondia
    } catch { A.reiniciar(); } // dado antigo ou quebrado: começa do zero
  }

  // ---------- Desenho ----------
  const visao = () => (S.tela === 'convidadoOk' || (S.tela === 'convidado' && S.quem !== S.eu) ? 'convidado' : 'cliente');
  const titulo = (p) => `<b>${p.nome}</b><small>${p.idade} anos · ${p.perfil}</small>`;
  function personas() {
    $('#personas').innerHTML = D.PERSONAS.map((p) => `<button class="persona" data-a="persona" data-v="${p.id}"><span class="lin">${av(p.id)}<span>${titulo(p)}</span></span><q>“${FALAS[p.id]}”</q><span>${p.bairro} · pede ${p.gostos.slice(0, 2).map(([g]) => g.toLowerCase()).join(' e ')}</span><span class="chips">${p.clube ? '<i class="selo r">Clube iFood</i>' : ''}${p.vr ? '<i class="selo c">VR</i>' : ''}${selosRestr(p.restr)}</span><em>Ser ${p.curto} →</em></button>`).join('');
    $('#continuar').innerHTML = comecou() ? `<a class="bt auto" href="#simular">Continuar o rolê de ${M.persona(S.eu).curto} →</a><p class="fonte">Ficou salvo neste navegador. Escolher outra pessoa começa do zero.</p>` : '';
  }
  let etapa = 0, modelo = 'julia';
  const lista = (l) => `<ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  function fluxo() {
    const f = FLUXO[etapa];
    $('#nos').innerHTML = FLUXO.map((x, i) => `<button data-a="etapa" data-v="${i}" aria-pressed="${i === etapa}"><i>${i + 1}</i><b>${x.titulo}</b><small>${x.tipo}</small><span class="papel ${x.comIa ? 'ia' : ''}">${x.comIa ? `${ic('brilho')} Código + IA` : 'Só código'}</span></button>`).join('');
    $('#detalhe').innerHTML = `<h2>${etapa + 1}. ${f.titulo}</h2><p class="ve"><b>O que a pessoa vê:</b> ${f.ve}</p>
      <div class="quem-faz"><h3><span class="papel">Código</span> O que ele decide</h3>${lista(f.codigo)}</div>
      ${f.comIa ? `<div class="quem-faz ia"><h3><span class="papel ia">${ic('brilho')} IA · Gemini</span> O que ela faz</h3>${lista(f.ia)}</div>` : `<div class="quem-faz fora"><h3><span class="papel">Sem IA</span> Por que ela não entra</h3><p>${f.semIa}</p></div>`}
      <div class="exemplo">${f.pessoa ? `<div class="chips"><span>Ver o exemplo de</span>${D.PERSONAS.map((p) => `<button data-a="modelo" data-v="${p.id}" aria-pressed="${p.id === modelo}">${p.curto}</button>`).join('')}</div>` : ''}${f.exemplo(modelo)}</div>
      <p><b>Se virar produto:</b> ${f.produto}</p><p><b>O que a gente ganha:</b> ${f.impacto}</p>`;
  }
  function painel() {
    const convidado = visao() === 'convidado', dono = M.persona(convidado ? S.quem : S.eu), chave = S.tela === 'top3' && !S.res.top.length ? 'impasse' : S.tela;
    const [n, tit, tese, onde, metrica] = GUIA[chave] || GUIA.outra;
    // Entra quando a última resposta chega e sai quando o lugar já foi escolhido.
    const x = ['grupo', 'top3'].includes(S.tela) && respondida() ? telemetria() : null;
    $('#visao').innerHTML = `Celular de <b>${dono.nome}</b>${convidado ? ', pelo link' : ', que organiza'}`;
    const amigos = S.grupo.filter((id) => id !== S.eu);
    $('#painel').innerHTML = `<ol class="passos">${PASSOS.map((p, i) => `<li class="${i + 1 === n ? 'on' : i + 1 < n ? 'ok' : ''}">${p}</li>`).join('')}</ol>
      <h2>${tit}</h2><p>${tese}</p><dl class="guia"><div><dt>Onde tocar</dt><dd>${onde}</dd></div><div><dt>O que isso move</dt><dd>${metrica}</dd></div></dl>
      ${S.tela === 'grupo' || convidado ? `<label class="lin liga"><input type="checkbox" data-i="auto" ${S.auto ? 'checked' : ''}> A galera responde na hora (milagre)</label><div class="amigos">${amigos.map((id) => { const v = S.votos[id], p = M.persona(id); return `<div>${av(id)}<span><b>${p.curto}</b><small>${v ? `${v.estilos?.length ? v.estilos.map((k) => D.ESTILOS[k][0]).join(', ') : p.gostos[0][0]} · respondeu` : S.convite ? 'Ainda não respondeu' : 'Esperando o link'}</small></span>${S.convite && !v ? `<button data-a="votarComo" data-v="${id}">Responder</button>` : ''}</div>`; }).join('')}</div>` : ''}
      ${x ? `<dl class="tele entra"><div><dt>Menor teto da mesa</dt><dd>${x.teto === 999 ? 'Livre' : `R$ ${x.teto}`}</dd></div><div><dt>Meio do caminho</dt><dd>${x.centro}</dd></div><div><dt>Lugares que servem</dt><dd>${x.servem} de 8</dd></div></dl>` : ''}
      <p class="ia"><b>IA:</b> <span id="ia" role="status">${IA[estadoIA]}</span></p>
      <div class="atalhos"><label>Eu sou <select data-i="eu">${D.PERSONAS.map((p) => `<option value="${p.id}" ${p.id === S.eu ? 'selected' : ''}>${p.nome}</option>`).join('')}</select></label><button data-a="verImpasse">Dar ruim de propósito</button><button data-a="persona" data-v="${S.eu}">Recomeçar</button></div>`;
    $('#json').textContent = JSON.stringify(raioX(), null, 2);
  }
  let ultima = '';
  function desenhar() {
    // Telas que dependem de algo que foi descartado voltam para um passo seguro.
    if (S.tela === 'top3' && !S.res) S.tela = 'grupo';
    if (['grupo', 'convidado', 'convidadoOk'].includes(S.tela) && !S.ocasiao) S.tela = 'ocasiao';
    if (S.tela === 'grupo') S.votos[S.eu] ||= padrao(S.eu);
    if (['voucher', 'concierge', 'conta'].includes(S.tela) && !S.reserva) S.tela = 'pedidos';
    if (S.tela === 'conta' && !S.reserva.plano) S.tela = 'voucher';
    const chave = S.tela + (S.tela === 'concierge' ? S.aba : S.tela === 'convidado' ? S.quem : ''), el = $('#tela');
    const y = chave === ultima ? el.scrollTop : 0, xs = [...el.querySelectorAll('.rola')].map((r) => r.scrollLeft), mesma = ultima.startsWith(S.tela);
    el.innerHTML = T[S.tela]();
    el.scrollTop = y;
    if (mesma) el.querySelectorAll('.rola').forEach((r, i) => { r.scrollLeft = xs[i] || 0; });
    ultima = chave;
    const pil = el.querySelector('.pil.on'); if (pil) pil.parentElement.scrollLeft = pil.offsetLeft - pil.parentElement.offsetLeft - 120;
    $('#nav').innerHTML = visao() === 'cliente' ? [['home', 'casa', 'Início'], ['busca', 'busca', 'Busca'], ['hub', 'taca', 'Comer Fora'], ['pedidos', 'pedidos', 'Pedidos'], ['perfil', 'perfil', 'Perfil']].map(([k, i, t]) => `<button class="${S.tela === k || (k === 'hub' && !['home', 'loja', 'busca', 'pedidos', 'perfil'].includes(S.tela)) || (k === 'home' && S.tela === 'loja') ? 'on' : ''}" data-a="nav" data-v="${k}">${ic(i)}${t}</button>`).join('') : '';
    $('#folha').className = S.folha ? 'on' : '';
    $('#folha').innerHTML = S.folha ? `<div class="sheet" role="dialog" aria-modal="true"><i class="alca"></i>${FOLHAS[S.folha]()}<button class="bt neutro" data-a="fechar">Fechar</button></div>` : '';
    painel(); guardar();
  }
  function ir(t) { S.folha = null; if (t !== S.tela) { S.hist.push(S.tela); S.tela = t; } desenhar(); }
  let tAviso;
  function aviso(t) { const a = $('#aviso'); a.textContent = t; a.className = 'on'; clearTimeout(tAviso); tAviso = setTimeout(() => { a.className = ''; }, 2200); }
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  setInterval(() => { const t = $('#tempo'); if (t && S.reserva) t.textContent = restante(); }, 1000);

  // ---------- Fluxo ----------
  // Última resposta da IA, para o painel mostrar se a conexão está de pé.
  const IA = { espera: 'Ainda não foi chamada. Ela entra na hora de achar o lugar.', ia: 'Ligada. A última resposta veio do Gemini.', 'sem-chave': 'Desligada: falta a chave. Os textos vêm de regras.', limite: 'Chegou no limite do dia. Os textos vêm de regras.', falha: 'O Gemini não respondeu como devia. Os textos vêm de regras.', arquivo: 'Desligada: o site foi aberto direto do arquivo. Use o iniciar.cmd.', rede: 'Sem contato com o servidor. Os textos vêm de regras.' };
  let estadoIA = 'espera';
  async function pedirIA(corpo) {
    const r = await chamarServidor(corpo);
    estadoIA = r.modo === 'ia' ? 'ia' : r.porque;
    if ($('#ia')) $('#ia').textContent = IA[estadoIA];
    return r;
  }
  async function chamarServidor(corpo) {
    if (location.protocol === 'file:') return { modo: 'exemplo', porque: 'arquivo' };
    try {
      const r = await fetch('api/ia', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(14000) });
      return r.ok ? await r.json() : { modo: 'exemplo', porque: 'rede' };
    } catch { return { modo: 'exemplo', porque: 'rede' }; }
  }
  const padrao = (id) => { const p = M.persona(id); return { teto: p.teto, restr: [...p.restr], estilos: [] }; };
  function mudou() { geracao++; S.gerando = ''; S.res = null; completar(); } // grupo, voto ou gosto novo invalida o match
  const completar = () => { if (S.convite && S.auto) for (const id of S.grupo) S.votos[id] ||= padrao(id); };
  function calcular() {
    const g = grupoVotado();
    S.res = M.ranquear(g, S.ocasiao);
    S.saidas = S.res.top.length ? null : M.impasse(g, S.ocasiao);
    S.textos = { modo: 'exemplo', motivos: Object.fromEntries(S.res.top.map((t) => [t.id, M.motivoMatch(t, g)])) };
  }
  async function gerarTop() {
    const g = ++geracao;
    calcular();
    const x = telemetria(), top = S.res.top.map((t) => t.id);
    S.filtros = { passo: 0, linhas: [['Vendo quem não come o quê', `Restrições: ${x.veto} de 8 ${x.veto === 1 ? 'lugar saiu' : 'lugares saíram'}`], ['Fazendo conta em silêncio', `Orçamento: ${x.bolso} ${x.bolso === 1 ? 'lugar saiu' : 'lugares saíram'}`], ['Achando o meio do caminho', `Meio do caminho: ${x.centro}`]] };
    S.gerando = 'top'; ir('grupo');
    const ia = top.length ? pedirIA({ tipo: 'match', ids: top, restr: x.restr, ocasiao: S.ocasiao, pessoas: S.grupo.length }) : null;
    for (let i = 1; i <= 3; i++) { await espera(450); if (g !== geracao) return; S.filtros.passo = i; if (S.tela === 'grupo') desenhar(); }
    const [r] = await Promise.all([ia, espera(350)]);
    if (g !== geracao) return;
    if (r?.modo === 'ia') S.textos = r;
    S.gerando = '';
    if (S.tela === 'grupo') ir('top3'); else desenhar();
  }
  function reservar(id) {
    const grupo = structuredClone(grupoVotado()), parada = S.res?.top.find((t) => t.id === id)?.parada || null;
    const tetos = Object.fromEntries(grupo.map((p) => [p.id, p.teto]));
    if (parada) for (const p of grupo) p.teto -= parada.custo[p.id] / 100; // o concierge não gasta o valor da segunda parada
    S.aba = S.eu; S.dividir = 'comanda';
    S.reserva = { id, grupo, tetos, parada, check: false, crm: false, fim: Date.now() + 2 * 3600e3, plano: null, porcao: false, fechada: false };
  }
  /** Ao completar o check-in: a IA sugere, o motor confere restrição e teto e completa o que faltar. */
  async function montarPlano() {
    const v = S.reserva;
    if (v.plano || v.pedindo) return;
    v.pedindo = true;
    const casa = M.restaurante(v.id);
    const indices = (p) => M.persona(p.id).gostos.map((g, i) => (p.gostos.some(([t]) => t === g[0]) ? i : -1)).filter((i) => i >= 0);
    const [r] = await Promise.all([pedirIA({ tipo: 'concierge', casa: v.id, pessoas: v.grupo.map((p) => ({ id: p.id, restr: p.restr, gostos: indices(p) })) }), espera(400)]);
    v.plano = M.concierge(casa, v.grupo, r.modo === 'ia' ? r.pessoas : {});
    if (v === S.reserva) desenhar();
  }
  function votarComo(id) { S.ocasiao ||= 'niver'; S.quem = id; S.rascunho = structuredClone(S.votos[id] || padrao(id)); ir('convidado'); }
  function mudarGrupo(id) {
    if (id === S.eu) return;
    if (S.grupo.includes(id)) { if (S.grupo.length <= 2) return aviso('Sozinho não vale. Mínimo de 2 na mesa.'); S.grupo = S.grupo.filter((x) => x !== id); } else S.grupo.push(id);
    mudou();
    if (S.tela === 'top3') S.tela = 'grupo';
    desenhar();
  }
  /** Os amigos entram um a um; se a sala mudar no meio, a entrada para. */
  async function convidar() {
    S.convite = true; aviso('Convite simulado. Nada foi enviado.'); desenhar();
    const g = geracao;
    if (S.auto) for (const id of [...S.grupo]) { if (S.votos[id]) continue; await espera(220); if (g !== geracao) return; S.votos[id] = padrao(id); if (S.tela === 'grupo') desenhar(); }
  }
  const alternar = (l, v) => { const i = l.indexOf(v); if (i < 0) l.push(v); else l.splice(i, 1); };
  const entrega = (nome, valor) => { (S.entregas[S.eu] ||= []).unshift([nome, valor]); aviso('Pedido simulado. Nada foi comprado.'); ir('pedidos'); };
  const trocar = (chave, v) => { S[chave] = S[chave] === v ? '' : v; desenhar(); };

  const A = {
    ir: (v) => ir(v),
    persona: (v) => { A.reiniciar(); S.eu = v; S.aba = v; S.grupo = [v, ...M.persona(v).turma]; desenhar(); if (location.hash !== '#simular') location.hash = 'simular'; },
    etapa: (v) => { etapa = Number(v); fluxo(); },
    modelo: (v) => { modelo = v; fluxo(); $(`#detalhe [data-v=${v}]`).focus(); },
    amigo: (v) => mudarGrupo(v),
    tamanho: (v) => mudarGrupo(v === '1' ? D.PERSONAS.find((p) => !S.grupo.includes(p.id)).id : S.grupo.filter((id) => id !== S.eu).at(-1)),
    convidar,
    abrirMao: (v) => { for (const id of S.grupo) S.votos[id].restr = S.votos[id].restr.filter((r) => r !== v); mudou(); gerarTop(); },
    // Espaço kids e VR: nenhuma das 8 casas tem os dois.
    verImpasse: () => { S.ocasiao = 'familia'; S.convite = true; S.grupo = [S.eu, ...D.PERSONAS.map((p) => p.id).filter((id) => id !== S.eu).slice(0, 3)]; S.votos = Object.fromEntries(S.grupo.map((id) => [id, padrao(id)])); S.votos[S.grupo[1]].restr.push('kids'); S.votos[S.grupo[2]].restr.push('vr'); mudou(); gerarTop(); },
    copiarConvite: async () => { const b = $('#copiar'); try { await navigator.clipboard.writeText(linkConvite); b.textContent = 'Link copiado!'; } catch { b.textContent = 'Não deu para copiar'; } setTimeout(() => { b.textContent = 'Copiar link'; }, 2000); },
    clube: () => { S.hub = ['clube']; ir('hub'); }, hubf: (v) => { alternar(S.hub, v); desenhar(); },
    ordem: () => { const o = Object.keys(ORDENS); S.ordem = o[(o.indexOf(S.ordem) + 1) % o.length]; desenhar(); },
    teto: (v) => { S.rascunho.teto = Number(v); desenhar(); }, estilo: (v) => { alternar((S.rascunho.estilos ||= []), v); desenhar(); },
    nav: (v) => { ir(v); if (v === 'busca') $('#busca').focus(); },
    voltar: () => { S.tela = S.hist.pop() || 'home'; desenhar(); },
    folha: (v) => { S.folha = v; desenhar(); }, fechar: () => { S.folha = null; desenhar(); },
    abrir: (v) => { S.casa = v; S.dieta = ''; ir('casa'); },
    dieta: (v) => trocar('dieta', v), termo: (v) => trocar('busca', v),
    loja: (v) => { S.loja = v; S.sacola = []; ir('loja'); },
    sacola: (v) => { S.sacola.push(D.LOJAS[S.loja][v]); desenhar(); },
    pedir: () => { const s = S.sacola; S.sacola = []; entrega(s.map(([n]) => n).join(', '), s.reduce((t, [, v]) => t + v, 0)); },
    repetir: (v) => { const [n, x] = M.persona(S.eu).pedidos[v]; entrega(n, x); },
    cupom: (v) => { const l = (S.cupons[S.eu] ||= []); if (!l.includes(v)) { l.push(v); aviso('Cupom guardado no seu perfil.'); } desenhar(); },
    montarAqui: () => { S.preferida = S.casa; ir('ocasiao'); },
    ocasiao: (v) => { if (v !== S.ocasiao) mudou(); S.ocasiao = v; ir('grupo'); },
    votarComo,
    restr: (v) => { alternar(S.rascunho.restr, v); desenhar(); },
    votar: () => { S.votos[S.quem] = S.rascunho; mudou(); ir(S.quem === S.eu ? 'grupo' : 'convidadoOk'); },
    gerar: gerarTop,
    reservar: (v) => { reservar(v); ir('voucher'); },
    checkin: () => { S.reserva.check = true; montarPlano(); desenhar(); $('#tela').scrollTop = 9999; },
    aba: (v) => { S.aba = v; desenhar(); },
    trocar: (v) => {
      const [campo, id] = v.split(':'), r = S.reserva, e = r.plano.pessoas[S.aba], o = opcoes(campo).find((x) => x.item.id === id);
      if (r.fechada || !o || o.trava) return;
      e.sugestao ||= { principal: e.principal, bebida: e.bebida, origem: e.origem, motivo: e.motivo };
      e[campo] = id;
      const igual = e.principal === e.sugestao.principal && e.bebida === e.sugestao.bebida;
      Object.assign(e, igual ? e.sugestao : { origem: 'pessoa', motivo: 'Trocado. A conta da mesa já foi refeita.' });
      // A porção só continua disponível se ainda couber para todos (quem já passou do próprio teto por escolha não trava a mesa).
      const casa = M.restaurante(r.id), conta = (extra) => M.custear(casa, Object.fromEntries(r.grupo.map((p) => [p.id, { ...r.plano.pessoas[p.id], extra }])));
      if (r.plano.porcao && !r.porcao) { const com = conta(r.plano.porcao), sem = conta(null); r.plano.porcaoCabe = r.grupo.every((p) => !M.excesso(com, [p]) || (p.id === S.eu && M.excesso(sem, [p]))); }
      S.folha = null; desenhar();
    },
    porcao: () => { if (S.reserva.fechada) return; S.reserva.porcao = !S.reserva.porcao; desenhar(); },
    dividir: (v) => { S.dividir = v; desenhar(); },
    fechar$: () => {
      const v = S.reserva, ids = v.grupo.map((p) => p.id);
      if (v.fechada) return;
      v.fechada = true; S.visitas.unshift({ casa: v.id, ids, total: contaReserva().total });
      for (const id of ids) S.gift[id] = (S.gift[id] || 0) + D.GIFTBACK;
      desenhar();
    },
    gosto: (v) => { alternar((S.ocultos[S.eu] ||= []), Number(v)); mudou(); desenhar(); },
    privacidade: () => { const t = M.persona(S.eu).gostos.map((_, i) => i); S.ocultos[S.eu] = gostosVisiveis(S.eu).length ? t : []; mudou(); desenhar(); },
    reiniciar: () => { geracao++; for (const k in S) delete S[k]; Object.assign(S, inicial()); ultima = ''; desenhar(); },
  };

  document.addEventListener('click', (e) => {
    if (e.target.id === 'folha') return A.fechar();
    const el = e.target.closest('[data-a]');
    if (!el || el.disabled) return;
    const { a, v } = el.dataset;
    if (a.startsWith('q.')) { const k = a.slice(2); S.q[k] = S.q[k] === v ? '' : v; return desenhar(); }
    A[a](v);
  });
  document.addEventListener('input', (e) => {
    const k = e.target.dataset.i, v = e.target.value;
    if (k === 'busca') { S.busca = v; $('#lista').innerHTML = resultadoBusca(); }
    if (k === 'crm') S.reserva.crm = e.target.checked;
    if (k === 'eu') A.persona(v);
    if (k === 'auto') { S.auto = e.target.checked; completar(); desenhar(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.folha) A.fechar(); });
  // O iPhone tem 393 x 852 px; só encolhe quando a janela não comporta.
  function caber() { $('#celular').style.zoom = Math.max(0.55, Math.min(1, (innerHeight - 158) / 874, (document.documentElement.clientWidth - 24) / 419)); }

  // ---------- Portal ----------
  const linkConvite = `${location.origin === 'null' ? 'file://' : location.origin}${location.pathname}?convite=julia-hh`;
  const local = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  function rota() {
    const h = location.hash.slice(1), v = ['fluxo', 'testar', 'simular'].includes(h) ? h : 'inicio';
    document.querySelectorAll('[data-view]').forEach((s) => { s.hidden = s.dataset.view !== v; });
    document.querySelectorAll('#cab nav a').forEach((x) => x.toggleAttribute('aria-current', x.hash.slice(1) === (h || 'inicio')));
    if (v === 'testar') personas();
    if (['faq', 'aovivo'].includes(h)) $(`#${h}`).scrollIntoView(); else scrollTo(0, 0);
  }
  if (globalThis.CONVITE.ativo) return globalThis.CONVITE.abrir(pedirIA);
  $('#qr').innerHTML = local ? '<p>O QR Code entra aqui assim que o site for publicado.</p>' : globalThis.QR.svg(linkConvite, 'QR Code do convite da Julia');
  $('#abrir').href = linkConvite;
  document.querySelectorAll('[data-ic]').forEach((e) => { e.innerHTML = ic(e.dataset.ic); });
  document.querySelectorAll('[data-arte]').forEach((e) => { e.innerHTML = arte(e.dataset.arte); });
  // Outra aba deste navegador avisa quando alguém entra na mesa. Um celular não consegue avisar: não há servidor guardando a sala.
  if (globalThis.BroadcastChannel) new BroadcastChannel('julia-hh').onmessage = ({ data }) => { $('#entrou').textContent = `${data.nome} chegou! Mesa de 11 fechada: ${data.casa}, a partir de ${data.preco} por pessoa.`; };
  addEventListener('resize', caber); addEventListener('hashchange', rota);
  caber(); recuperar(); personas(); fluxo(); desenhar(); rota();
})();
