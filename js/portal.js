// Textos do portal: fluxograma (6 passos), falas das personas e guia ao lado do iPhone (um por tela).
(() => {
  const D = globalThis.DADOS, M = globalThis.MOTOR, R = M.reais;
  // Os exemplos do fluxograma são calculados na hora pelo mesmo motor do simulador, com a turma da pessoa escolhida num happy hour.
  const turma = (id) => [id, ...M.persona(id).turma].map(M.persona);
  const tabela = (cab, linhas) => `<div class="tab"><table><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr>${linhas.map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const numero = (n) => n.toFixed(1).replace('.', ',');
  const troca = (manda, volta, confere) => `<div class="troca"><div><b>1. O Gemini recebe</b><pre>${manda}</pre></div><div class="deia"><b>2. Ele devolve</b><pre>${volta}</pre></div><div><b>3. O código confere</b><p>${confere}</p></div></div>`;

  const FLUXO = [
    { titulo: 'Alguém fala “bora?”', tipo: 'O clima do rolê', selo: 'Traduziu', ve: 'Escolhe o clima: date, firma, fim de mês. São oito.',
      ia: 'Traduziu “clima”, que é subjetivo, em sinais que dá pra medir: música, silêncio, área kids e VR.',
      app: 'O clima vale até 25 dos 100 pontos e vira contexto pro Gemini.',
      exemplo: () => `<h3>Quanto vale o clima no Happy Hour da Firma</h3>${tabela(['O lugar', 'Pontos'], [['É a cara do rolê (Quintal do Samba)', '25'], ['Tem estrutura que ajuda (aceita VR ou tem música)', '15'], ['Nenhum dos dois', '7']])}` },

    { titulo: 'O histórico conta', tipo: 'O que cada um já pediu', selo: 'Modelou', pessoa: true, ve: 'Nada pra preencher. O gosto vem dos pedidos de 90 dias.',
      ia: 'Modelou o gosto como um perfil: o que a pessoa pede, quantas vezes, e onde isso aparece em cada cardápio.',
      app: 'O motor pesa o histórico, e o Gemini cruza esse gosto com os pratos.',
      exemplo: (id) => { const p = M.persona(id), max = p.gostos[0][2]; return `<h3>Do pedido ao gosto: ${p.nome}</h3><div class="lado"><div><h4>Pedidos recentes (3 dos ${p.n90})</h4>${tabela(['Quando', 'O quê', 'Valor'], p.pedidos.map(([n, v, d]) => [`Há ${d} dias`, n, R(v)]))}</div><div><h4>O que o código tira disso</h4>${p.gostos.map(([g, , n]) => `<p class="gosto"><span>${g}</span><i><u style="width:${Math.round((n / max) * 100)}%"></u></i><b>${n}x</b></p>`).join('')}<p>Tíquete médio: <b>R$ ${p.ticket}</b></p><p>O que vai pro Gemini: <b>costuma pedir ${p.gostos.map(([g]) => g.toLowerCase()).join(', ')}</b></p></div></div>`; } },

    { titulo: 'Cada um responde', tipo: 'Gasto e restrições', selo: 'Testou', pessoa: true, ve: 'Pelo link, sem login: até quanto vai, o que não come e a vontade de hoje.',
      ia: 'Separou o que é regra da casa, do prato e da bebida. Depois testou os 1.013 grupos possíveis, e nenhum recebeu prato proibido.',
      app: 'Sai o lugar que não serve pra alguém ou não cabe no bolso. O Gemini só escolhe entre os pratos liberados.',
      exemplo: (id) => { const g = turma(id), f = M.ranquear(g, 'firma').fora; return `<h3>A turma de ${g[0].curto} responde, e a lista encolhe</h3>${tabela(['Quem', 'Não abre mão de'], g.map((p) => [p.curto, p.restr.map((r) => D.RESTRICOES[r]).join(', ') || 'Come de tudo']))}<p><b>${8 - f.length} de 8 lugares servem pra essa mesa.</b> ${f.length ? `Saíram: ${f.map((x) => `${M.restaurante(x.id).nome} (${x.motivos.join('; ')})`).join(', ')}.` : 'Nenhum precisou sair.'}</p>`; } },

    { titulo: 'De onde cada um sai', tipo: 'A conta do endereço', selo: 'Equilibrou', pessoa: true, ve: 'Ninguém atravessa a cidade sozinho.',
      ia: 'Estruturou a distância como questão de justiça: conta a viagem de quem mora mais longe, não a média.',
      app: 'O motor estima o tempo pelo bairro. O endereço não vai pro Gemini.',
      exemplo: (id) => { const g = turma(id), t = M.ranquear(g, 'firma').top[0], r = M.restaurante(t.id); return `<h3>A turma de ${g[0].curto} a caminho: ${r.nome}</h3>${tabela(['Quem', 'Sai de', 'Distância', 'Tempo'], g.map((p) => { const pos = D.BAIRROS[p.bairro], m = M.minutos(pos, r.pos); return [p.curto, p.bairro, `${numero(M.km(pos, r.pos) * 1.4)} km`, m === t.maxMin ? `<b>${m} min (mais longe)</b>` : `${m} min`]; }))}<p>Meio do caminho da turma: <b>${M.centroide(g)}</b>. O lugar fica em <b>${r.bairro}</b> e leva <b>${t.pontos.deslocamento} de 10</b> no deslocamento.</p>`; } },

    { titulo: 'Sai o lugar', tipo: 'Os três melhores pra turma', selo: 'Testou e corrigiu', pessoa: true, ve: 'Três lugares, o motivo e quanto fica pra cada um.',
      ia: '<b>Na fase de testes:</b> 80 rolês simulados mostraram um erro. A mesma casa ganhava 62.<br><b>Correção:</b> o cálculo do ranking foi refeito. No novo teste, ela ganhou 5.',
      app: 'O motor soma gosto, clima, economia, distância e nota. O Gemini explica os três melhores.',
      exemplo: (id) => { const g = turma(id), top = M.ranquear(g, 'firma').top; return `<h3>O placar da turma de ${g[0].curto}, num happy hour</h3>${tabela(['Lugar', 'Gosto', 'Clima', 'Economia', 'Deslocamento', 'Nota', 'Match'], top.map((t) => [M.restaurante(t.id).nome, ...Object.values(t.pontos), `<b>${t.match}</b>`]))}<h3>E a parte do Gemini (exemplo real)</h3>${troca('Happy Hour da Firma, 4 pessoas\nIzakaya Kitsune: tapas japonesas,\nambiente calmo', '“O ambiente é calmo pra todo mundo falar mal da planilha em paz.”', 'Tem número inventado, emoji ou cara de propaganda? Pede outro texto. Falhou de novo, entra um texto pronto.')}`; } },

    { titulo: 'Todo mundo come', tipo: 'O pedido e a conta', selo: 'Otimizou', ve: 'Check-in, sugestão de pedido, conta dividida e cashback pra voltar.',
      ia: 'Criou uma busca que testa trocas por pessoa, em dupla e na mesa toda, até a conta caber e baixar.',
      app: 'O Gemini sugere prato e bebida pra cada um. O motor confere o bolso, e a pessoa pode trocar.',
      exemplo: () => `<h3>O pedido do Ravi na La Mexicana (exemplo real)</h3>${troca('Ravi costuma pedir:\nsmash, quesadilla, limonada\nRestrições: nenhuma\nPode escolher entre: 4 pratos\ne 3 bebidas, sem os preços', 'Quesadilla de Queijo\n“Quesadilla tem tortilha de trigo e pico de gallo. Deixa um pedaço pro colega antes que acabe.”', 'O prato tá na lista liberada? Cabe no teto dele e no dos outros? Se não, o código troca por um que cabe.')}` },
  ];

  const FALAS = {
    julia: 'Criei o grupo, o convite e a expectativa.', caio: 'Deploy na sexta não. Ramen na sexta, sim.', lorena: 'Alface com tomate não é prato principal.', nina: 'Se tiver carbonara, a daily pode ser lá.', davi: 'Não bebo, então lembro de tudo.',
    yasmin: 'Saio de Santana. Que valha o metrô.', otavio: 'Reunião que podia ser um ancho.', ravi: 'Meu VR acaba antes do mês.', helena: 'Quem pediu dois chopps paga dois chopps.', murilo: 'Só um chopp. Aí a gente vê.',
  };

  // tela: [passo de 1 a 6, título, o que resolve, onde clicar, o que move]
  const GUIA = {
    home: [1, 'Começa onde todo mundo já tá', 'Quem abre o iFood pra pedir janta dá de cara com o Comer Fora. Ninguém precisa baixar app novo.', 'No ícone Comer Fora, o que tá piscando.', 'Gente do delivery indo pro salão'],
    hub: [1, 'Cupom sozinho não enche mesa', 'Aqui o desconto vira desculpa pra chamar a galera.', 'Em “Montar o rolê”.', 'Rolês criados por mês'],
    ocasiao: [2, 'Date pede uma coisa, firma pede outra', 'Você escolhe o clima e a gente muda o ranking. Melhor que preencher 12 filtros com fome.', 'No card com a cara do seu dia.', 'Rolê criado que vira convite'],
    grupo: [3, 'A lista enche sem textão', 'Seus gostos já vieram do histórico. A galera responde pelo link e, com todo mundo dentro, os números da mesa aparecem aqui.', 'Acerta o tamanho da mesa, manda o link e acha o lugar.', 'Convite que vira resposta (K-Factor)'],
    convidado: [3, 'Três toques e pronto', 'Quanto topa gastar, o que não come e do que tá com vontade.', 'Mexe no que quiser e confirma.', 'Link aberto que vira resposta'],
    convidadoOk: [3, 'Respondeu sem baixar nada', 'O app entra na história só lá no salão, na hora do check-in.', 'Volta pra mesa.', 'Gente nova com custo baixo'],
    top3: [4, 'Chega de “vê aí e me fala”', 'Só entra lugar que respeita as restrições e cabe no menor teto da mesa. A conta já tem bebida, em dobro e os 10%.', 'Compara os três e reserva um.', 'Cadeira ocupada, nossa métrica principal'],
    impasse: [4, 'Deu ruim? A gente negocia', 'O app conta o que travou e só sugere saída que já testou. Restrição alimentar fica fora da conversa.', 'Em uma das saídas.', 'Rolês salvos do cancelamento'],
    voucher: [5, 'O em dobro mora no salão', 'Só libera com a galera presente. Receber novidade do restaurante é opcional e começa desmarcado.', 'Faz o check-in no totem.', 'Contatos novos pelo totem'],
    concierge: [6, 'Ninguém trava no cardápio', 'A gente sugere prato e bebida, e você pede pro garçom. Não curtiu? Troca, e a previsão da mesa se refaz na hora.', 'Troca o que quiser, espia a sugestão dos outros e vê quanto dá pra cada um.', 'Tíquete da mesa'],
    conta: [6, 'Já fica marcado o próximo', 'O app divide, a casa cobra. Ninguém precisa abrir a calculadora, e o cashback é a desculpa pra voltar.', 'Confere a sua parte e pega o cashback.', 'Quem volta em até 30 dias'],
    outra: [1, 'Pode fuçar', 'Busca, cardápio, pedidos e perfil funcionam, com dados fictícios.', 'Na aba Comer Fora, pra voltar pro rolê.', 'Gente do delivery indo pro salão'],
  };
  globalThis.PORTAL = { FLUXO, FALAS, GUIA, PASSOS: ['Comer Fora', 'Clima', 'Galera', 'Lugar', 'Totem', 'Pedido'] };
})();
