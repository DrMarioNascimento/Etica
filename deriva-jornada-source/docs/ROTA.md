# Rota da travessia: 3, 4 ou 5 pontos

A saída é sempre a **Ilha do Recomeço** e a chegada é sempre o **continente**. Entre os dois ficam as ilhas do meio, sorteadas sem repetir.

| Pontos | Ilhas no meio | Solo | Tripulação | Duração estimada* |
|---|---|---|---|---|
| 3 | 1 | não | sim | solo 30–40 min · sala 50–70 min |
| 4 | 2 | sim | sim | solo 45–55 min · sala 75–90 min |
| 5 | 3 | sim | sim | solo 60–75 min · sala 100–120 min |

*Estimativas a partir de partidas simuladas, ainda sem medição com turma.

- Solo: o jogador escolhe 4 ou 5 pontos na tela inicial. Cada partida sorteia as suas ilhas.
- Tripulação: o professor escolhe 3, 4 ou 5 pontos na sala (`lobby.pontos`) e a sala guarda uma semente (`lobby.semente`). Todos os barcos usam a mesma semente e fazem o mesmo trajeto, para poderem ser comparados.
- Estado do jogo: `points`, `route` (ilhas do meio, em ordem), `stop` (ponto atual, 1 = Recomeço) e `island` (ilha de referência: a atual, ou o destino durante a travessia).
- `newGame(mode, seed, points)` sorteia a rota com `drawRoute`. `NEW_GAME` no reducer inicia uma partida nova.
- Travessia final (até o continente): canal 14 e rota aberta 16 unidades, com a tempestade do céu sorteado. Travessias intermediárias: canal 10 e aberta 12, sem tempestade.
- A partir da 3ª ilha, a tripulação acorda mais recuperada e junta +4 águas e +3 rações (ver `startNextIsland`). Foi o ajuste que deixou a travessia final de 4 e 5 pontos com viabilidade parecida com a de 3 pontos.
- Cenas genéricas das etapas 2 voltam a cada ilha (lista `REPEATABLE` em `sim.ts`).
- Testes: `DERIVA_POINTS=5 DERIVA_MODE=grupo npx tsx scripts/viability.ts 60`.
