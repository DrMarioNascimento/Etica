# DERIVA: instruções para quem altera este projeto

Antes de criar ou mudar qualquer cena, opção, texto de interface, consequência, votação, bússola, regra do motor ou ícone com significado, leia `docs/BASE_ETICA_E_ESCRITA.md`. Ele resume o GDD v3 (`data/DERIVA_GDD_v3.pdf`), que é o documento mestre e manda em caso de dúvida. A seção 8 do guia lista o que já está implementado e o que falta.

Regras que valem sempre:

- Durante a partida o jogo mostra fatos e tensão. Teorias, lentes e conceitos só aparecem depois do desfecho (Bússola, diário, reflexão).
- Opções são ações executáveis, com tamanho e tom parecidos. Sem justificativa no rótulo, sem rótulo filosófico, sem adjetivo avaliativo, sem classificação de emoção, sem destaque ou cor de acerto/erro.
- O jogo nunca aponta o alvo da ação (quem come, quem vigia, quem sobe). Quem decide escolhe a pessoa, vendo as barras de todos sem ordenação.
- Prévias de opção descrevem o que o motor executa e o que gasta (tempo, estoque, quem precisa estar a bordo). Não anunciam ganhos nem resultados futuros.
- Consequências são narradas como acontecimento, sem interpretação ética.
- Votos: regra de desempate e efeito aparecem antes do voto. O registro separa voto individual, resultado e ordem dada pelo capitão. Posições simuladas dependem do estado do jogo, nunca de um personagem fixo.
- `observes` lista as lentes que a cena permite discutir. `marks` descreve fatos da decisão, nunca qualidades da pessoa. Lentes: virtudes, dever, consequencias, cuidado, discurso. Princípios: autonomia, beneficencia, nao-maleficencia, justica. Não existe lente de emoção.
- Sem cronômetro, contagem regressiva ou urgência de interface. Prazos só vêm do mundo (maré, pôr do sol, onda).
- Textos das telas em segunda pessoa, coloquiais e sem marca de gênero (sem "ele/ela", "cansado/cansada", "sozinho/sozinha"; use o nome ou "a pessoa").
- Pontos éticos, lentes, Bússola, objeções e votos nunca entram em vitória, desgaste, ranking ou competição.
- Ordem do capitão vale na hora, sem aceite. Objeção é só registro.
- Rode a lista de verificação da seção 6 do guia antes de concluir a tarefa.

Ferramentas de validação (rode com `npx tsx` depois de mexer em texto ou motor): `scripts/playthrough.ts [first|last|mid]` (partida automática pelas duas ilhas), `scripts/scene-check.ts` (executa toda opção de toda cena, inclusive votações) e `scripts/viability.ts [n]` (taxas de chegada, perdas e interrupção por rota para um jogador cuidadoso e um descuidado), `scripts/audit-texts.ts` (palavras proibidas, justificativa no rótulo, tamanhos de opção, prévias que anunciam ganho, marks que descrevem qualidade da pessoa). Cena nova entra em `scripts/states.ts` se precisar de estado especial. No mar, as funções ficam em `lib/engine/sim.ts` (`advanceHour`, `controls`, `assignFunctions`) e a interface em `components/game/function-cards.tsx`.
