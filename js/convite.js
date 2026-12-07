// Convite da Julia (?convite=julia-hh): tela cheia no celular de quem escaneia o QR Code.
// Nome e teto ficam só neste navegador. A IA recebe só a ocasião, o tamanho da mesa e os dados públicos da casa.
(() => {
  const D = globalThis.DADOS, M = globalThis.MOTOR, ic = globalThis.ic, R = M.reais;
  const { listaNomes, esc, av, foto, nota, linhaItem, filtros, selosRestr } = globalThis.TELAS;
  const REGIOES = { Pinheiros: 'Pinheiros / Faria Lima', Jardins: 'Paulista / Jardins', 'Vila Madalena': 'Vila Madalena', 'Itaim Bibi': 'Itaim Bibi', Consolação: 'Centro / Consolação' };
  const RESTR = ['vegetariano', 'vegano', 'sem-gluten', 'sem-lactose', 'sem-alcool'], VIBES = ['boteco', 'burger', 'mexicana', 'japones'];
  const E = { tela: 'convite', nome: '', teto: null, restr: [], vibe: '', regiao: 'Pinheiros', res: null, plano: null, motivo: '', cardapio: '', troca: '', carga: null, casa: null };
  let pedirIA, raiz;

  const bt = (a, t, cls = '', mais = '') => `<button class="bt ${cls}" data-c="${a}" ${mais}>${t}</button>`;
  const chip = (a, v, t, on) => `<button class="chip ${on ? 'on' : ''}" data-c="${a}" data-v="${v}" aria-pressed="${Boolean(on)}">${t}</button>`;
  const nome = () => esc(E.nome.trim());
  const mesa = () => [...D.PERSONAS, { id: 'voce', nome: E.nome, bairro: E.regiao, teto: E.teto, restr: E.restr, estilos: E.vibe ? [E.vibe] : [], gostos: [], ticket: Math.min(E.teto, 200) }];
  const cardapio = (r) => `<div class="card">${r.cardapio.map((i) => linhaItem(i)).join('')}</div>`;
  const pronto = () => E.nome.trim() && E.teto;

  const T = {
    convite: () => `<span class="selo">Hoje tem</span><h1>A Julia te chamou pro happy hour da firma!</h1>
      <div class="card"><div class="lin">${av('julia')}<div class="cresce"><b>${M.persona('julia').nome}</b><p class="mini">${M.persona('julia').perfil} · ${M.persona('julia').bairro} · Clube iFood</p></div></div><p class="balao">Gente, hoje sai! Já joguei a firma toda aqui. Diz quanto topa gastar e o que não come que o app acha o lugar. Sem enquete, prometo.</p></div>
      ${bt('entrar', 'Tô dentro')}<a class="quem" href="https://juliadrpacheco-svg.github.io/Portf-lio-/" target="_blank" rel="noopener">Quem é Julia? →</a>
      <div><b>10 de 11 já responderam. Adivinha quem falta.</b><div class="barra"><i style="width:91%"></i></div></div>
      <div class="card">${D.PERSONAS.map((p) => `<div class="lin">${av(p.id)}<div class="cresce"><b>${p.nome}</b><p class="mini">${p.id === 'julia' ? 'Organizadora' : p.perfil} · ${p.bairro}</p></div><div class="dir">${selosRestr(p.restr)}<p class="mini">${ic('check')} Respondeu</p></div></div>`).join('')}</div>`,

    resposta: () => `<h1>Agora é com você</h1><label>Como a galera te chama?<input class="campo" id="nome" maxlength="24" autocomplete="off" value="${esc(E.nome)}" placeholder="Seu nome"></label>
      <h3>Até quanto rola hoje?</h3><div class="duas">${D.TETOS.map(([v, t]) => chip('teto', v, t, E.teto === v)).join('')}</div><p class="mini">Só você vê esse valor.</p>
      <h3>Tem alguma restrição?</h3><div class="chips">${chip('nenhuma', '', 'Nada, como de tudo', !E.restr.length)}${RESTR.map((k) => chip('restr', k, D.RESTRICOES[k], E.restr.includes(k))).join('')}</div>
      <h3>Tá com vontade de quê?</h3><div class="chips">${VIBES.map((k) => chip('vibe', k, D.ESTILOS[k][0], E.vibe === k)).join('')}${chip('vibe', '', 'Tanto faz, só quero ir', !E.vibe)}</div>
      <h3>De onde você sai?</h3><div class="chips">${Object.entries(REGIOES).map(([k, t]) => chip('regiao', k, t, E.regiao === k)).join('')}</div>${bt('calcular', 'Descobrir onde a gente vai', '', `id="calcular" ${pronto() ? '' : 'disabled'}`)}`,

    calculo: () => `<h1>Juntando a fome de 11 pessoas</h1><div class="card cinza">${filtros(E.carga)}</div><div class="esq"></div><div class="esq"></div>`,

    veredito: () => {
      const [t, ...outros] = E.res.top, r = M.restaurante(t.id), e = E.plano.pessoas.voce, c = E.plano.conta, i = (id) => M.item(r, id);
      const par = c.pares.find((x) => x.some((u) => u.quem.includes('voce') && u.item === e.principal)), junto = par ? [...new Set(par.flatMap((u) => u.quem))].filter((id) => id !== 'voce').map((id) => M.persona(id).curto) : [];
      return `<h1>${nome()}, a gente vai aqui!</h1><div class="card cardr">${foto(r, `<span class="benef v">${t.match}% match</span><span class="sobre"><b>${r.nome}</b></span>`)}<div class="corpo"><p class="p2">${nota(r)} · ${r.tipo} · ${r.bairro}</p><span class="selo">${r.beneficio}</span><div class="card cverde"><h3>Sai com quanto?</h3><div class="valor"><span class="p2">A partir de </span>${R(t.conta.media)}<span class="p2"> por pessoa</span></div><p class="mini">Com o prato e a bebida mais em conta de cada um, em dobro e os 10%.</p></div></div></div>
      <div class="card cinza"><h3>Por que aqui?</h3><p>${porque(r)}</p>${E.motivo ? `<p>${esc(E.motivo)}</p><span class="selo ia">${ic('brilho')} Frase escrita pela IA</span>` : ''}</div>
      <h2>${e.origem === 'pessoa' ? 'Você escolheu' : 'A gente sugere'}</h2><div class="card">${linhaItem(i(e.principal))}${junto.length ? `<p class="selo">Faz par em dobro com ${listaNomes(junto)}</p>` : ''}${linhaItem(i(e.bebida))}<div class="duas">${chip('troca', 'principal', 'Trocar prato', E.troca === 'principal')}${chip('troca', 'bebida', 'Trocar bebida', E.troca === 'bebida')}</div>${E.troca ? `<div class="trocas">${opcoes().map((o) => `<button class="card bloco ${o.item.id === e[E.troca] ? 'on' : ''}" data-c="escolher" data-v="${o.item.id}" ${o.trava ? 'disabled' : ''}>${linhaItem(o.item)}<span class="p2">${o.trava ? 'Não cabe no bolso da mesa' : `Sua parte: <b>${R(o.valor)}</b>${o.passa ? ' · passa do seu teto' : ''}`}</span></button>`).join('')}</div>` : ''}<p><b>Sua parte: ${R(c.porPessoa.voce)}</b>${M.excesso(c, [{ id: 'voce', teto: E.teto }]) ? '. Passa do seu teto, mas você que manda.' : ', e cabe no seu teto.'}</p>${E.restr.some((x) => ['sem-gluten', 'sem-lactose', 'vegano'].includes(x)) ? '<p class="mini">Alergia ou intolerância: confirme o preparo com a casa.</p>' : ''}</div>
      ${bt('confirmar', 'Confirmar que eu vou', '', `data-v="${r.id}"`)}${bt('cardapio', E.cardapio === r.id ? 'Fechar cardápio' : 'Espiar o cardápio', 'neutro', `data-v="${r.id}"`)}${E.cardapio === r.id ? cardapio(r) : ''}
      ${outros.length ? '<h2>Também dá pra ir aqui</h2>' : ''}${outros.map((x) => { const o = M.restaurante(x.id); return `<div class="card"><div class="lin entre"><div><b>${o.nome}</b><p class="p2">${x.match}% match · a partir de ${R(x.conta.media)} por pessoa</p></div><button class="chip" data-c="cardapio" data-v="${o.id}">${E.cardapio === o.id ? 'Fechar' : 'Cardápio'}</button></div>${E.cardapio === o.id ? cardapio(o) : ''}${bt('confirmar', 'Prefiro este', 'sec', `data-v="${o.id}"`)}</div>`; }).join('')}${bt('entrar', 'Mudar de ideia', 'neutro')}`;
    },

    voucher: () => { const r = M.restaurante(E.casa); return `<h1>Te vejo lá, ${nome()}!</h1><div class="ticket"><h2>${r.nome}</h2><p class="p2">Hoje, ${r.vazio.split(' ')[0]} · Mesa para 11</p><hr>${globalThis.QR.svg('JULIA-HH-11 (prototipo, sem valor)', 'QR Code do voucher')}<div class="cod">JULIA-HH-11</div><p class="p2">Reserva simulada. No produto, este código valeria no totem do salão.</p></div><div class="card cverde"><b>No check-in, a mesa libera:</b> ${r.beneficio.toLowerCase()}.</div>${bt('voltar', 'Ver o lugar de novo', 'neutro')}`; },
  };

  const opcoes = () => M.opcoesTroca(M.restaurante(E.res.top[0].id), mesa(), E.plano.pessoas, 'voce', E.troca, 'voce');

  /** Cita quem pesou na decisão, sem falar do orçamento de ninguém. */
  function porque(r) {
    const com = D.PERSONAS.filter((p) => p.restr.length).map((p) => `${p.curto} (${D.RESTRICOES[p.restr[0]].toLowerCase().replace(' (celíaco)', '')})`);
    const meu = E.restr.length ? `respeita o que você marcou (${E.restr.map((k) => D.RESTRICOES[k].toLowerCase()).join(', ')})` : 'é todo seu';
    const vibe = !E.vibe ? '' : D.ESTILOS[E.vibe][1].includes(r.id) ? ` De quebra, é a sua vontade de hoje: ${D.ESTILOS[E.vibe][0].toLowerCase()}.` : ' Sua vontade de hoje contou pontos, mas perdeu pra fome da maioria.';
    return `${nome()}, o cardápio ${meu}. Também tem prato pra ${com.slice(0, -1).join(', ')} e ${com.at(-1)}. E cabe no bolso dos 11.${vibe}`;
  }
  // A resposta fica salva no celular da pessoa: se ela reabrir o link, não preenche de novo.
  const GAVETA = 'comer-fora-convite-1', CAMPOS = ['nome', 'teto', 'restr', 'vibe', 'regiao'];
  const guardar = () => { try { localStorage.setItem(GAVETA, JSON.stringify(Object.fromEntries(CAMPOS.map((k) => [k, E[k]])))); } catch { /* bloqueado: só não lembra */ } };
  const recuperar = () => { try { Object.assign(E, JSON.parse(localStorage.getItem(GAVETA))); } catch { /* começa vazio */ } };
  async function calcular() {
    guardar();
    const g = mesa(), restr = M.restricoesDe(g);
    E.res = M.ranquear(g, 'firma'); E.motivo = ''; E.cardapio = ''; E.troca = '';
    const t = E.res.top[0], fora = E.res.fora.length;
    E.plano = M.concierge(M.restaurante(t.id), g);
    E.carga = { passo: 0, linhas: [[`Cruzando o gosto da firma com o seu`, 'Gostos de 11 pessoas cruzados'], ['Fazendo conta em silêncio', `${fora} de 8 lugares saíram`], ['Achando o meio do caminho', `Meio do caminho: ${M.centroide(g)}`]] };
    ir('calculo');
    const ia = pedirIA({ tipo: 'match', ids: [t.id], restr, ocasiao: 'firma', pessoas: 11 });
    for (let i = 1; i <= 3; i++) { await new Promise((ok) => setTimeout(ok, 600)); E.carga.passo = i; desenhar(); }
    const r = await Promise.race([ia, new Promise((ok) => setTimeout(ok, 3000))]);
    if (r?.modo === 'ia') E.motivo = r.motivos[t.id];
    ir('veredito');
    if (globalThis.BroadcastChannel) { const b = new BroadcastChannel('julia-hh'); b.postMessage({ nome: E.nome.trim(), casa: M.restaurante(t.id).nome, preco: R(t.conta.media) }); b.close(); }
  }
  function desenhar() { raiz.innerHTML = `<p class="aviso">Case de candidatura. Dados fictícios. Não é uma página oficial do iFood.</p><div class="topoC"><svg class="ifood" viewBox="0 0 75 40" role="img" aria-label="iFood"><use href="#ifood"/></svg>Comer Fora</div><div class="pilha">${T[E.tela]()}</div>`; }
  function ir(t) { E.tela = t; desenhar(); scrollTo(0, 0); }

  const A = {
    entrar: () => ir('resposta'), voltar: () => ir('veredito'), calcular,
    troca: (v) => { E.troca = E.troca === v ? '' : v; },
    escolher: (v) => { if (opcoes().find((o) => o.item.id === v)?.trava !== false) return; Object.assign(E.plano.pessoas.voce, { [E.troca]: v, origem: 'pessoa' }); E.plano.conta = M.custear(M.restaurante(E.res.top[0].id), E.plano.pessoas); E.troca = ''; },
    teto: (v) => { E.teto = Number(v); }, nenhuma: () => { E.restr = []; }, restr: (v) => { E.restr = E.restr.includes(v) ? E.restr.filter((x) => x !== v) : [...E.restr, v]; },
    vibe: (v) => { E.vibe = v; }, regiao: (v) => { E.regiao = v; }, cardapio: (v) => { E.cardapio = E.cardapio === v ? '' : v; }, confirmar: (v) => { E.casa = v; ir('voucher'); },
  };
  function abrir(ia) {
    recuperar(); pedirIA = ia; raiz = document.querySelector('#convite');
    document.body.className = 'so-convite'; document.title = 'A Julia te chamou pro happy hour';
    raiz.addEventListener('click', (ev) => { const b = ev.target.closest('[data-c]'); if (!b || b.disabled) return; const antes = E.tela; A[b.dataset.c](b.dataset.v); if (E.tela === antes) desenhar(); });
    raiz.addEventListener('input', (ev) => { if (ev.target.id === 'nome') { E.nome = ev.target.value; document.querySelector('#calcular').disabled = !pronto(); } });
    desenhar();
  }
  globalThis.CONVITE = { ativo: new URLSearchParams(globalThis.location?.search).get('convite') === 'julia-hh', abrir };
})();
