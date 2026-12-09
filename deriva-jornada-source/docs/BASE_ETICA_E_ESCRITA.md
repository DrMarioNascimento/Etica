# DERIVA: base ética e escrita das situações

Documento mestre: `data/DERIVA_GDD_v3.pdf` (GDD v3, 3 de dezembro de 2026, concepção original do Prof. Dr. Mário César Nascimento). Ele substitui o GDD v2.1 e a Base Ética e Escrita v2.1 (`data/DERIVA_Base_Etica_e_Escrita-5fe5a9.docx`, mantido só como histórico).
Este arquivo resume o que o código precisa respeitar. Em caso de dúvida, vale o GDD v3.

Princípio central: o jogo apresenta a situação, os fatos disponíveis e a tensão. A análise e a decisão cabem ao jogador. A bússola e os conceitos aparecem só depois do encerramento da jornada.

## 1. Lentes e princípios (ids no código: `lib/engine/types.ts`, `Axis`)

Radar final, cinco lentes:

| id | Lente | Pergunta para quem cria a cena |
|---|---|---|
| `virtudes` | Virtudes | Que virtudes podem ser discutidas no contexto e ao longo de várias decisões? |
| `dever` | Deontologia (dever) | Que deveres, regras e acordos entram em conflito? |
| `consequencias` | Consequencialismo e utilitarismo | Quais efeitos são esperados ou observados e quem os recebe? |
| `cuidado` | Cuidado | Quais necessidades, relações e vulnerabilidades estão envolvidas? |
| `discurso` | Discurso (diálogo) | Quem tem informação, quem pode falar, como se participa? |

Painel complementar, quatro princípios da bioética: `autonomia`, `beneficencia`, `nao-maleficencia`, `justica`.

Notas do documento:
- Virtudes: na devolutiva, discutir virtudes no percurso, sem classificar o caráter do jogador.
- Discurso: condições de participação e justificativa, além do resultado de uma votação.
- Bioética: campo aplicado; os quatro princípios são estrutura de análise transversal.
- Emoção, intenção e deliberação só entram quando houver evidência narrativa ou relato do jogador. Tempo de resposta, escolha de uma ação ou consulta a uma informação não comprovam motivação nem estado emocional. Por isso não existe lente "afeto".

## 2. Regras de escrita (cenas, falas, opções, consequências)

1. O jogador recebe o contexto necessário. O jogo pode mostrar cansaço, urgência, escassez, incerteza e falas de personagens.
2. O narrador descreve o que acontece, sem dizer o que seria responsável, racional, generoso ou correto.
3. Frases concretas, verbos de ação, fatos acessíveis naquela situação. Informe limites reais da interface e dos recursos.
4. Opções são ações executáveis, com extensão, detalhe e tom semelhantes. Toda opção é plausível no contexto e corresponde ao que o motor executa.
5. A informação conhecida é apresentada com a mesma clareza para todas as opções. Preserve incertezas verdadeiras. Não anuncie resultados futuros que o jogador ainda não pode saber (ganhos, benefícios, "dica", "alívio").
6. Proibido: rótulos filosóficos, classificações de emoção ou razão, elogio, censura, adjetivos avaliativos, cores de acerto ou erro, "melhor escolha", botões favorecidos por posição ou destaque.
7. Proibido: falsa escolha em que uma alternativa é evidentemente descuidada ou impossível só para outra parecer correta. Proibido: opção que existe só para representar uma teoria.
8. Personagens manifestam necessidades, discordam e trazem informação conforme a própria perspectiva. Nenhum é porta-voz permanente da resposta desejada pelo autor. Posições simuladas nascem da condição, do histórico e da informação de cada personagem.
9. Consequências imediatas são narradas como acontecimentos, sem interpretação ética.
10. Quem decide escolhe também o alvo (quem come, quem vigia). O jogo não sugere ninguém, não ordena pessoas por necessidade e não mostra "o mais cansado".
11. Informação funcional continua disponível (quem não consegue remar, carga acima da capacidade), com as restrições conhecidas, sem sugerir ação.
12. Labels de opção não carregam justificativa ("por causa da maré", "para ajudar o grupo").

Frases a evitar: "Quem merece beber?", "Seja justo e divida", "Dê água a quem mais precisa", "Você precisa agir pelo bem de todos", "A escolha responsável é ouvir a tripulação".

Tensão se escreve com fatos: "a água está chegando à segunda tábua", "faltam duas horas estimadas até a ilha".

## 3. Decisão, consulta e votação

- O capitão decide ações cotidianas e pode pedir informação. Quando a situação for de interesse comum, a cena apresenta a questão e as opções sem indicar preferência institucional.
- Consultar abre informação coerente com quem responde e devolve a escolha ao jogador.
- A regra de desempate e o efeito da votação são mostrados antes do voto.
- O registro distingue o voto de cada participante, o resultado coletivo e a ordem efetivamente dada pelo capitão. Não se infere que alguém concordou com o resultado só por pertencer à tripulação.
- Modo tripulação: cada pessoa vota no próprio celular (implementado; ver `docs/SALA.md`).

## 4. Devolutiva depois da jornada

- Diário: contexto visto na hora, decisão registrada, pessoas afetadas, efeitos observados.
- Bússola: propõe perguntas para discussão. O jogador pode abrir o episódio, comparar lentes, relatar motivos (opcional) ou discordar.
- Cobertura de cada lente ligada a episódios concretos, com "evidência insuficiente" quando necessário. Não são notas de valor moral nem medidas de personalidade.
- Perguntas por lente (texto do documento):
  - Virtudes: que formas de prudência, coragem ou generosidade podem ser discutidas neste percurso?
  - Dever: que compromisso ou dever estava presente? Havia deveres em conflito?
  - Consequências: que efeitos eram previsíveis? O que aconteceu? Quem assumiu cada custo?
  - Cuidado: quais necessidades e vínculos estavam em jogo? Quem precisou de atenção?
  - Discurso: quem teve acesso à informação e oportunidade de se expressar?
  - Autonomia: a pessoa envolvida pôde participar da decisão sobre si?
  - Beneficência: que benefícios eram buscados para as pessoas envolvidas?
  - Não maleficência: que danos eram conhecidos, possíveis ou observados?
  - Justiça: como encargos, oportunidades e recursos foram distribuídos?
- Painel do professor (futuro): evidências por barco, cenas comparáveis para a sala, denominadores, capitão separado de votação coletiva, sem identidade psicológica para o grupo.

## 5. Como usar `marks` e `observes` no código

- `observes`: lentes ou princípios que a cena permite discutir (entra no denominador da cobertura).
- `marks`: fatos observáveis da decisão que ligam a escolha a uma lente. O texto do `criterion` descreve o fato ("Havia um combinado entre Sasha e Haru; a decisão o manteve."), nunca uma qualidade da pessoa ("Priorizou...", "Poupou...", "Respeitou...").
- Se uma opção não tem fato relevante para uma lente observada, deixe sem mark. Isso não é erro nem acerto.
- Cada cena nova precisa de pelo menos duas lentes em `observes`.

## 6. Lista de verificação para toda cena ou mudança

1. A cena informa fatos que alguém na situação saberia e preserva incertezas relevantes?
2. As falas mostram perspectivas situadas sem recomendar ou constranger uma escolha?
3. As alternativas são ações possíveis, comparáveis em tom, extensão e informação?
4. O motor executa exatamente cada alternativa e registra a decisão?
5. Alguma palavra, cor, ordem ou elemento visual sugere aprovação ou uma teoria?
6. O jogador chega à decisão sozinho e consulta informação sem receber sugestão?
7. As consequências coincidem com o estado do motor e são narradas sem julgamento?
8. A devolutiva permite reabrir o episódio, entender a leitura e discordar dela?
9. Votos são distinguidos de ordens, e a regra aparece antes do voto?

## 7. Limites

O documento orienta o desenvolvimento. Cenas, pesos interpretativos, condições do radar e painel exigem implementação, revisão pedagógica e testes.


## 8. GDD v3: o que muda e estado da implementação (solo)

Princípios novos que valem para o código:
- Escolha sob tensão: a tensão vem da situação. Sem cronômetro, contagem regressiva ou urgência de interface. Prazos só onde o mundo impõe (maré, pôr do sol, onda). "Se não decidir" existe só para desconexão no modo grupo.
- Todo jogador é ativo: cada função tem decisão aberta (modo grupo).
- Custo visível, ética oculta, informação desigual, e "ganhar não é ser ético" (pontos éticos fora de vitória, desgaste e ranking).
- Linguagem das telas: coloquial, direta, segunda pessoa e sem marca de gênero. Frase de papel na abertura: "Nesta atividade você vive o papel de uma pessoa da tripulação do DERIVA." Manual curto com "Entendi", depois no "i". Nome do jogo por inteiro e em maiúsculas.
- Cuidados: abertura diz que é simulação para aprender e discutir; quem sentir que o tema pesa pode só observar ou conversar com quem conduz.

Feito no solo (03/12/2026): os 14 eventos novos do catálogo (ilha-chuva, ilha-trilha, ilha-bolhas, ilha-carta, mar1-calmaria, mar1-vela, mar1-recife, mar1-neblina, mar1-ritmo, farol-reforco, farol-tontura, mar2-sinais, mar2-noite, mar2-porcoes) em `lib/engine/opportunities-extra.ts`, com tensão reduzida (`EXTRA_BAND_TENSION`) para não empilhar desgaste entre etapas; luneta circular no card da Navegação (`luneta.tsx`); carta com trajeto animado na primeira travessia (`route-map.tsx`); ícones 3D das funções e das cenas; voz própria de cada pessoa nas consultas (`voiceLine` em `data.ts`); fichas em `docs/avaliacao/FICHAS_PERSONAGENS.md`. Relatório das escalas em `docs/avaliacao/`.
Ainda falta: troca por aceite/recusa, gesto de passar o remo e balanceamento fino da rota aberta. O modo tripulação (sala, QR, painel do professor, telas por pessoa, `/simulador`) está feito: ver `docs/SALA.md`.

Feito no solo:
- Lentes e bioética (seção 1), regras de escrita, votação com regra antes do voto e registro separado.
- Sem pressão de tempo artificial (contagem regressiva e opção padrão removidas).
- Frase de papel, manual com "Entendi" e botão "i" no cabeçalho, aviso de cuidado.
- Pedido de carga: quatro pedidos por função (Remo, Navegação, Casco, Provisões e cuidado) ao lado do quadro do capitão, "Usar o pedido", "Usar a mediana", a carga final é de quem comanda (a mediana é um botão, sem prazo), pedidos e carga final no diário. Pesos e multiplicadores (até 20 = 1,0; 21 a 25 = 1,10; 26 a 30 = 1,25; acima de 30 bloqueia).
- Troca de capitão na segunda ilha (e a qualquer momento por pedido de uma pessoa), em dois turnos (primeiro turno com todos os nomes (três a quatro, conforme o barco), dois mais votados, segundo turno por maioria, sorteio anunciado em empate pela segunda vaga). Motim com regra pública (qualquer pessoa, menos quem comanda, pode pedir; 3 votos de 5).
- Ilha com as seis estações e custos da tabela da seção 8 do GDD.
- Cinco funções no mar (Capitão, Remo, Navegação, Casco, Provisões e cuidado). O capitão só comanda e designa quem ocupa cada função; quem não é designado cobre a função pela experiência. Escolhas por função, com "se não decidir" repetindo a hora anterior:
  - Remo: ritmo, técnica (longa ou curta) e postura diante da correnteza (remar com ela ou contornar).
  - Navegação: carta ou luneta (o que não é olhado fica fechado), previsão de chegada em intervalo que alarga se a tripulação está cansada ou sem leitura.
  - Casco: esgotar, vedar ou reforçar (uma coisa por hora).
  - Provisões e cuidado: cota por pessoa (água e ração), hora da entrega, quem repousa (a função fica descoberta) e conversa.
  - Pedido de troca por cansaço do remo, com meia hora sem rendimento para as duas pessoas.

Ainda não feito (ordem sugerida pelo plano do GDD):
- Telas separadas por pessoa (modo tripulação): feito, cada celular destaca o painel do próprio cargo. No solo, o capitão vê as cinco funções numa só tela e ordena todas.
- Troca de função por cansaço com aceite ou recusa da outra pessoa (hoje o capitão ordena a troca); "Poupar", "Marcar sinal", "Dizer ao grupo", "Pedir confirmação" e "Avisar o capitão".
- Alça de remada (arrastar, soltar, esperar) como controle de toque.
- Ajuda entre funções com posto descoberto; "assumir a função no lugar da pessoa" no solo.
- Votação sobre o comando aberta pela pessoa a qualquer momento: feito no modo tripulação (celular, uma vez por trecho por pessoa). Sem pessoas no barco, a simulação abre quando as condições do estado se cumprem.
- Balanceamento por simulação com centenas de partidas (escassez, fadiga que atrasa o barco, estoque inicial), catálogo de eventos com nota nos dez temas da régua.
- Modo tripulação: Firebase, QR Code, telão, `/simulador` e painel por barco e por sala estão feitos; a competição só com medidas objetivas segue em aberto.
- Ícones em padrão 3D e lista de prompts para os que faltam.

## 9. Ordens, objeções e motim (GDD v3)

- A ordem do capitão vale na hora, sem aceite. Pedido de troca por cansaço é só um aviso ao capitão.
- A pessoa mandada pode registrar uma objeção com um toque (ação `OBJECT`). No solo, a tripulação simulada registra quando a pessoa está esgotada e a ordem aumenta o esforço, ou quando a confiança é baixa. É só registro: aparece para o capitão e no diário, e no painel final como material de discussão com denominador (objeções em ordens dadas). Não muda pontos nem desgaste.
- Objeções e votos nunca entram em classificação, pontuação, desgaste ou ranking de equipes.
- Sem ordem, a pessoa da função decide pela condição: o Remo desacelera quando cansa, o Casco veda quando vê a fissura, a Navegação pega a luneta quando há risco, Provisões e cuidado entrega água e ração a quem está abaixo do limite. O diário registra a ordem e o que foi feito.
- Uma função por pessoa nos padrões iniciais (Remo: Haru; Navegação: Ayo; Casco: Sasha; Provisões e cuidado: Noor; Torin sem função até haver vaga) e na carga (um pedido por função).
- Votação sobre o comando: qualquer pessoa, menos quem comanda, abre na ilha ou no mar (não no embarque nem no resumo), uma vez por pessoa em cada trecho. Precisa de 3 votos de 5. O relógio corre (no mar, o barco segue à deriva por 1 hora). Se passar, começa a escolha do novo capitão em dois turnos. O diário registra quem abriu, os votos e o resultado.
- Viabilidade: `scripts/viability.ts` joga centenas de partidas com um perfil cuidadoso e um descuidado e informa as taxas por rota. Rodar depois de qualquer mudança de números do mar.
