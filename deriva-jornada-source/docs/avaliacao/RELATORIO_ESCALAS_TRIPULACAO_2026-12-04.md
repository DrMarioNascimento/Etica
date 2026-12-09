# Relatório das escalas — DERIVA, modo tripulação (encerrado a pedido do autor)

Data: 04/12/2026. Método igual ao do solo: três avaliadores independentes e somente leitura por rodada (linguagem e conteúdo; regras e fluxo com testes de estresse; escalas completas), correção das obrigatórias, contagem de rodadas limpas reiniciada a cada correção.

## Situação
- Rodadas executadas: 14 (a 14ª ficou incompleta: 2 de 3 avaliadores entregaram).
- Rodadas limpas seguidas: 0 de 5. O autor encerrou as rodadas antes do critério de parada.
- Tendência: as obrigatórias caíram de vários itens por avaliador (rodadas 1–9) para 1 a 2 por avaliador (rodadas 12–14), todas pequenas.
- Testes automáticos no último build publicado (commit 67b7aa5): sala-check 5 4, 4 3, 3 3 e 5 3 OK; audit-texts e scene-check limpos; ~1.500 partidas aleatórias de 3 a 6 pessoas sem trava nem exceção.

## Notas (último avaliador completo)
Premissa, oculto, estrutura, equilíbrio entre barcos, jogo limpo, personagens, robustez 3/4/5: 9,0. Prosa 8,0. Big Five do conteúdo 4,5. GAMS 4,5 (no limite; sem a ilha passiva na conta).

## Pendências da rodada 14 (não corrigidas)
Obrigatórias apontadas:
1. Plurais com "(s)" e números 1 no diário e no celular: `opportunities.ts` 218, 299, 317, 333, 343, 955, 1250, 1588, 1594; `opportunities-extra.ts` 579, 850, 971–974, 1156, 1314, 1384; `tripulante.tsx` 366 ("hora(s)"); `orders-panel.tsx` 20. Lista sem "e" em `opportunities.ts` 333.
2. `rules.ts` 346: a dica de Provisões diz que a pessoa repousa, mas o motor só deixa escolher quem repousa. Trocar por "escolhe quem repousa".
3. Votação sobre o comando aberta por uma pessoa na 1ª ilha marca `c1-capitao` como visto e a votação automática da 2ª ilha não abre. Decidir: mudar o código (tirar o id de `seenOpportunities` após o voto) ou ajustar o BASE_ETICA §8 e o SALA.md.

Retoques opcionais acumulados: ilha passiva para quem não comanda (decisão de desenho, afeta GAMS); "cédula"→"voto" e "mediana"→"valor do meio"; dividir o item 4 do manual da sala e dar um gancho de curiosidade; sorteio de empate misturar o número do barco; qualquer pessoa poder confirmar "Seguir o resultado"; avisos no painel do professor quando um botão é recusado; "voteRule" anunciar o ganho do voto; "Fora de combate" → "Sem condição de atuar"; Casco mostrando madeira; telas mais visuais (ícones por função); capitalizar a cor em "Barco 1 · vermelho".

Decisões fixas do autor respeitadas: vozes sem pessoa votam; "capitão" e "professor" como títulos; reflexão final compartilhada por barco; separação de informação só de tela; vale a última escolha entre ordem e função.
