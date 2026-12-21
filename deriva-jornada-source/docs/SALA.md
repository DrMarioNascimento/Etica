# Partida da tripulação (modo sala)

O aparelho do professor é o cérebro: roda um jogo por barco (`lib/sala/partida.ts`), confere a permissão de cada ação e publica a visão do barco em `salas/{codigo}/pub/barco{N}`. Os celulares só mostram e mandam ações.

Fluxo no celular: história e papel → "Procure sua tripulação" (cor e número, também no telão) → "Achei minha tripulação" (a votação só abre quando todas as pessoas presentes acharam) → eleição do capitão (um turno, empate sorteado com sorteio anunciado) → tela de papel detalhada → jogo.

Quem pode o quê: o capitão usa as telas do solo e comanda tudo. As outras pessoas votam (cada uma no próprio celular; quem não é pessoa real vota pela simulação), registram objeção às ordens que receberam e decidem as escolhas da própria função (Remo: ritmo, técnica, postura; Navegação: foco; Casco: ação; Provisões: cota, entrega, repouso, conversa). A escolha da função aparece no diário como "decide", nunca como ordem.

Professor: "Tirar da partida" (abandono ou problema técnico) mantém o lugar; o personagem passa a reagir pela simulação e a pessoa volta com "Voltar para o meu barco" ou "Recolocar". Se sai o capitão, abre nova votação do capitão e o jogo espera. "Repetir a votação aberta" zera os votos da eleição ou da votação de cena. "Nova votação do capitão" abre a eleição a qualquer momento. Se quem faltava votar sai, a votação fecha com quem ficou.

Teste sem navegador: `npx tsx scripts/sala-check.ts [pessoas] [pontos]`.

Pedido de carga: no embarque, cada pessoa com função pede sua água, comida e madeira pelo celular (o capitão não pede). Votação sobre o comando: qualquer pessoa que não seja capitão pode abrir, uma vez por trecho, pelo celular (confirmação em dois passos); a votação custa 1 hora do relógio e, se vencer "trocar", segue para a eleição entre as pessoas.

Barcos: o sistema escolhe o tamanho conforme a turma (de 3 a 5 pessoas, equilibrados (27 pessoas = 6 barcos: 5, 5, 5, 4, 4, 4)), então ninguém fica só observando.

Informação por função: cada celular mostra o painel do próprio cargo (remo: avanço da hora; navegação: distância percorrida; casco: casco, água no barco e fissura; provisões: estoque de água, comida e madeira) e diz a quem perguntar sobre o resto. Todos veem o próprio estado, as cenas, as votações, as ordens e o diário. O documento do barco ainda é o mesmo para todos, então a separação é de tela, não de dados.

Simulador (/simulador): os celulares simulados (parâmetro auto) jogam sozinhos: achar a tripulação, votar, e o capitão simulado conduz a partida.

Manual do "i": a tela das pessoas tem o manual próprio da sala (o botão "i" no topo); o modo solo mantém o dele.

Limites desta etapa: o manual do solo ("você comanda") continua só no solo.

## Notas de conferência (rodadas das escalas, 04/12/2026)

- Votação sobre o comando: em barco com pessoas, só as pessoas abrem (pelo celular); a simulação não abre por elas. A cena automática de motim (m1) só existe sem pessoas definidas.
- Troca de capitão: dois turnos quando há mais de dois nomes (primeiro turno: os dois mais votados passam). Em barco de 3 pessoas, com o capitão fora restam dois nomes e a votação é direta. A escolha do novo capitão vem antes de qualquer outra cena.
- Eleição do capitão: o diário registra o placar, o sorteio (se houve empate) e quem passa a comandar.
- Barco com menos de 5 pessoas: os personagens sem pessoa votam e agem pela simulação, e o manual avisa isso.
- O professor só consegue começar com 3 a 5 pessoas por barco; as telas "sem personagem" ficam só como reserva.

## Navegação por abas e privacidade das barras (04/12/2026)

- Todos os celulares (capitão e demais funções) usam o mesmo topo fixo com cinco botões: Ilha (ou Viagem, Embarque, Resumo), Gente, Estoque, Barco e Diário.
- Cada jogador vê só as próprias barras de energia, hidratação, alimentação e tensão. Dos outros aparecem nome, papel e função, sem números. Exceções: o capitão e quem cuida de Provisões e cuidado enxergam as barras de todo mundo (inclusive no "Espiar" das decisões).
- Estoque e Barco mostram os números só para o capitão e para quem cuida de Provisões e do Casco. Para as demais funções a aba indica com quem falar. A navegação vê a distância na aba Barco.
- A bolinha vermelha de alerta segue a mesma regra: Gente pelas barras que a pessoa enxerga (as próprias, ou as de todos para o capitão e Provisões); Estoque e Barco só para quem cuida deles.
- Casco e água no barco: só o capitão e quem cuida do Casco enxergam os números. Estoque: só o capitão e quem cuida de Provisões e cuidado. Para os demais, as listas de informações, o relatório da hora, o diário, o texto da cena e o "Espiar" omitem esses números (`lib/engine/visao.ts`). A fala de uma personagem que diz o número em voz alta continua, porque é conversa dentro da história.

## Padrão de sala (20/12/2026)
A entrada, o preparo e a condução seguem o padrão dos jogos de sala (PADRAO-ENTRADA-SALA.md do Lab RA), mantendo a sala própria desta edição (coleção `salasEtica`):
- 40 figurinhas sem 🐸 (ninguém repete até 40 pessoas), nome com pelo menos 2 letras;
- três modos de condução: celular + telão (a entrada só libera com o telão conectado), só celular e só telão (o telão é o painel, com menu recolhível);
- manual curto com "Entendi" depois da entrada e botão "i";
- online / sem sinal, expulsar com "Liberar volta", pausar, "Encerrar aula" e "Sair sem encerrar";
- telão com botão de tela cheia sempre visível; `/simulador` com figurinha única por participante simulado.
