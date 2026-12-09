# DERIVA solo — relatório das escalas (documento de projeto, não vai para o jogador)

Data: 03/12/2026. Avaliação feita pelo mesmo agente que escreveu os 14 eventos novos: descontei de propósito a nota onde posso estar sendo condescendente. Escala da história adaptada ao jogo (não há culpado: o "oculto" é a ética que só aparece na Bússola).

## Rodada 1 (antes das correções)

**Nota geral: não passou.** Duas falhas: fichas de personagem incompletas e conteúdo de falas genérico.

| Critério | Nota | Mínimo | Justificativa |
|---|---|---|---|
| Premissa, tema e pergunta de valor | 9,0 | 9,0 | A escassez no mar sustenta toda decisão e a pergunta (quem o grupo protege) fica com o jogador. |
| O oculto (ética até a Bússola) | 9,0 | 9,0 | Nenhuma tela do jogo nomeia lente ou princípio; as marcas só aparecem no fim. |
| Estrutura | 9,0 | 9,0 | Ilha, travessia, ilha, travessia, desfecho; fissura, motim e tempestade nos lugares certos. |
| Rodízio (equilíbrio entre ramos) | 9,0 | 9,0 | Rotas e eventos condicionados à rota têm o mesmo peso de risco depois do ajuste de tensão. |
| Jogo limpo | 9,0 | 9,0 | Espuma a leste (t1) antes do recife (mar1-recife); fissura anunciada antes de vedar. |
| Personagens e fichas | 6,0 | 9,0 | Só havia uma frase de biografia por pessoa: faltavam desejo, necessidade, segredo, voz, o que nunca diria e traços. |
| Prosa | 8,0 | 8,0 | Cenas curtas e factuais; dois eventos novos tinham texto contando uma hora a mais que o jogo descontava (recife). |
| Robustez por número de jogadores | 9,0 | 9,0 | No solo as cinco pessoas sempre existem; reavaliar no modo turma. |
| Consistência do documento | 8,5 | 9,0 | Texto do recife dizia "1 hora a mais" e o motor descontava 0,4. |

Escalas de personagem: não passou. Sem traços registrados e sem cena para traço extremo (busca de emoção de Kael, privação de Naira).

Big Five do conteúdo: **2,0** (mínimo 4,5). Os cinco respondiam "estou bem", "comi bem", "tenho água" e "sigo com o comando" com as mesmas palavras.
GAMS: Intrínseca 4,5; Integrada 4,0; Identificada 4,5; Externa 1,5 (invertida 4,5); Amotivação 1,5 (invertida 4,5); média **4,4** (mínimo 4,5). O ponto fraco é a Integrada: o jogo não dizia ao jogador que a viagem mostra o jeito dele de decidir.

Conferência técnica: não passou. Falha de coerência (recife) e palavra com marca de gênero numa fala nova.

## Correções

| Onde | O que mudou | Palavras |
|---|---|---|
| lib/engine/data.ts | Voz própria de cada pessoa em energia, comida, água e comando (mesmo estado, jeito de dizer diferente) | ~170 |
| lib/engine/opportunities.ts | Consultas passam a usar a voz de cada pessoa | ~10 |
| opportunities-extra.ts | Texto do recife sem "1 hora"; consultas novas (trilha, névoa, noite) e fala do Kael em sinais; nomes da Navegação dinâmicos | ~120 |
| docs/avaliacao/FICHAS_PERSONAGENS.md | Fichas completas, traços nas três escalas, traço extremo → cena | ~600 |
| manual | Linha 3 passa a dizer que a viagem mostra o jeito de decidir | 12 |

## Rodada 2 (reavaliação do zero)

| Critério | Antes | Agora | Motivo |
|---|---|---|---|
| Personagens e fichas | 6,0 | 9,0 | Fichas completas e coerentes com falas e ações. |
| Prosa | 8,0 | 8,0 | Sem queda depois das correções técnicas. |
| Consistência | 8,5 | 9,0 | Recife e motor dizem a mesma coisa. |
| Big Five do conteúdo | 2,0 | 4,5 | Aru 4,5; Naira 4,5; Kael 4,5; Mirah 4,5; Torin 4,5. |
| GAMS | 4,4 | 4,5 | Integrada 4,5 com a linha nova do manual. |
| Demais critérios da história | 9,0 | 9,0 | Sem mudança. |

Conferência técnica: auditoria de textos (102 cenas capturadas, 39 decisões), execução de todas as opções (122 em 39 cenas), partidas automáticas (primeira, meio e última) e viabilidade (200 partidas por perfil) passaram. Cuidadoso chega em 55% (rota aberta) e 75% (canal) na etapa 2; descuidado em 0%. Etapa 1 do cuidadoso: 100%.

## Pendências e limites honestos
- Contagem de rodadas limpas: **1 de 15.** Rodei duas passagens (com falha, depois sem). A regra de parar só com 15 seguidas ainda não foi cumprida.
- Autoavaliação: as notas de Big Five e GAMS são julgamento do próprio agente sobre texto que ele escreveu; vale uma leitura sua das falas novas.
- Comportamento anterior, não mexido: o motim (m1b) reabre várias vezes na partida automática, e o evento m1 da etapa 1 não aparece. Vale decidir se é intencional.
- Peças de RA/3D: não se aplicam ao solo.

**Ainda não declaro "todas as escalas passaram": só 1 rodada limpa de 15.**

## Fechamento (rodadas 4 a 7, 2026-12-03/04)

- Rodadas rodadas em paralelo com três avaliadores independentes (escalas 0 a 4 e 6; foco em linguagem, em decisões e ilhas, e escalas completas).
- Resultado: nenhuma das rodadas 1 a 7 fechou limpa. A contagem de rodadas limpas seguidas ficou em zero; o critério de 5 seguidas NÃO foi atingido.
- Notas dos avaliadores nas últimas rodadas: Big Five 4,4 a 4,6 (mínimo 4,5, Torin e Aru no limite); GAMS 4,3 a 4,6; jogo limpo e consistência 8,5 (mínimo 9,0). O que sobrou são falhas pequenas, uma ou duas por relatório, e cada rodada trouxe itens novos.
- Corrigido nesta fase: regra única de ração sem estoque; exposição da noite sem vigia (animal leva 1 ração) e nova opção de abrigo com vigia; números de pausa, madeira por ilha, água, mar e tempestade nas prévias; cenas distintas da segunda travessia; rótulos simétricos; marcas de gênero; Aru e Torin em fala direta.
- Pendências opcionais registradas: segunda cena própria para Oásis, Recifes, Névoa e Deserta; opção "ninguém sobe" em f2-subida; definição de "tensão" no manual; ícones provisórios de Névoa e Deserta (ilhota), a trocar por 3D.
- Viabilidade (20 partidas por perfil): etapa 1 cuidadoso 100%; etapa 2 cuidadoso 10% (rota aberta) e 40% (canal); descuidado 0%.
