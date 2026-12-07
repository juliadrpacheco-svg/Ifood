// Textos do portal: fluxograma (5 passos), falas das personas e guia ao lado do iPhone (um por tela).
(() => {
  const FLUXO = [
    { titulo: 'Alguém fala “bora?”', tipo: '8 tipos de rolê', ve: 'Abre o Comer Fora, escolhe o clima do rolê (date, firma, fim de mês) e diz quantas pessoas vão.',
      regra: 'O clima vale até 20 dos 100 pontos do ranking. Nunca passa por cima de uma restrição.', ia: 'No produto, traduz o clima em pesos: barulho, luz, tempo de mesa e divisão da conta.',
      json: { ocasiao: 'firma', pessoas: 6, prioriza: ['vr', 'musica'], segunda_parada: false }, impacto: 'Cada rolê é um convite. É aqui que um usuário traz o próximo (o tal do K-Factor).', demo: 'os pesos de cada rolê estão fixos no código.' },
    { titulo: 'A galera entra', tipo: 'Link + Taste Graph', ve: 'O link cai no grupo e abre no navegador, sem login. O que a pessoa curte já vem preenchido.',
      regra: 'Desligou um gosto no Perfil? Ele sai da conta.', ia: 'No produto, embeddings dos últimos 90 dias montam o perfil: culinárias, tíquete, Clube e VR/VA.',
      json: { pessoa: 'caio', tiquete_medio: 48, vr: true, vetos: ['sem-lactose'], sinais: { tacos: 8, burrito: 5 } }, impacto: 'Quem já pede delivery descobre o salão sem baixar nada.', demo: 'perfis fictícios, comparados por palavras do cardápio, sem embeddings.' },
    { titulo: 'Cada um abre o bolso', tipo: 'Gasto e restrições', ve: 'Cada pessoa diz até quanto vai e o que não come. Pro grupo aparece só “Orçamento ok”.',
      regra: 'O menor teto da mesa manda. Casa sem opção pra alguém sai da lista.', ia: 'Nada. Com dinheiro e alergia a gente não arrisca: é código.',
      json: { votos: 6, orcamento: 'ok', teto_exposto: false, vetos: ['vegetariano', 'sem-lactose', 'vegano'] }, impacto: 'Some o climão, e mais gente responde o convite.', demo: 'os amigos respondem sozinhos. Dá pra desligar e responder por eles.' },
    { titulo: 'Sai o lugar', tipo: 'Com a conta pronta', ve: 'Três lugares, quanto fica pra cada um e por que servem pra essa turma.',
      regra: 'Soma prato, bebida, em dobro e 10%. Pontua gosto, clima, economia, distância e nota.', ia: 'Escreve o porquê de cada lugar. Recebe os fatos prontos e não faz conta.',
      json: { casa: 'brasa', match: 85, por_pessoa: 39.6, dentro_do_teto: true, motivo: 'Todo mundo come e...' }, impacto: 'A mesa chega decidida. É venda nova pro salão.', demo: 'conta de verdade em cardápios fictícios. Sem chave de IA, o porquê vem de um texto pronto.' },
    { titulo: 'Todo mundo come', tipo: 'Totem, pedido e giftback', ve: 'Check-in no totem, sugestão de pedido que cada um pode trocar e R$ 20 pra voltar.',
      regra: 'Tira o que a pessoa não come, monta os pares em dobro e confere o teto de cada um.', ia: 'Escolhe prato e bebida entre os itens liberados. Inventou? A gente descarta.',
      json: { pessoa: 'julia', prato: 'Brasa Bacon Cheddar', bebida: 'Chopp IPA Artesanal 500ml', porcao_da_mesa: 'Batata Rústica com Alecrim e Páprica', giftback: 20 }, impacto: 'Gente nova no CRM pelo totem e motivo pra voltar em 30 dias.', demo: 'check-in, pagamento e giftback são simulados. Pares e totais são calculados.' },
  ];

  const FALAS = {
    julia: 'Criei o grupo, o convite e a expectativa.', caio: 'Deploy na sexta não. Taco na sexta, sim.', lorena: 'Alface com tomate não é prato principal.', nina: 'Se tiver ramen, a daily pode ser lá.', davi: 'Não bebo, então lembro de tudo.',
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
    concierge: [6, 'Ninguém trava no cardápio', 'A gente sugere prato e bebida. Não curtiu? Troca, e a conta da mesa se refaz na hora.', 'Troca o que quiser, espia o pedido dos outros e fecha a conta.', 'Tíquete da mesa'],
    conta: [6, 'Já fica marcado o próximo', 'Cada um paga o seu, e o giftback é a desculpa pra voltar.', 'Paga a conta e pega o giftback.', 'Quem volta em até 30 dias'],
    outra: [1, 'Pode fuçar', 'Busca, cardápio, pedidos e perfil funcionam, com dados fictícios.', 'Na aba Comer Fora, pra voltar pro rolê.', 'Gente do delivery indo pro salão'],
  };
  globalThis.PORTAL = { FLUXO, FALAS, GUIA, PASSOS: ['Comer Fora', 'Clima', 'Galera', 'Lugar', 'Totem', 'Pedido'] };
})();
