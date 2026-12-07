// Dados fictícios (especificação v10). Script clássico para o index.html abrir com dois cliques; também é lido pela API e pelos testes.
(() => {
  // Coordenadas aproximadas dos bairros, só para estimar distância.
  const BAIRROS = {
    Pinheiros: [-23.5614, -46.6917], 'Vila Mariana': [-23.589, -46.634], Consolação: [-23.551, -46.658], Moema: [-23.601, -46.664],
    Perdizes: [-23.5365, -46.678], Tatuapé: [-23.54, -46.576], 'Itaim Bibi': [-23.584, -46.678], Brooklin: [-23.62, -46.69],
    'Vila Madalena': [-23.5535, -46.69], República: [-23.543, -46.642], 'Bela Vista': [-23.561, -46.647], Jardins: [-23.5655, -46.668], Butantã: [-23.5718, -46.708], Santana: [-23.502, -46.625],
  };

  // 'kids' e 'vr' são da casa; as outras, do cardápio.
  const RESTRICOES = { vegano: 'Opção vegana', vegetariano: 'Vegetariano', 'sem-gluten': 'Sem glúten (celíaco)', 'sem-lactose': 'Sem lactose', 'sem-alcool': 'Drinks sem álcool', vr: 'Aceita VR/VA', kids: 'Espaço kids' };
  const TETOS = [[50, 'Até R$ 50'], [75, 'Até R$ 75'], [100, 'Até R$ 100'], [140, 'Até R$ 140'], [999, 'Livre, R$ 200+']];
  // Vontade do dia: [rótulo, casas que combinam].
  const ESTILOS = { boteco: ['Chopp & Petiscos', ['quintal', 'brasa', 'fogo']], burger: ['Hambúrguer & Drinks', ['brasa']], mexicana: ['Mexicana para compartilhar', ['mexicana']], japones: ['Japonês / Izakaya', ['kitsune']], italiana: ['Massas & Pizza', ['nonna', 'vesuvio']], saudavel: ['Leve & Vegetal', ['raiz']] };
  const DIETAS = { vegano: 'Vegano', vegetariano: 'Vegetariano', 'sem-gluten': 'Sem glúten', 'sem-lactose': 'Sem lactose', 'sem-alcool': 'Sem álcool', 'para-dividir': 'Para dividir' };
  const TAGS = { vr: 'Aceita VR', kids: 'Área kids', certificada: 'Preparo sem glúten separado', clube: 'Clube', pet: 'Pet friendly', musica: 'Música ao vivo', calmo: 'Ambiente calmo' };

  // [título, descrição, estrutura que ajuda (meio ponto), casas que são a cara do rolê (ponto cheio), tem segunda parada]
  const OCASIOES = {
    date: ['Date sem Perrengue', 'Luz baixa, conta sem susto', ['calmo'], ['nonna', 'kitsune'], false],
    esquenta: ['Esquenta & Rolê Jovem', 'Drink, som e mais uma parada', ['musica'], ['mexicana', 'quintal'], true],
    niver: ['Aniversário Épico', 'Mesa grande, parabéns desafinado', ['musica'], ['vesuvio', 'quintal'], false],
    fimdemes: ['Fim de Mês Sobrevivente', 'Tudo em dobro, menos o boleto', ['vr'], ['brasa'], false],
    firma: ['Happy Hour da Firma', 'Chopp, porção e zero reunião', ['vr', 'musica'], ['quintal'], false],
    fofoca: ['Fofoca em Dia', 'Silêncio pra ouvir cada detalhe', ['calmo'], ['raiz'], false],
    familia: ['Domingão em Família', 'Da vó ao caçula, cabe todo mundo', ['kids'], ['vesuvio'], false],
    tour: ['Tour Gastronômico', 'Come ali, adoça acolá', [], ['kitsune', 'fogo'], true],
  };

  // gostos: [rótulo no Taste Graph, palavras procuradas no cardápio, vezes em 90 dias]. pedidos: [item, centavos, dias atrás].
  // Personas inventadas para a demonstração. Qualquer semelhança com colegas de firma é coincidência.
  // turma: com quem a pessoa costuma sair. É o grupo que já vem montado no simulador.
  const p = (id, nome, idade, perfil, bairro, cor, clube, vale, teto, restr, n90, ticket, turma, gostos, pedidos) => ({ id, nome, curto: nome.split(' ')[0], idade, perfil, bairro, cor, clube, pagamento: vale ? 'VR/VA' : 'Crédito', vr: vale ? 18000 + n90 * 1150 : 0, teto, restr, n90, ticket, turma, gostos, pedidos });
  const PERSONAS = [
    p('julia', 'Julia Duarte', 22, 'AI Builder', 'Pinheiros', '#EA1D2C,#7A0F1C', true, false, 100, [], 24, 72, ['caio', 'nina', 'murilo'], [['Mexicana', ['tacos', 'burrito'], 8], ['Margarita', ['margarita'], 5], ['Japonesa', ['ramen', 'combinado'], 4]], [['Tacos e margarita', 6900, 3], ['Burrito bowl', 5900, 9], ['Combinado de salmão', 9200, 16]]),
    p('caio', 'Caio Bragança', 26, 'Dev Backend', 'Butantã', '#3B6FB6,#1C2F52', false, true, 60, ['sem-lactose'], 21, 48, ['davi', 'julia', 'helena'], [['Ramen', ['ramen', 'karaage'], 8], ['Pizza sem queijo', ['calabresa', 'marinara'], 4], ['Tacos', ['tacos'], 3]], [['Ramen de porco', 5200, 2], ['Pizza sem queijo', 4300, 8], ['Trio de tacos', 4700, 15]]),
    p('lorena', 'Lorena Quaresma', 25, 'Product Designer', 'Consolação', '#D6487E,#6E1B40', false, true, 55, ['vegano'], 13, 47, ['yasmin', 'helena', 'caio'], [['Cozinha vegana', ['falafel', 'moqueca', 'quinoa'], 9], ['Cogumelos', ['cogumelos'], 4], ['Kombucha', ['kombucha'], 3]], [['Falafel no prato', 4600, 4], ['Moqueca de banana', 4900, 11], ['Bowl e kombucha', 4900, 22]]),
    p('nina', 'Nina Sakamoto', 33, 'Tech Lead', 'Vila Madalena', '#2E9E6B,#0E4A33', true, false, 140, [], 17, 104, ['helena', 'davi', 'otavio'], [['Massas', ['spaghetti', 'penne', 'gnocchi'], 8], ['Vinho', ['chianti', 'malbec'], 5], ['Grelhados', ['ancho', 'salmao na brasa'], 3]], [['Carbonara e vinho', 11200, 3], ['Penne ao ragù', 8900, 10], ['Salmão grelhado', 9400, 18]]),
    p('davi', 'Davi Montenegro', 29, 'Cientista de Dados', 'Perdizes', '#C9772B,#6B3A10', true, false, 90, ['sem-alcool'], 15, 68, ['caio', 'nina', 'yasmin'], [['Japonesa', ['ramen', 'combinado', 'karaage'], 7], ['Chá e mocktail', ['cha verde', 'cha gelado', 'mocktail'], 4], ['Pizza', ['margherita', 'calabresa'], 3]], [['Combinado de salmão', 8200, 5], ['Karaage com arroz', 5900, 12], ['Pizza margherita', 6400, 19]]),
    p('yasmin', 'Yasmin Haddad', 28, 'Growth', 'Santana', '#A0468F,#4A1642', false, true, 80, ['sem-gluten'], 14, 63, ['lorena', 'julia', 'davi'], [['Bowls e natural', ['falafel', 'quinoa', 'burrito bowl'], 6], ['Salmão', ['salmao'], 4], ['Gin', ['gin'], 3]], [['Bowl de falafel', 5400, 4], ['Salmão com legumes', 7200, 13], ['Risoto de quinoa', 6200, 20]]),
    p('otavio', 'Otávio Falcão', 41, 'Head de Operações', 'Moema', '#4E6572,#1D2A31', true, false, 160, [], 19, 126, ['murilo', 'nina', 'davi'], [['Cortes na brasa', ['ancho', 'chorizo', 'picanha'], 9], ['Vinho', ['malbec', 'chianti'], 5], ['Salmão', ['salmao'], 2]], [['Ancho na brasa', 13400, 4], ['Chorizo e malbec', 12900, 9], ['Picanha na chapa', 11500, 17]]),
    p('ravi', 'Ravi Nascimento', 21, 'Estágio em Logística', 'Tatuapé', '#E0A21B,#7A4E05', false, true, 45, [], 11, 35, ['caio', 'julia', 'lorena'], [['Smash', ['smash'], 6], ['Quesadilla', ['quesadilla'], 4], ['Limonada', ['limonada', 'agua fresca'], 3]], [['Smash com cupom', 3300, 6], ['Quesadilla de queijo', 3600, 14], ['Combo da madrugada', 3600, 25]]),
    p('helena', 'Helena Tavares', 36, 'FP&A', 'Brooklin', '#5FA83A,#264D14', true, false, 95, ['vegetariano'], 12, 76, ['nina', 'davi', 'murilo'], [['Pizza', ['margherita', 'caprese'], 6], ['Queijos', ['brie', 'burrata', 'provoleta', 'gorgonzola'], 4], ['Vinho', ['malbec', 'chianti'], 3]], [['Pizza margherita', 7400, 5], ['Burrata e vinho', 7900, 12], ['Pizza caprese', 7600, 21]]),
    p('murilo', 'Murilo Peixoto', 30, 'Comercial', 'Bela Vista', '#B4472A,#4E1A0C', false, true, 110, [], 18, 84, ['otavio', 'julia', 'helena'], [['Boteco', ['bolinho', 'picanha', 'escondidinho'], 8], ['Chopp', ['chopp'], 7], ['Cortes na brasa', ['ancho', 'chorizo'], 2]], [['Porções e chopp', 8600, 2], ['Bolinho de feijoada', 7900, 9], ['Picanha e dois chopps', 8700, 15]]),
  ];

  // Cada linha: nome | descrição | preço em reais | marcas.
  // Marcas: d em dobro, v vegano, t vegetariano, g sem glúten, l sem lactose, a sem álcool, s para dividir. Vegano já inclui vegetariano e sem lactose.
  const MARCAS = { v: 'vegano', t: 'vegetariano', g: 'sem-gluten', l: 'sem-lactose', a: 'sem-alcool', s: 'para-dividir' };
  function casa(id, nome, tipo, bairro, nota, faixa, beneficio, regra, tags, calmo, desvio, menu) {
    const cardapio = Object.entries(menu).flatMap(([cat, linhas]) => linhas.trim().split('\n').map((l) => {
      const [n, desc, preco, m] = l.split('|').map((x) => x.trim());
      const t = [...m].filter((x) => MARCAS[x]).map((x) => MARCAS[x]);
      if (t.includes('vegano')) t.push('vegetariano', 'sem-lactose');
      return { nome: n, desc, preco: Number(preco) * 100, cat, dobro: m.includes('d'), tags: [...new Set(t)] };
    })).map((x, i) => ({ id: `${id}-${i}`, ...x }));
    return { id, nome, tipo, bairro, pos: BAIRROS[bairro].map((c, i) => c + desvio[i]), nota, faixa, beneficio, regra, tags, vazio: calmo, cardapio };
  }

  // Em dobro: a cada 2 itens com selo da mesma categoria, o de menor valor sai de graça.
  const RESTAURANTES = [
    casa('brasa', 'Brasa & Malte Burger & Chopp', 'Hamburgueria e chopp', 'Pinheiros', 4.7, '$$', 'Burgers e chopp em dobro', 'Vale para burgers e chopp com selo.', ['vr', 'certificada', 'clube', 'pet'], '18h às 19h30', [0.004, 0.005], {
      Entradas: `Batata Rústica com Alecrim e Páprica|Assada e crocante|28|vgs
        Dadinho de Tapioca com Geleia de Pimenta|Queijo coalho e tapioca|32|tgs`,
      Principais: `Smash Duplo da Casa|Dois discos, queijo e molho da casa|44|d
        Brasa Bacon Cheddar|Burger na brasa, bacon e cheddar|48|d
        Future Plant Burger|Disco vegetal, alface e tomate|46|dv
        Burger no Pão Sem Glúten & Brie|Disco vegetal com brie|50|dgt`,
      Bebidas: `Chopp IPA Artesanal 500ml|Amargo e aromático|22|dv
        Soda Italiana de Maracujá & Gengibre|Cítrica e leve|16|vga
        Limonada Suíça Hortelã|Sem leite condensado|14|vga`,
      Sobremesas: 'Brownie Quente com Calda de Chocolate Amargo|Servido morno|26|t',
    }),
    casa('kitsune', 'Izakaya Kitsune', 'Tapas japonesas', 'Vila Madalena', 4.8, '$$$', 'Pratos e saquê em dobro', 'Vale para principais e saquê com selo.', ['certificada', 'clube', 'calmo'], '18h às 19h', [0.003, -0.004], {
      Entradas: `Edamame no Sal Marinho|Soja verde no vapor|22|vgs
        Guioza Vegano de Legumes 6un|Massa fina, grelhada na chapa|32|vs`,
      Principais: `Tonkotsu Ramen Clássico|Caldo de porco, ovo e chashu|54|dl
        Combinado Salmão 14 Peças|Sushis e sashimis, shoyu sem trigo|58|dgl
        Yasai Ramen Cogumelos & Tofu|Caldo de legumes e shoyu|46|dv
        Karaage com Arroz|Frango frito marinado no gengibre|46|dl`,
      Bebidas: `Saquê da Casa 150ml|Servido gelado|28|dvg
        Mocktail de Yuzu & Pepino|Sem álcool|18|vga
        Chá Verde Gelado|Sem açúcar|12|vga`,
      Sobremesas: 'Mochi de Chocolate|Massa de arroz, recheio cremoso|22|tg',
    }),
    casa('mexicana', 'La Mexicana Taqueria & Margarita', 'Mexicano', 'Jardins', 4.7, '$', 'Tacos e margaritas em dobro', 'Vale para tacos e margaritas com selo.', ['vr', 'certificada', 'pet'], '18h às 19h30', [-0.004, 0.003], {
      Entradas: `Guacamole Fresco com Totopos de Milho|Abacate, limão e coentro|34|vgs
        Nachos Supremos|Queijo, feijão e pico de gallo|42|tgs`,
      Principais: `Trio Tacos Carnitas de Porco|Tortilha de milho|36|dgl
        Trio Tacos Tinga de Cogumelos|Tortilha de milho, levemente picante|34|dvg
        Burrito Bowl Frango Grelhado|Arroz, feijão e milho|38|gl
        Quesadilla de Queijo & Pico de Gallo|Tortilha de trigo|32|t`,
      Bebidas: `Margarita Clássica Frozen|Tequila e limão|28|dvg
        Agua Fresca de Hibisco & Limão|Feita na casa|15|vga
        Cerveja Mexicana Long Neck|Com limão|18|v`,
      Sobremesas: 'Churros com Doce de Leite|Quentinhos|24|t',
    }),
    casa('nonna', 'Cantina Nonna & Forno', 'Massas artesanais', 'Itaim Bibi', 4.9, '$$', 'Massas e vinho em dobro', 'Vale para massas e taças de vinho com selo.', ['kids', 'certificada', 'clube', 'calmo'], '18h30 às 19h30', [0.003, -0.003], {
      Entradas: `Bruschetta Pomodoro & Manjericão|Pão sem glúten da casa e tomate fresco|29|vgs
        Burrata Cremosa com Pesto e Focaccia|Para abrir a mesa|46|ts`,
      Principais: `Spaghetti Carbonara Tradizionale|Guanciale, ovo e pecorino|56|d
        Gnocchi de Batata ao Pomodoro Vegano|Massa da casa sem ovo|49|dv
        Risotto de Cogumelos Frescos|Cremoso, com parmesão|62|tg
        Penne Sem Glúten ao Ragù|Molho de carne de cozimento lento|58|dgl`,
      Bebidas: `Taça Vinho Tinto Chianti|Seco, corpo médio|32|dvg
        Mocktail Spritz Sem Álcool|Laranja e bitter sem álcool|22|vga
        Suco de Uva Integral 300ml|Sem açúcar adicionado|15|vga`,
      Sobremesas: 'Tiramisù da Nonna|Café, mascarpone e cacau|28|t',
    }),
    casa('quintal', 'Quintal do Samba & Petiscos', 'Boteco com música', 'Vila Mariana', 4.8, '$$', 'Porções e cerveja em dobro', 'Vale para porções, pratos e baldes com selo.', ['musica', 'pet'], '17h às 19h', [-0.003, 0.004], {
      Entradas: `Bolinho Vegano de Abóbora & Couve 8un|Massa de mandioca e trigo|34|vs
        Mandioca Frita Crocante com Molho de Ervas|Sequinha|28|vgs
        Pastelzinho Misto 8un|Carne e queijo|36|s`,
      Principais: `Picanha na Chapa com Vinagrete e Farofa|Serve 2 pessoas|89|dls
        Escondidinho de Cogumelos com Mandioquinha|Gratinado sem queijo|48|dvg
        Bolinho de Feijoada 8un|Serve 2 pessoas, com couve|42|dls`,
      Bebidas: `Caipirinha de Limão Taiti|Cachaça e limão|26|vg
        Balde com 3 Cervejas Long Neck|Serve 3 pessoas|36|dvs
        Chopp Pilsen 350ml|Bem tirado|14|v
        Guarapá Refrescante Zero Álcool|Guaraná com abacaxi|14|vga`,
    }),
    casa('raiz', 'Raiz & Folha Gastrobar', 'Cozinha botânica', 'Consolação', 4.9, '$$', 'Pratos e drinks em dobro', 'Vale para principais e drinks autorais com selo.', ['certificada', 'clube', 'calmo', 'pet'], '18h às 20h', [0.003, 0.003], {
      Entradas: `Homus de Beterraba com Crudités|Legumes crus da estação|26|vgs
        Coxinha Assada de Batata-Doce & Jaca|Sem fritura|22|vg`,
      Principais: `Bowl Mediterrâneo Falafel & Tahine|Grão-de-bico, folhas e tahine|46|dvg
        Estrogonofe de Cogumelos com Arroz Integral|Creme de castanhas|49|dvg
        Moqueca de Banana-da-Terra|Leite de coco e dendê|52|dvg
        Risoto de Quinoa com Legumes Assados|Sem manteiga|48|dvg`,
      Bebidas: `Gin Botânico com Alecrim|Drink autoral|30|dvg
        Kombucha Artesanal Frutas Vermelhas|Leve e gaseificada, sem álcool|18|vga
        Chá Gelado de Pêssego Natural|Sem açúcar|14|vga`,
      Sobremesas: 'Mousse de Cacau 70% com Abacate|Sem leite|22|vg',
    }),
    casa('vesuvio', 'Forneria Vesúvio', 'Pizzaria napolitana', 'Moema', 4.8, '$$$', 'Spritz em dobro', 'Vale para o Spritz com selo.', ['kids', 'clube'], '18h às 19h30', [-0.003, 0.003], {
      Entradas: `Corniccione com Alecrim e Azeite|Borda assada na hora|24|vs
        Crostini de Gorgonzola e Mel|Doce e salgado|32|ts`,
      Principais: `Margherita Verace|Pizza grande, serve 2|64|ts
        Calabresa Artesanal & Cebola Roxa|Pizza grande sem queijo, serve 2|68|ls
        Marinara Vegana Individual|Alho confitado e orégano|38|v
        Pizza Massa Sem Glúten Caprese|Pizza grande, serve 2|72|gts`,
      Bebidas: `Spritz da Casa|Laranja e espumante|30|dvg
        Suco de Laranja Natural|Espremido na hora|14|vga
        Refrigerante Lata|Gelado|9|vga`,
      Sobremesas: 'Pizza Broto de Chocolate Meio Amargo|Para fechar a mesa|34|ts',
    }),
    casa('fogo', 'Fogo & Brasa Parrilla Social', 'Parrilla e chopp', 'Brooklin', 4.8, '$$$', 'Cortes e chopp em dobro', 'Vale para principais e chopp com selo.', ['vr', 'certificada', 'clube', 'calmo'], '18h30 às 19h30', [0.002, 0.002], {
      Entradas: `Provoleta na Brasa com Orégano|Queijo derretido|38|tgs
        Legumes Grelhados na Parrilla|Azeite e limão|34|vgs`,
      Principais: `Ancho Angus 300g com Legumes na Brasa|Ponto à sua escolha|96|dgl
        Chorizo Premium 300g|Com chimichurri|92|dgl
        Couve-Flor Assada Inteira no Chimichurri|Principal vegetal da casa|58|dvg
        Salmão na Brasa com Aspargos|Grelhado na parrilla|86|gl`,
      Bebidas: `Chopp Pilsen 400ml|Bem tirado|18|dv
        Taça Malbec Argentino|Tinto seco|36|vg
        Água com Gás & Limão Siciliano|Refrescante|10|vga`,
      Sobremesas: 'Panqueca de Doce de Leite Argentino|Flambada na mesa|32|t',
    }),
  ];

  // Delivery simulado: só para as outras categorias da home não ficarem vazias.
  const LOJAS = {
    Mercados: [['Café torrado 500g', 2290], ['Leite integral 1L', 589], ['Pão de forma', 899], ['Banana prata 1kg', 749]],
    Bebidas: [['Água com gás 1,5L', 449], ['Cerveja puro malte, 6 latas', 2394], ['Suco de uva integral 1L', 1690], ['Gelo 5kg', 1290]],
    Farmácias: [['Protetor solar FPS 50', 4990], ['Escova de dentes', 1290], ['Curativos, 40 unidades', 990], ['Sabonete líquido', 1490]],
    Pet: [['Ração para cães 3kg', 6990], ['Areia para gatos 4kg', 2490], ['Petisco dental', 1890], ['Bolinha de borracha', 1590]],
    Shopping: [['Carregador USB-C', 5990], ['Garrafa térmica', 7990], ['Caderno pautado', 2490], ['Fone com fio', 4990]],
  };

  globalThis.DADOS = { BAIRROS, RESTRICOES, TETOS, ESTILOS, DIETAS, TAGS, OCASIOES, PERSONAS, RESTAURANTES, LOJAS, GIFTBACK: 2000, SERVICO: 0.1 };
})();
