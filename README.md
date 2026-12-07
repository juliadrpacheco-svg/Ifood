# Simulador Comer Fora (v10)

Case de candidatura ao GenAI 2027 (AI Builder). Dados fictícios. Não é uma página oficial do iFood.

Portal do case com fluxograma, app guiado dentro de um iPhone e o convite da Julia por QR Code.

## Abrir

- **Sem instalar nada:** dois cliques em `index.html`. Sugestões e textos usam regras, sem IA. A fonte (Outfit, parecida com a Sul Sans do iFood, que é paga) vem da internet. O visual segue carreiras.ifood.com.br/gen-ai.
- **Com IA:** siga a seção "Ligar a IA" e abra http://localhost:3100.

## Ligar a IA

1. Crie uma chave em https://aistudio.google.com/apikey.
2. Crie um arquivo `.env` com a linha `GEMINI_API_KEY=sua_chave`.
3. Feche o servidor, se estiver aberto, e rode `npm run dev`.
4. No simulador, peça "Achar nosso lugar". O painel mostra "IA: Ligada. A última resposta veio do Gemini."

Na Vercel, cadastre `GEMINI_API_KEY` em Settings > Environment Variables e publique de novo. Nunca suba o `.env`.

## Convite por QR Code

- O link é o endereço do site com `?convite=julia-hh`.
- O QR Code só aparece com o site publicado, porque um celular não abre o `localhost` do computador. Até lá, use "Abrir convite em nova aba".
- Cada celular calcula a própria mesa de 11. Não há servidor guardando a sala: a tela do computador só se atualiza quando a resposta vem de outra aba do mesmo navegador.
- O link completo pode ter até 106 caracteres.

## O que é real e o que é simulado

| Parte | Como funciona |
|---|---|
| Restrições, preços, pares em dobro, match | Calculado em `js/motor.js` |
| Pedido sugerido no concierge | Com chave, a IA escolhe entre os itens compatíveis e o motor confere o teto. Sem chave, regras que cruzam gosto, restrição e orçamento |
| Teto de cada um | Ficam no navegador. Não vão para o servidor nem para a IA. Depois que todos respondem, o painel ao lado do iPhone mostra o menor teto do grupo, sem nome; essa visão é da banca |
| Troca de prato e bebida | A pessoa escolhe entre o que pode comer, e a conta se refaz. Pode passar do próprio teto, com aviso, mas não estourar o teto dos outros |
| Taste Graph | Perfis fictícios e comparação por palavras do cardápio, sem embeddings |
| Pedido e pagamento no salão | Fora do app, de propósito: o app sugere e divide a conta, o garçom anota e a casa cobra |
| Votos, check-in, delivery, VR, reservas, cashback | Simulados |

## Dados guardados

O rolê em andamento, as visitas, os cupons e o cashback ficam no `localStorage` do navegador. No convite, ficam as respostas da pessoa. Nada disso vai para um servidor.

## Regras

- **Restrições alimentares nunca são ignoradas.** Celíaco exige preparo separado, não só um prato sem glúten.
- **Em dobro:** a cada 2 itens com selo da mesma categoria, o de menor valor sai de graça. O desconto é rateado entre quem pediu item com selo. Pizza grande e picanha servem 2; o balde serve 3; a porção da mesa serve 4.
- **Sai com quanto:** o prato e a bebida mais em conta que servem para cada um, mais 10% de serviço. A média cabe no menor teto do grupo, e a parte de cada um no próprio teto.
- **Match (0 a 100):** gosto 45, ocasião 25, economia 10, deslocamento 10, nota 10. Cada gosto vale o número de pedidos em 90 dias. Quem diz a vontade do dia pesa 5 vezes mais no gosto.
- **Segunda parada (Esquenta e Tour):** só aparece se couber no teto de todos.
- **Impasse:** só sugere saídas que já foram recalculadas e resolvem.

## Testes

`npm test`
