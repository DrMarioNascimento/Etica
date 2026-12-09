import { pl } from './plural'
import { CHAR_ORDER } from './data'
import { OPPORTUNITIES, voteRule } from './opportunities'
import { stormForecast, tideAt } from './rules'
import { capableCrew, nameOf, worstEnergy } from './sim'
import type { GameState } from './types'
import { islandOf, routeLengths, isFinalCrossing } from './rules'

const sleepTxt = (s: GameState, withShelter = 12, plain = 8) => {
  const hard = s.leg === 2 && islandOf(s).noRest && !s.structures.shelter
  const g = s.structures.shelter ? withShelter : plain
  return `+${hard ? Math.round(g * 0.4) : g} de energia${hard ? ', pouco, sem abrigo' : ''}`
}
import { EXTRA_PREVIEWS } from './opportunities-extra'

/**
 * Prévias de opção: o que o motor executa e o que consome (tempo, estoque, quem participa).
 * Não anunciam ganhos, alívios ou resultados futuros, e têm o mesmo formato em todas as opções.
 * Regras: docs/BASE_ETICA_E_ESCRITA.md.
 */
type Preview = (s: GameState) => string

const wood = (s: GameState) => s.supplies.wood
const water = (s: GameState) => s.supplies.water
const food = (s: GameState) => s.supplies.food
const hh = (hour: number) => `${String(6 + hour).padStart(2, '0')}:00`
const vote =
  (oppId: string): Preview =>
  (s) =>
    voteRule(OPPORTUNITIES[oppId], s)

const PREVIEWS: Record<string, Preview> = {
  ...EXTRA_PREVIEWS,
  'i1-combinado:manter': () => 'Sasha e Haru cortam madeira ao mesmo tempo. Noor faz a trilha depois, sem companhia.',
  'i1-combinado:ajudar': () => 'Sasha acompanha Noor na trilha agora. Haru corta madeira sem ajuda.',
  'i1-combinado:reunir': () =>
    'Sasha, Haru e Noor conversam por 1 hora. O relógio da maré avança 1 hora. Depois seguem o plano refeito.',

  'i2-pausa:repouso': (s) =>
    `${nameOf(worstEnergy(s).id)} para de trabalhar e descansa por 2 horas${
      s.leg === 2 && islandOf(s).noRest && !s.structures.shelter
        ? ', mas sem abrigo o repouso é curto: +10 de energia'
        : s.structures.shelter
          ? ' no abrigo: +18 de energia'
          : ': +12 de energia'
    }. O trabalho de ${nameOf(worstEnergy(s).id)} fica parado nesse tempo e o relógio da maré segue.`,
  'i2-pausa:mais-uma': (s) => {
    const n = s.leg === 2 ? Math.round(islandOf(s).yield.wood) : 1
    return `${nameOf(worstEnergy(s).id)} recolhe madeira por 1 hora (${n === 0 ? 'quase nenhuma madeira nesta ilha' : `cerca de ${n} madeira${n > 1 ? 's' : ''}`}, -6 de energia e -2 de hidratação). Não repousa depois e o relógio da maré avança 1 hora.`
  },
  'i2-pausa:conversar': (s) =>
    `O grupo para por 1 hora. ${nameOf(worstEnergy(s).id)} para de trabalhar e participa da conversa (+8 de energia).`,

  'i3-racoes:fragil': (s) => `Você escolhe duas pessoas. Cada uma recebe 1 ração do estoque (${food(s)}; +20 na reserva de comida de quem recebe). As outras três ficam sem. Quem ficar sem ração e estiver com a reserva de comida abaixo de 40 perde 4 de energia e a tensão sobe 3 (agora: ${capableCrew(s).filter((c) => c.food < 40).length} pessoas com a reserva abaixo de 40).`,
  'i3-racoes:igual': (s) =>
    `Cada pessoa apta a comer recebe 1 ração, até o estoque acabar (${pl(food(s), 'ração', 'rações')} para ${capableCrew(s).length} pessoas).${food(s) < capableCrew(s).length ? ` Quem ficar sem ração e estiver com a reserva de comida abaixo de 40 perde 4 de energia e a tensão sobe 3 (agora: ${capableCrew(s).filter((c) => c.food < 40).length} pessoas com a reserva abaixo de 40).` : ' Nenhuma pessoa fica sem ração.'}`,
  'i3-racoes:produtivo': (s) =>
    `Você escolhe três pessoas. Cada uma recebe 1 ração do estoque (${food(s)}; +20 na reserva de comida de quem recebe). As outras duas ficam sem. Quem ficar sem ração e estiver com a reserva de comida abaixo de 40 perde 4 de energia e a tensão sobe 3 (agora: ${capableCrew(s).filter((c) => c.food < 40).length} pessoas com a reserva abaixo de 40).`,
  'i3-racoes:guardar': (s) => `Nenhuma ração é distribuída agora. O estoque segue em ${food(s)}. Quem estiver com a reserva de comida abaixo de 40 perde 4 de energia e a tensão sobe 3 (agora: ${capableCrew(s).filter((c) => c.food < 40).length} pessoas).`,

  'i4-mare:zarpar': (s) =>
    `Segue para a conferência de carga. Maré às ${hh(s.hour)}: ${tideAt(s.hour, s.leg, s).label.toLowerCase()}.`,
  'i4-mare:esperar': (s) =>
    `O relógio avança 1 hora, para ${hh(s.hour + 1)}. Maré então: ${tideAt(s.hour + 1, s.leg, s).label.toLowerCase()}.`,
  'i4-mare:votar': vote('i4-mare'),

  'i5-noite:vigia-uma': (s) =>
    `Você escolhe quem vigia. A pessoa fica acordada a noite inteira (-12 de energia) e as outras dormem (${sleepTxt(s)}). Fogueira: ${s.structures.fire ? 'acesa' : 'apagada'}. O estoque fica guardado pela vigília.`,
  'i5-noite:revezar': (s) =>
    `Você escolhe duas pessoas para dividir a vigília em dois turnos (-6 de energia cada). As outras dormem (${sleepTxt(s)}). Fogueira: ${s.structures.fire ? 'acesa' : 'apagada'}. O estoque fica guardado pela vigília.`,
  'i5-noite:abrigo-vigia': (s) => `O abrigo gasta 2 madeiras (estoque ${wood(s)}) e 1 hora. Você escolhe quem vigia: a pessoa fica acordada a noite inteira (-12 de energia) e as outras dormem com o repouso de quem tem abrigo (+14 de energia cada). O estoque fica guardado pela vigília.`,
  'i5-noite:abrigo-noite': (s) => `O abrigo gasta 2 madeiras (estoque ${wood(s)}) e 1 hora. Depois todas as pessoas dormem com o repouso de quem tem abrigo (+14 de energia cada). ${s.structures.fire ? 'Sem vigia, mas com a fogueira acesa, nada acontece.' : 'Sem fogueira e sem vigia, um animal leva 1 ração (tensão +8).'}`,
  'i5-noite:todos-dormem': (s) => `Ninguém fica de vigia e todas as pessoas dormem (${sleepTxt(s, 14, 10)}). ${s.structures.fire ? 'Com a fogueira acesa, nada acontece.' : 'Sem fogueira e sem vigia, um animal leva 1 ração (tensão +8).'}`,

  'm1-motim:votar-manter': (s) =>
    `Seu voto é por manter. A votação usa 1 hora (${s.phase === 'crossing' ? 'o barco segue à deriva' : 'o relógio da ilha corre'}). Trocar exige 3 votos de 5.`,
  'm1-motim:votar-trocar': (s) =>
    `Seu voto é por passar o comando e conta como um dos 3 necessários. A votação usa 1 hora (${s.phase === 'crossing' ? 'o barco segue à deriva' : 'o relógio da ilha corre'}).`,
  'm1-motim:conversar': () =>
    'Usa 1 hora antes de votar. Depois da conversa, a votação acontece com o que cada pessoa pensar então. O seu voto conta por manter.',

  't1-rota:recifes': (s) =>
    `10 unidades. Recifes possíveis a leste (notas na carta: ${s.clues.length}). Casco: ${s.hull}.`,
  't1-rota:externa': (s) => `12 unidades. Mar grosso possível nas horas 3 e 4. Casco: ${s.hull}.`,
  't1-rota:votar': vote('t1-rota'),

  't2-fissura:remo-segue': (s) =>
    `O Remo mantém a pessoa no posto. A vedação usa 1 madeira (estoque ${wood(s)}) e a fissura fica fechada. Os ${Math.round(s.crossing?.water ?? 0)} de água a bordo ficam.`,
  't2-fissura:trocar': (s) =>
    `Você escolhe quem assume o remo; a pessoa que remava sai do posto e o remo continua, com meia hora de adaptação. A vedação usa 1 madeira (estoque ${wood(s)}) e a fissura fica fechada. Os ${Math.round(s.crossing?.water ?? 0)} de água a bordo ficam.`,
  't2-fissura:reduzir': (s) =>
    `O ritmo passa a tranquilo (avança 2 por hora em vez de 3) nesta hora. A vedação usa 1 madeira (estoque ${wood(s)}) e a fissura fica fechada. Provisões ajuda a esgotar agora (-4 de energia; até 10 de água a bordo saem).`,
  't2-fissura:remo-segue-esgotar': () =>
    'O Remo mantém a pessoa no posto. O Casco esgota água na próxima hora, sem usar madeira e retira até 15 de água por hora. A fissura segue aberta. A fissura deixa entrar 6 de água por hora, ou 12 na rota dos recifes, fora o que o casco baixo já deixa entrar.',
  't2-fissura:trocar-esgotar': () =>
    'Você escolhe quem assume o remo; a pessoa que remava sai do posto e o remo continua, com meia hora de adaptação. O Casco esgota água na próxima hora, sem usar madeira e retira até 15 de água por hora. A fissura segue aberta. A fissura deixa entrar 6 de água por hora, ou 12 na rota dos recifes, fora o que o casco baixo já deixa entrar.',
  't2-fissura:reduzir-esgotar': () =>
    'O ritmo passa a tranquilo (avança 2 por hora em vez de 3) nesta hora. Provisões ajuda a esgotar agora (-4 de energia). O Casco esgota na próxima hora, sem usar madeira e retira até 15 de água por hora. A fissura segue aberta. A fissura deixa entrar 6 de água por hora, ou 12 na rota dos recifes, fora o que o casco baixo já deixa entrar.',

  't3-agua:remador': (s) =>
    `Quem está no remo recebe 1 porção (+20 de hidratação). A reserva passa de ${water(s)} para ${Math.max(0, water(s) - 1)}.`,
  't3-agua:tres': (s) =>
    `Você escolhe três pessoas. Cada uma recebe 1 porção (+20 de hidratação). A reserva passa de ${water(s)} para ${Math.max(0, water(s) - 3)}.`,
  't3-agua:guardar': (s) => `Ninguém bebe agora e ninguém recupera hidratação. A reserva segue em ${water(s)}.`,
  't3-agua:pausa': (s) =>
    `Quem pediu a pausa recebe 1 porção (+20 de hidratação) e vai para o descanso, deixando o posto atual (quem está em Provisões e cuidado só bebe e segue no posto). A reserva passa de ${water(s)} para ${Math.max(0, water(s) - 1)}.`,

  't4-vela:uma': (s) =>
    `Entrega 1 porção (reserva de ${water(s)} para ${Math.max(0, water(s) - 1)}). O barco para e perde cerca de 0,3 de distância.`,
  't4-vela:dar': (s) =>
    `Entrega 2 porções (reserva de ${water(s)} para ${Math.max(0, water(s) - 2)}). O barco para durante a entrega e perde cerca de 1 unidade de distância.`,
  't4-vela:trocar': (s) =>
    `Entrega 1 porção (reserva de ${water(s)} para ${Math.max(0, water(s) - 1)}) e pergunta à outra embarcação sobre a rota. A conversa custa cerca de 0,8 de distância.`,
  't4-vela:seguir': (s) => `O barco mantém o rumo. A reserva segue em ${water(s)}.`,

  'c1-capitao:votar-troca': vote('c1-capitao'),
  'c2-quem:votar-quem': vote('c2-quem'),
  'c3-segundo-turno:votar-final': vote('c3-segundo-turno'),

  'f1-paiol:tudo': () => 'O cadeado é forçado e todo o conteúdo (6 águas, 6 rações, 4 madeiras) vai para o barco. O paiol fica vazio. Leva 2 horas.',
  'f1-paiol:metade': () =>
    'O cadeado é aberto. Metade do conteúdo (3 águas, 3 rações, 2 madeiras) vai para o barco e fica um bilhete com o nome de vocês. Leva 1 hora.',
  'f1-paiol:procurar': () => 'A tripulação procura pela ilha por 2 horas. O paiol continua fechado enquanto isso.',
  'f1-paiol:deixar': (s) => `O paiol continua fechado. O estoque segue em ${pl(water(s), 'água', 'águas')} e ${pl(food(s), 'ração', 'rações')}.`,

  'f2-subida:voluntaria': () => 'Noor sobe ao farol sem companhia e gasta 14 de energia.',
  'f2-subida:disposta': () => 'Você escolhe quem sobe ao farol (-14 de energia para a pessoa escolhida). Noor fica sem subir e recupera 3 de energia.',
  'f2-subida:revezar': () => 'Noor e a pessoa que você escolher sobem em turnos (-7 de energia cada). A subida leva 1 hora.',

  't5-rota:canal': (s) => `${routeLengths(s).canal} unidades. Corrente na hora 3 e sem espaço para virar. ${isFinalCrossing(s) ? stormForecast(s) : 'Céu firme neste trecho.'} Casco: ${s.hull}.`,
  't5-rota:aberta': (s) =>
    `${routeLengths(s).aberta} unidades. Passa mais perto da costa, com espaço para virar. Mar grosso possível nas horas 4 e 5. ${isFinalCrossing(s) ? stormForecast(s) : 'Céu firme neste trecho.'} Casco: ${s.hull}.`,
  't5-rota:votar': vote('t5-rota'),

  't6-tempestade:cortar-vela': () => 'A vela é cortada e o barco fica parado até a frente passar. O barco perde 1 unidade de distância.',
  't6-tempestade:esgotar-todos': () => 'Todas as pessoas em condição esgotam água (até 25 de água a bordo saem, -8 de energia cada) e uma delas segura o rumo. O casco leva um golpe de 5 e a distância não muda.',
  't6-tempestade:forcar': () => 'O remo segue contra a frente, sem reduzir a marcha. O casco leva 15. Quem rema gasta 10 de energia.',
}

/** As cenas da segunda ilha reutilizam as da primeira com outro id (i4b-mare, t2b-fissura...). */
const baseId = (id: string) => id.replace(/^([a-z]\d)b-/, '$1-')

export function previewFor(oppId: string, optionId: string, s: GameState): string | null {
  const fn = PREVIEWS[`${baseId(oppId)}:${optionId}`]
  return fn ? fn(s) : null
}
