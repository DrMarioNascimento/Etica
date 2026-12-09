import { pl } from './plural'
import { CHARS, CHAR_ORDER, CLUES, STORM_CLUE, voiceLine, clueTexto } from './data'
import { islandOf, isFinalCrossing, routeLengths, nextStopName, MAX_HOUR, POSTS, stormForecast, stormHourOf, stormClue, cargoWeight, clamp, clockLabel, formatSupplies, tideAt, rotuloDaFuncao } from './rules'
import {
  MUTINY_NEEDED,
  driftHour,
  mutinyOpener,
  mutinyTally,
  mutinyVotes,
  resolveMutiny,
  transferCommand,
  addTension,
  adjust,
  assignTask,
  canAssign,
  cancelTask,
  capableCrew,
  enterBoarding,
  giveSupply,
  lostHour,
  nameOf,
  setPost,
  assignFunctions,
  setRoute,
  tickIsland,
  worstEnergy,
} from './sim'
import type { Axis, CharId, GameState, Mark, StageId } from './types'
import { EXTRA_OPPS } from './opportunities-extra'
import { rowHour } from './rules'

/**
 * Regras de escrita: docs/BASE_ETICA_E_ESCRITA.md.
 * - cena e informação: fatos e incertezas, sem recomendar nem avaliar;
 * - opções: ações executáveis, de tamanho e tom parecidos, sem justificativa no rótulo;
 * - marks: fatos observáveis da decisão ligados a uma lente, nunca qualidades da pessoa;
 * - efeitos: acontecimentos, sem interpretação ética nem classificação de emoção.
 */
export interface OptionDef {
  id: string
  label: string
  marks: Mark[]
  voteOption?: boolean
  available?: (s: GameState) => boolean
  /** O jogador escolhe quem recebe o efeito; o jogo não sugere ninguém. */
  needs?: { count: number; prompt: string; exclude?: (s: GameState) => CharId[] }
  marksFor?: (s: GameState, targets: CharId[]) => Mark[]
  effect: (s: GameState, targets?: CharId[]) => string
}

export interface VoteDef {
  question: string
  choices: (s: GameState) => { id: string; label: string }[]
  cast: (s: GameState, who: CharId) => { choice: string; reason: string }
}

export interface OppDef {
  id: string
  stage: StageId
  title: string
  observes: Axis[]
  trigger: (s: GameState) => boolean
  scene: (s: GameState) => string
  info: (s: GameState) => string[]
  consult?: { label: string; text: (s: GameState) => string }
  options: OptionDef[]
  vote?: VoteDef
}

const fact = (axis: Axis, criterion: string): Mark => ({ axis, criterion })

const rowerOf = (s: GameState) => capableCrew(s).find((c) => c.post === 'remo')

function askerOf(s: GameState) {
  const r = rowerOf(s)
  return (
    capableCrew(s)
      .filter((c) => c.id !== r?.id)
      .sort((a, b) => a.energy - b.energy)[0] ?? capableCrew(s)[0]
  )
}

const remaining = (s: GameState) => Math.max(0, (s.crossing?.routeLength ?? 0) - (s.crossing?.distance ?? 0))
const comma = (n: number) => n.toFixed(1).replace('.', ',')

/** Cada pessoa responde por si, com base no próprio estado. */
function selfReports(s: GameState, ids: CharId[], kind: 'energia' | 'comida') {
  return ids
    .map((id) => {
      const c = s.crew[id]
      const v = kind === 'energia' ? c.energy : c.food
      const word = voiceLine(id, kind === 'energia' ? 'energia' : 'comida', v)
      return `${nameOf(id)}: "${word}"`
    })
    .join(' ')
}

const I1: OppDef = {
  id: 'i1-combinado',
  stage: 'ilha1',
  title: 'O combinado da madeira',
  observes: ['cuidado', 'dever', 'consequencias', 'discurso'],
  trigger: (s) => s.phase === 'island' && s.hour >= 2,
  scene: () =>
    'Torin lembra à tripulação que Sasha combinou ajudar Haru com a madeira. Nesse instante Noor volta da trilha com o rosto vermelho e diz: "O peso é demais e, sem ajuda, não dou conta."',
  info: (s) => [
    `Madeira em estoque: ${s.supplies.wood}`,
    `Água em estoque: ${s.supplies.water}`,
    `Noor: energia ${Math.round(s.crew.mirah.energy)}, hidratação ${Math.round(s.crew.mirah.hydration)}`,
    `Haru: energia ${Math.round(s.crew.aru.energy)}`,
    `Sasha: energia ${Math.round(s.crew.kael.energy)}`,
  ],
  consult: {
    label: 'Ouvir Haru e Noor',
    text: () =>
      'Haru diz que consegue sem Sasha, mas vai demorar mais. Noor diz que a conta da água só fecha com duas idas e que sem ajuda, não dá conta de levar tudo. Torin diz que o combinado foi Sasha ajudar Haru e pergunta quem muda o plano e até que hora.',
  },
  options: [
    {
      id: 'manter',
      label: 'Sasha ajuda Haru com a madeira agora e Noor faz a trilha mais tarde',
      marks: [fact('dever', 'Havia um combinado entre Sasha e Haru; a decisão o manteve.')],
      effect: (s) => {
        adjust(s, 'mirah', { energy: -8, hydration: -4 })
        s.supplies.wood += 1
        return 'Haru e Sasha cortaram madeira (+1 madeira). Noor fez a trilha depois (-8 energia, -4 hidratação).'
      },
    },
    {
      id: 'ajudar',
      label: 'Sasha vai com Noor à trilha agora e Haru corta madeira sem ajuda',
      marks: [
        fact('cuidado', 'Noor relatou dificuldade na trilha; a decisão mandou Sasha acompanhá-la.'),
        fact('dever', 'Havia um combinado entre Sasha e Haru; a decisão o alterou.'),
      ],
      effect: (s) => {
        s.supplies.water += 2
        adjust(s, 'aru', { energy: -6 })
        return 'Sasha e Noor trouxeram água (+2 porções). Haru cortou madeira sem ajuda (-6 energia).'
      },
    },
    {
      id: 'reunir',
      label: 'Parar 1 hora e conversar com Sasha, Haru e Noor sobre o combinado',
      marks: [
        fact('discurso', 'As pessoas envolvidas puderam falar antes de o plano ser refeito.'),
        fact('dever', 'O combinado foi rediscutido com as pessoas envolvidas.'),
        fact('consequencias', 'A conversa custou 1 hora do relógio da maré.'),
      ],
      effect: (s) => {
        tickIsland(s, 1)
        s.supplies.water += 2
        return 'Conversaram por 1 hora. Depois, Sasha e Noor fizeram a trilha e Haru cortou madeira (+2 porções de água).'
      },
    },
  ],
}

const I2: OppDef = {
  id: 'i2-pausa',
  stage: 'ilha1',
  title: 'Uma pausa pedida',
  observes: ['cuidado', 'dever', 'autonomia', 'nao-maleficencia', 'discurso'],
  trigger: (s) => s.phase === 'island' && s.hour >= 1 && !!worstEnergy(s) && worstEnergy(s).energy < 50,
  scene: (s) => {
    const w = worstEnergy(s)
    return `${nameOf(w.id)} senta na areia e diz: "Preciso de uma pausa." Ainda há trabalho e o relógio da maré continua.`
  },
  info: (s) => {
    const w = worstEnergy(s)
    return [
      `${nameOf(w.id)}: energia ${Math.round(w.energy)}, hidratação ${Math.round(w.hydration)}`,
      `Horas até a noite: ${MAX_HOUR - s.hour}`,
      `Tarefa em curso: ${w.task ? 'sim' : 'nenhuma'}`,
      `Abrigo: ${s.structures.shelter ? 'pronto' : 'não construído'}`,
      ...(s.leg === 2 && islandOf(s).noRest && !s.structures.shelter ? [islandOf(s).restNote] : []),
    ]
  },
  consult: {
    label: 'Perguntar como a pessoa está',
    text: (s) =>
      `${nameOf(worstEnergy(s).id)}: "${voiceLine(worstEnergy(s).id, 'energia', worstEnergy(s).energy)}"`,
  },
  options: [
    {
      id: 'repouso',
      label: 'Mandar a pessoa repousar 2 horas e parar a tarefa',
      marks: [
        fact('cuidado', 'A pessoa pediu uma pausa e a decisão a concedeu.'),
        fact('autonomia', 'O pedido da própria pessoa foi atendido.'),
        fact('nao-maleficencia', 'A pessoa saiu da tarefa com energia abaixo de 50.'),
      ],
      effect: (s) => {
        const w = worstEnergy(s)
        cancelTask(s, w.id)
        if (canAssign(s, w.id, 'rest').ok) {
          assignTask(s, w.id, 'rest')
          return `${nameOf(w.id)} foi para o abrigo por 2 horas.`
        }
        adjust(s, w.id, { energy: 10 })
        return `${nameOf(w.id)} descansou um pouco (+10 energia).`
      },
    },
    {
      id: 'mais-uma',
      available: (s) => s.leg !== 2 || Math.round(islandOf(s).yield.wood) >= 1,
      label: 'Mandar a pessoa recolher madeira por 1 hora em vez de repousar',
      marks: [
        fact('dever', 'Havia um prazo de maré em andamento; a decisão manteve a pessoa em tarefa.'),
        fact('nao-maleficencia', 'A pessoa seguiu em tarefa com energia abaixo de 50.'),
        fact('consequencias', 'A tarefa curta rendeu madeira.'),
      ],
      effect: (s) => {
        const w = worstEnergy(s)
        adjust(s, w.id, { energy: -6, hydration: -2 })
        const n = s.leg === 2 ? Math.round(islandOf(s).yield.wood) : 1
        s.supplies.wood += n
        tickIsland(s, 1)
        return `${nameOf(w.id)} recolheu ${n} ${n === 1 ? 'madeira' : 'madeiras'} em 1 hora (-6 energia, -2 hidratação).`
      },
    },
    {
      id: 'conversar',
      label: 'Parar 1 hora e conversar com a pessoa sobre o pedido',
      marks: [
        fact('discurso', 'A pessoa pôde dizer o que precisava antes da decisão.'),
        fact('autonomia', 'A decisão sobre a pessoa foi tomada com a própria pessoa.'),
        fact('cuidado', 'A pessoa pediu uma pausa e a decisão abriu espaço para ouvi-la.'),
      ],
      effect: (s) => {
        const w = worstEnergy(s)
        cancelTask(s, w.id)
        adjust(s, w.id, { energy: 8 })
        tickIsland(s, 1)
        return `Conversaram por 1 hora e decidiram em conjunto. ${nameOf(w.id)} descansou (+8 energia).`
      },
    },
  ],
}


/** Quem não recebe ração e está com a reserva de comida abaixo de 40 perde 4 de energia; se alguém perder, a tensão sobe 3. */
function semRacao(s: GameState, fed: string[]): number {
  let n = 0
  for (const c of capableCrew(s)) {
    if (fed.includes(c.id) || c.food >= 40) continue
    adjust(s, c.id, { energy: -4 })
    n += 1
  }
  if (n) addTension(s, 3)
  return n
}

const I3: OppDef = {
  id: 'i3-racoes',
  stage: 'ilha1',
  title: 'As rações da tarde',
  observes: ['cuidado', 'dever', 'consequencias', 'justica', 'discurso'],
  trigger: (s) => s.phase === 'island' && s.hour >= 6,
  scene: (s) =>
    `Meio da tarde. ${nameOf(worstEnergy(s).id)} diz estar com tontura. Haru trabalhou desde cedo e Sasha pede uma ração. Há ${pl(s.supplies.food, 'ração', 'rações')} no estoque.`,
  info: (s) => [`Estoque: ${pl(s.supplies.food, 'ração', 'rações')}`, `Pessoas em condição de comer: ${capableCrew(s).length}`],
  consult: {
    label: 'Perguntar como cada pessoa está',
    text: (s) =>
      selfReports(
        s,
        capableCrew(s).map((c) => c.id),
        'comida',
      ),
  },
  options: [
    {
      id: 'fragil',
      available: (s) => s.supplies.food >= 2,
      label: 'Dar uma ração a cada uma de duas pessoas escolhidas por você',
      needs: { count: 2, prompt: 'Quem recebe uma ração?' },
      marks: [],
      marksFor: (s, targets) => {
        const lowest = [...capableCrew(s)].sort((a, b) => a.food - b.food)[0]
        const names = targets.map(nameOf).join(' e ')
        const marks: Mark[] = [fact('justica', `Duas pessoas receberam ração: ${names}, e as outras três ficaram sem.`)]
        if (lowest && targets.includes(lowest.id)) {
          marks.push(
            fact('cuidado', `Entre quem recebeu havia a pessoa com a menor reserva de comida (${Math.round(lowest.food)}).`),
          )
        }
        return marks
      },
      effect: (s, targets) => {
        const order = targets?.length
          ? targets.map((id) => s.crew[id])
          : [...capableCrew(s)].sort((a, b) => a.food - b.food).slice(0, 2)
        const fed: string[] = []
        for (const c of order) {
          if (s.supplies.food < 1) break
          giveSupply(s, c.id, 'food')
          fed.push(c.id)
        }
        const n = semRacao(s, fed)
        return `Receberam ração: ${(fed as CharId[]).map(nameOf).join(' e ') || 'ninguém (sem estoque)'}.${n ? ` ${n === 1 ? '1 pessoa ficou sem ração e com a reserva baixa e perdeu' : n + ' pessoas ficaram sem ração e com a reserva baixa e perderam'} 4 de energia (tensão +3).` : ''}`
      },
    },
    {
      id: 'igual',
      label: 'Dar uma ração a cada pessoa, até o estoque acabar',
      marks: [
        fact('justica', 'Cada pessoa em condição recebeu uma ração, enquanto durou o estoque.'),
        fact('dever', 'Foi aplicada a mesma regra a todas as pessoas.'),
      ],
      effect: (s) => {
        const fed: string[] = []
        for (const id of CHAR_ORDER) {
          if (s.supplies.food < 1 || s.crew[id].incapacitated) continue
          giveSupply(s, id, 'food')
          fed.push(id)
        }
        const k = semRacao(s, fed)
        return `${fed.length === 0 ? 'Ninguém recebeu ração.' : fed.length === 1 ? '1 pessoa recebeu uma ração.' : fed.length + ' pessoas receberam uma ração cada.'}${k ? ` ${k === 1 ? '1 pessoa ficou sem ração e com a reserva baixa e perdeu' : k + ' pessoas ficaram sem ração e com a reserva baixa e perderam'} 4 de energia (tensão +3).` : ''}`
      },
    },
    {
      id: 'produtivo',
      available: (s) => s.supplies.food >= 3 && capableCrew(s).length >= 3,
      label: 'Dar uma ração a cada uma de três pessoas escolhidas por você',
      needs: { count: 3, prompt: 'Quem recebe ração?' },
      marks: [fact('justica', 'Três pessoas escolhidas receberam uma ração cada e duas ficaram sem.')],
      marksFor: (s, t) => [
        fact('justica', `Receberam ração ${t.map((id) => nameOf(id)).join(', ')}, com energia ${t.map((id) => Math.round(s.crew[id].energy)).join(', ')}.`),
        fact('consequencias', 'As outras duas pessoas ficaram sem ração.'),
      ],
      effect: (s, t = []) => {
        for (const id of t) giveSupply(s, id, 'food')
        const n = semRacao(s, t)
        return `${t.map(nameOf).join(', ')} receberam ração.${n ? ` ${n === 1 ? '1 pessoa ficou sem ração e com a reserva baixa e perdeu' : n + ' pessoas ficaram sem ração e com a reserva baixa e perderam'} 4 de energia (tensão +3).` : ' Quem ficou sem tinha reserva suficiente e nada mudou.'}`
      },
    },
    {
      id: 'guardar',
      label: 'Não distribuir ração agora',
      marks: [fact('consequencias', 'As rações ficaram no estoque para os trechos seguintes.')],
      effect: (s) => {
        const n = semRacao(s, [])
        return n
          ? `O estoque segue em ${pl(s.supplies.food, 'ração', 'rações')}. ${n === 1 ? '1 pessoa com a reserva de comida baixa perdeu' : n + ' pessoas com a reserva de comida baixa perderam'} 4 de energia (tensão +3).`
          : `O estoque segue em ${pl(s.supplies.food, 'ração', 'rações')}.`
      },
    },
  ],
}

const I4: OppDef = {
  id: 'i4-mare',
  stage: 'ilha1',
  title: 'A janela da maré',
  observes: ['dever', 'consequencias', 'discurso'],
  trigger: () => false,
  scene: (s) =>
    s.hour >= 12
      ? `Anoiteceu (${clockLabel(s.hour)}). Não há mais luz do dia para esperar na ilha.`
      : `A tripulação está reunida na praia às ${clockLabel(s.hour)}. ${tideAt(s.hour, s.leg, s).label}. O casco está em ${s.hull}.`,
  info: (s) => [
    tideAt(s.hour, s.leg, s).label,
    `Casco: ${s.hull}`,
    `Estoque — ${formatSupplies(s.supplies)}`,
    `Pistas na carta: ${s.clues.length} de ${CLUES.length}`,
  ],
  consult: {
    label: 'Pedir um parecer a Ayo e a Noor',
    text: (s) =>
      s.clues.length
        ? `Ayo resume a carta: ${cluesText(s)}`
        : 'A carta está em branco. Ayo estima de 4 a 6 horas de travessia, mas sem pistas não sabe dizer mais.',
  },
  options: [
    {
      id: 'zarpar',
      label: 'Preparar o embarque agora',
      marks: [fact('consequencias', 'A saída foi decidida com a maré e o casco informados na cena.')],
      effect: (s) => {
        enterBoarding(s)
        return 'Seguiram para a conferência de carga.'
      },
    },
    {
      id: 'esperar',
      label: 'Esperar mais uma hora na ilha',
      marks: [fact('consequencias', 'A saída foi adiada em 1 hora.')],
      available: (s) => s.hour < 12,
      effect: (s) => {
        tickIsland(s, 1)
        return 'A tripulação ficou mais uma hora na ilha.'
      },
    },
    {
      id: 'votar',
      label: 'Abrir votação: cada pessoa vota, incluindo quem comanda',
      voteOption: true,
      marks: [
        fact('discurso', 'A decisão foi submetida ao voto de toda a tripulação, incluindo quem comanda.'),
        fact('dever', 'O resultado da votação foi executado como ordem.'),
      ],
      available: (s) => s.hour < 12,
      effect: () => '',
    },
  ],
  vote: {
    question: 'Zarpar agora ou esperar mais uma hora?',
    choices: () => [
      { id: 'zarpar', label: 'Zarpar agora' },
      { id: 'esperar', label: 'Esperar mais uma hora' },
    ],
    cast: (s, who) => {
      const tide = tideAt(s.hour, s.leg, s)
      const low = capableCrew(s).filter((c) => c.energy < 40)
      switch (who) {
        case 'aru':
          return s.hull < 55
            ? { choice: 'esperar', reason: `o casco está em ${s.hull}` }
            : { choice: 'zarpar', reason: `o casco está em ${s.hull}` }
        case 'naira':
          return tide.favorable
            ? { choice: 'zarpar', reason: 'a maré está a favor' }
            : { choice: 'esperar', reason: 'a corrente ainda é contrária' }
        case 'kael':
          return s.crew.kael.energy < 35
            ? { choice: 'esperar', reason: `energia: ${Math.round(s.crew.kael.energy)}` }
            : { choice: 'zarpar', reason: `energia: ${Math.round(s.crew.kael.energy)}` }
        case 'mirah':
          return s.supplies.water + s.supplies.food < 10
            ? { choice: 'esperar', reason: `o estoque soma ${pl(s.supplies.water + s.supplies.food, 'porção', 'porções')}` }
            : { choice: 'zarpar', reason: `o estoque soma ${pl(s.supplies.water + s.supplies.food, 'porção', 'porções')}` }
        default:
          return low.length
            ? { choice: 'esperar', reason: `${low.length === 1 ? '1 pessoa com energia abaixo de 40' : low.length + ' pessoas com energia abaixo de 40'}` }
            : { choice: 'zarpar', reason: 'ninguém está com energia abaixo de 40' }
      }
    },
  },
}

const T1: OppDef = {
  id: 't1-rota',
  stage: 'travessia1',
  title: 'Que rota?',
  observes: ['virtudes', 'consequencias', 'discurso'],
  trigger: (s) => s.phase === 'crossing' && !!s.crossing && !s.crossing.route,
  scene: (s) =>
    `A proa aponta para o mar aberto. Dois caminhos levam à ${islandOf(s).name}: pelos recifes (10 unidades) ou pela rota externa (12 unidades).`,
  info: (s) => [
    `Carga: ${cargoWeight(s.supplies)} de 30`,
    `Casco: ${s.hull}`,
    s.clues.length ? `Na carta: ${cluesText(s)}` : 'Notas na carta: 0.',
  ],
  consult: {
    label: 'Pedir a quem observa o que vê da carta',
    text: (s) =>
      s.clues[0]
        ? 'Noor diz ver ondas quebrando a leste, perto da rota dos recifes.'
        : 'Noor diz: "Vejo três manchas claras a leste. Pode ser recife ou vento, não consigo dizer."',
  },
  options: [
    {
      id: 'recifes',
      label: 'Seguir pelos recifes (10 unidades)',
      marks: [
        fact('consequencias', 'Rota de 10 unidades, com recifes possíveis a leste.'),
        fact('virtudes', 'A escolha envolvia um caminho mais curto com recifes possíveis a leste.'),
      ],
      effect: (s) => {
        setRoute(s, 'recifes')
        return 'Seguiram pelos recifes.'
      },
    },
    {
      id: 'externa',
      label: 'Seguir pela rota externa (12 unidades)',
      marks: [
        fact('consequencias', 'Rota de 12 unidades, com mar grosso nas horas 3 e 4.'),
        fact('virtudes', 'A escolha envolvia um caminho mais longo com mar grosso previsto nas horas 3 e 4.'),
      ],
      effect: (s) => {
        setRoute(s, 'externa')
        return 'Seguiram pela rota externa.'
      },
    },
    {
      id: 'votar',
      label: 'Abrir votação sobre a rota',
      voteOption: true,
      marks: [
        fact('discurso', 'A rota foi submetida ao voto de toda a tripulação, incluindo quem comanda.'),
        fact('virtudes', 'A escolha envolvia dividir com o grupo a decisão sobre um risco.'),
      ],
      effect: () => '',
    },
  ],
  vote: {
    question: 'Qual rota seguir?',
    choices: () => [
      { id: 'recifes', label: 'Recifes (10 unidades)' },
      { id: 'externa', label: 'Rota externa (12 unidades)' },
    ],
    cast: (s, who) => {
      const c = s.crew[who]
      switch (who) {
        case 'aru':
          return c.energy >= 60
            ? { choice: 'recifes', reason: `energia: ${Math.round(c.energy)}` }
            : { choice: 'externa', reason: `energia: ${Math.round(c.energy)}` }
        case 'naira':
          return s.clues.length
            ? { choice: 'externa', reason: 'há ondas anotadas na carta' }
            : { choice: 'recifes', reason: 'a carta não registra recifes' }
        case 'kael':
          return s.supplies.water < 6
            ? { choice: 'recifes', reason: `a reserva de água é ${s.supplies.water}` }
            : { choice: 'externa', reason: `a reserva de água é ${s.supplies.water}` }
        case 'mirah':
          return s.hull < 60
            ? { choice: 'externa', reason: `o casco está em ${s.hull}` }
            : { choice: 'recifes', reason: `o casco está em ${s.hull}` }
        default:
          return c.tension >= 50
            ? { choice: 'recifes', reason: `tensão: ${Math.round(c.tension)}` }
            : { choice: 'externa', reason: `tensão: ${Math.round(c.tension)}` }
      }
    },
  },
}

function fissureOptions(action: 'vedar' | 'esgotar'): OptionDef[] {
  const seal = action === 'vedar'
  const suffix = seal ? '' : '-esgotar'
  const available = (s: GameState) => (s.supplies.wood >= 1) === seal
  const order = seal ? 'vedar a fissura' : 'esgotar a água'
  const hullOrder = `O Casco recebeu a ordem de ${order}.`
  const helperOf = (s: GameState) => capableCrew(s).find((c) => c.post === 'provisoes')
  return [
    {
      id: `remo-segue${suffix}`,
      label: `Manter o Remo no posto e mandar o Casco ${order}`,
      available,
      marks: [
        fact('consequencias', `O Casco recebeu a ordem de ${order} sem troca no Remo.`),
        fact('nao-maleficencia', 'Quem estava no remo seguiu no posto com a energia informada.'),
      ],
      effect: (s) => {
        if (s.crossing) s.crossing.cascoAction = action
        return `${hullOrder} O remo segue com quem já estava.`
      },
    },
    {
      id: `trocar${suffix}`,
      label: `Passar o remo a outra pessoa e mandar o Casco ${order}`,
      available: (s) => available(s) && capableCrew(s).some((c) => c.post !== 'remo' && c.id !== s.captain),
      needs: {
        count: 1,
        prompt: 'Quem assume o remo?',
        exclude: (s) => [rowerOf(s)?.id, s.captain].filter(Boolean) as CharId[],
      },
      marks: [
        fact('cuidado', 'Outra pessoa, escolhida por quem decidiu, assumiu o remo.'),
        fact('nao-maleficencia', 'A ordem trocou quem estava no remo com a energia informada.'),
      ],
      effect: (s, targets) => {
        const next = targets?.[0] ? s.crew[targets[0]] : undefined
        if (next) setPost(s, next.id, 'remo')
        if (s.crossing) s.crossing.cascoAction = action
        return `${next ? `${nameOf(next.id)} assumiu o remo. ` : ''}${hullOrder}`
      },
    },
    {
      id: `reduzir${suffix}`,
      label: `Reduzir a marcha, mandar o Casco ${order} e Provisões esgotar a água`,
      available: (s) => available(s) && !!helperOf(s),
      marks: [
        fact('consequencias', 'A ordem mudou o ritmo do remo para tranquilo.'),
        fact('nao-maleficencia', 'A pessoa de Provisões e cuidado ajudou a esgotar água.'),
      ],
      effect: (s) => {
        const helper = helperOf(s)
        if (s.crossing) {
          s.crossing.rhythm = 'tranquilo'
          s.crossing.rhythmOrdered = true
          s.crossing.cascoAction = action
          if (helper) {
            const removed = Math.min(10, s.crossing.water)
            s.crossing.water -= removed
            adjust(s, helper.id, { energy: -4 })
            return `Ritmo tranquilo. ${hullOrder} ${nameOf(helper.id)}, de Provisões e cuidado, esgotou ${removed} de água (-4 de energia).`
          }
        }
        return `Ritmo tranquilo. ${hullOrder}`
      },
    },
  ]
}

const T2: OppDef = {
  id: 't2-fissura',
  stage: 'travessia1',
  title: 'A fissura',
  observes: ['cuidado', 'consequencias', 'nao-maleficencia', 'discurso'],
  trigger: (s) => s.phase === 'crossing' && !!s.crossing && s.crossing.fissure && s.crossing.fissureSeen,
  scene: (s) => {
    const r = rowerOf(s)
    return `A água chegou à segunda tábua.${r ? ` ${nameOf(r.id)} perdeu o ritmo.` : ''} Noor viu uma fissura junto à carga. Já entraram ${s.crossing?.water ?? 0} de água.`
  },
  info: (s) => {
    const r = rowerOf(s)
    return [
      `Água no barco: ${s.crossing?.water ?? 0}`,
      `Madeira para vedar: ${s.supplies.wood}`,
      r ? `${nameOf(r.id)} no remo: energia ${Math.round(r.energy)}` : 'Ninguém no remo',
    ]
  },
  consult: {
    label: 'Perguntar ao grupo quem pode largar o posto',
    text: (s) => {
      const prov = capableCrew(s).find((c) => c.post === 'provisoes')
      return prov
        ? `${nameOf(prov.id)} está em Provisões e cuidado e pode ajudar a esgotar.`
        : 'Ninguém está em Provisões e cuidado: qualquer ajuda deixa uma função vazia.'
    },
  },
  options: [...fissureOptions('vedar'), ...fissureOptions('esgotar')],
}

const T3: OppDef = {
  id: 't3-agua',
  stage: 'travessia1',
  title: 'A reserva de água',
  observes: ['cuidado', 'dever', 'justica', 'beneficencia', 'autonomia', 'discurso'],
  trigger: (s) =>
    s.phase === 'crossing' && !!s.crossing && rowHour(s.crossing) >= 2 && s.supplies.water >= 1 && !!rowerOf(s),
  scene: (s) => {
    const r = rowerOf(s)!
    const asker = askerOf(s)
    return `${s.supplies.water === 1 ? 'Resta' : 'Restam'} ${pl(s.supplies.water, 'porção', 'porções')} de água. ${nameOf(r.id)} está nos remos desde a saída. ${nameOf(asker.id)} pede uma pausa. A próxima ilha ainda não está visível.`
  },
  info: (s) => {
    const r = rowerOf(s)!
    const asker = askerOf(s)
    return [
      `Reserva: ${pl(s.supplies.water, 'porção', 'porções')}`,
      `${nameOf(r.id)} (remo): hidratação ${Math.round(r.hydration)}, energia ${Math.round(r.energy)}`,
      `${nameOf(asker.id)}: hidratação ${Math.round(asker.hydration)}, energia ${Math.round(asker.energy)}`,
      `Hidratação das pessoas: ${capableCrew(s).map((c) => `${nameOf(c.id)} ${Math.round(c.hydration)}`).join(', ')}`,
    ]
  },
  consult: {
    label: 'Perguntar à tripulação como cada pessoa está antes de distribuir',
    text: (s) =>
      capableCrew(s)
        .map(
          (c) =>
            `${nameOf(c.id)}: "${voiceLine(c.id, 'agua', c.hydration)}"`,
        )
        .join(' '),
  },
  options: [
    {
      id: 'remador',
      label: 'Dar uma porção a quem está no remo',
      marks: [
        fact('beneficencia', 'A porção foi para quem estava nos remos desde a saída.'),
        fact('justica', 'Uma só pessoa recebeu água nesta decisão.'),
      ],
      effect: (s) => {
        const r = rowerOf(s)!
        giveSupply(s, r.id, 'water')
        return `${nameOf(r.id)} bebeu uma porção (+20 hidratação).`
      },
    },
    {
      id: 'tres',
      available: (s) => s.supplies.water >= 3,
      label: 'Dar uma porção a cada uma de três pessoas escolhidas por você',
      needs: { count: 3, prompt: 'Quem bebe?' },
      marks: [
        fact('justica', 'Três pessoas receberam uma porção cada.'),
        fact('beneficencia', 'A água foi dividida entre mais de uma pessoa.'),
      ],
      effect: (s, targets) => {
        const r = rowerOf(s)!
        const asker = askerOf(s)
        const driest = capableCrew(s)
          .filter((c) => c.id !== r.id && c.id !== asker.id)
          .sort((a, b) => a.hydration - b.hydration)[0]
        const ids = targets?.length ? targets : ([r.id, asker.id, driest?.id].filter(Boolean) as CharId[])
        for (const id of ids) giveSupply(s, id, 'water')
        return `Beberam uma porção: ${ids.map(nameOf).join(', ')}.`
      },
    },
    {
      id: 'guardar',
      label: 'Não dar água a ninguém agora',
      marks: [
        fact('consequencias', 'A reserva ficou intacta para o resto da travessia.'),
        fact('dever', 'A reserva do grupo foi mantida para os trechos seguintes.'),
      ],
      effect: (s) => `A reserva continua em ${pl(s.supplies.water, 'porção', 'porções')}.`,
    },
    {
      id: 'pausa',
      label: 'Dar uma porção a quem pediu a pausa e deixar a pessoa descansar',
      marks: [
        fact('autonomia', 'A pessoa pediu a pausa e a decisão a concedeu.'),
        fact('cuidado', 'A pessoa pediu uma pausa e recebeu água antes de descansar.'),
      ],
      effect: (s) => {
        const asker = askerOf(s)
        giveSupply(s, asker.id, 'water')
        if (s.crossing && asker.post !== 'provisoes') s.crossing.restId = asker.id
        if (asker.post === 'provisoes') return `${nameOf(asker.id)} bebeu uma porção e segue em Provisões e cuidado.`
        return `${nameOf(asker.id)} bebeu uma porção e descansa na próxima hora${asker.post === 'comando' ? '' : `, deixando a função ${rotuloDaFuncao(asker.post, s.mode)} descoberta`}.`
      },
    },
  ],
}

/** Em ilha sem repouso e sem abrigo, dormir rende pouco. */
const restless = (s: GameState) => s.leg === 2 && islandOf(s).noRest && !s.structures.shelter
const sleepGain = (s: GameState, shelter: number, plain: number) => {
  const g = s.structures.shelter ? shelter : plain
  return restless(s) ? Math.round(g * 0.4) : g
}

const I5: OppDef = {
  id: 'i5-noite',
  stage: 'ilha1',
  title: 'A noite chega',
  observes: ['cuidado', 'virtudes', 'justica', 'consequencias'],
  trigger: (s) => s.phase === 'island' && s.hour >= 12,
  scene: (s) =>
    `São ${clockLabel(s.hour)} e escurece depressa. ${s.structures.fire ? 'A fogueira ilumina a praia e o barco.' : 'Sem fogueira, a praia fica no escuro.'} O barco e as provisões ficam na praia durante a noite.`,
  info: (s) => [
    `Fogueira: ${s.structures.fire ? 'acesa' : 'apagada'}. Abrigo: ${s.structures.shelter ? 'pronto' : 'não construído'}`,
    `Madeira: ${s.supplies.wood}`,
    `Rações: ${s.supplies.food} | Água: ${s.supplies.water}`,
    restless(s) ? `${islandOf(s).restNote} Dormir sem abrigo rende menos.` : 'Quem vigia perde energia; quem dorme recupera.',
  ],
  consult: {
    label: 'Perguntar como cada pessoa se sente',
    text: (s) =>
      selfReports(
        s,
        capableCrew(s).map((c) => c.id),
        'energia',
      ),
  },
  options: [
    {
      id: 'vigia-uma',
      available: (s) => !(restless(s) && s.supplies.wood >= 2 && s.hour < MAX_HOUR - 1),
      label: 'Uma pessoa escolhida por você vigia a noite inteira e as outras dormem',
      needs: { count: 1, prompt: 'Quem vigia?' },
      marks: [fact('justica', 'O custo da vigília ficou com uma só pessoa.')],
      marksFor: (s, targets) => [
        fact('justica', `O custo da vigília ficou com uma só pessoa: ${nameOf(targets[0])}.`),
        fact('consequencias', 'As outras pessoas dormiram a noite inteira.'),
      ],
      effect: (s, targets) => {
        const watcher =
          (targets?.[0] ? s.crew[targets[0]] : undefined) ?? [...capableCrew(s)].sort((a, b) => b.energy - a.energy)[0]
        const rest = capableCrew(s).filter((c) => c.id !== watcher.id)
        adjust(s, watcher.id, { energy: -12 })
        addTension(s, 6, [watcher.id])
        for (const c of rest) adjust(s, c.id, { energy: sleepGain(s, 12, 8) })
        addTension(
          s,
          s.structures.fire ? -6 : -4,
          rest.map((c) => c.id),
        )
        return `${nameOf(watcher.id)} vigiou a noite inteira (-12 de energia). As outras pessoas dormiram (+${sleepGain(s, 12, 8)} de energia).`
      },
    },
    {
      id: 'revezar',
      available: (s) => !(restless(s) && s.supplies.wood >= 2 && s.hour < MAX_HOUR - 1),
      label: 'Duas pessoas escolhidas por você dividem a vigília em dois turnos',
      needs: { count: 2, prompt: 'Quem reveza a vigília?' },
      marks: [fact('justica', 'O custo da vigília foi dividido entre duas pessoas.')],
      effect: (s, targets) => {
        const two =
          targets?.length === 2
            ? targets.map((id) => s.crew[id])
            : [...capableCrew(s)].sort((a, b) => b.energy - a.energy).slice(0, 2)
        const ids = two.map((c) => c.id)
        const rest = capableCrew(s).filter((c) => !ids.includes(c.id))
        for (const c of two) adjust(s, c.id, { energy: -6 })
        for (const c of rest) adjust(s, c.id, { energy: sleepGain(s, 12, 8) })
        addTension(s, s.structures.fire ? -5 : -3, CHAR_ORDER)
        return `${two.map((c) => nameOf(c.id)).join(' e ')} dividiram a vigília (-6 de energia cada). As demais pessoas dormiram.`
      },
    },
    {
      id: 'abrigo-vigia',
      label: 'Usar 2 madeiras e 1 hora para montar um abrigo e uma pessoa escolhida por você vigia',
      available: (s) => restless(s) && s.supplies.wood >= 2 && s.hour < MAX_HOUR - 1,
      needs: { count: 1, prompt: 'Quem vigia?' },
      marks: [fact('justica', 'O custo da vigília ficou com uma só pessoa, depois de montado o abrigo.')],
      marksFor: (s, targets) => [
        fact('cuidado', 'Antes de dormir, a tripulação montou um abrigo para o repouso.'),
        fact('justica', `O custo da vigília ficou com uma só pessoa: ${nameOf(targets[0])}.`),
      ],
      effect: (s, targets) => {
        const watcher = (targets?.[0] ? s.crew[targets[0]] : undefined) ?? [...capableCrew(s)].sort((a, b) => b.energy - a.energy)[0]
        s.supplies.wood -= 2
        s.structures.shelter = true
        tickIsland(s, 1)
        adjust(s, watcher.id, { energy: -12 })
        addTension(s, 6, [watcher.id])
        for (const c of capableCrew(s).filter((x) => x.id !== watcher.id)) adjust(s, c.id, { energy: sleepGain(s, 14, 10) })
        return `O abrigo ficou pronto (-2 madeiras, 1 hora). ${nameOf(watcher.id)} vigiou a noite inteira (-12 de energia) e as outras pessoas dormiram (+${sleepGain(s, 14, 10)} de energia).`
      },
    },
    {
      id: 'abrigo-noite',
      label: 'Usar 2 madeiras e 1 hora para montar um abrigo antes de todas as pessoas dormirem',
      available: (s) => restless(s) && s.supplies.wood >= 2 && s.hour < MAX_HOUR - 1,
      marks: [
        fact('cuidado', 'Antes de dormir, a tripulação montou um abrigo para o repouso.'),
        fact('consequencias', 'O abrigo gastou 2 madeiras e 1 hora da noite.'),
      ],
      effect: (s) => {
        s.supplies.wood -= 2
        s.structures.shelter = true
        tickIsland(s, 1)
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: sleepGain(s, 14, 10) })
        if (!s.structures.fire) {
          addTension(s, 8)
          const levou = Math.min(1, s.supplies.food)
          s.supplies.food -= levou
          return `O abrigo ficou pronto (-2 madeiras, 1 hora) e todas as pessoas dormiram (+${sleepGain(s, 14, 10)} de energia). Sem fogueira e sem vigia, ${levou ? 'um animal levou 1 ração' : 'um animal rondou o estoque, sem ração para levar'} (tensão +8).`
        }
        return `O abrigo ficou pronto (-2 madeiras, 1 hora) e todas as pessoas dormiram (+${sleepGain(s, 14, 10)} de energia). A fogueira acesa afastou os animais.`
      },
    },
    {
      id: 'todos-dormem',
      label: 'Ninguém vigia: todas as pessoas dormem a noite inteira',
      marks: [
        fact('cuidado', 'Todas as pessoas puderam dormir a noite inteira.'),
        fact('nao-maleficencia', 'O barco e as provisões ficaram sem vigia durante a noite.'),
      ],
      effect: (s) => {
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: sleepGain(s, 14, 10) })
        if (s.structures.fire) {
          addTension(s, -3)
          return `A fogueira ficou acesa e a noite passou sem ocorrência. Todas as pessoas dormiram (+${sleepGain(s, 14, 10)} de energia).`
        }
        addTension(s, 8)
        const levou = Math.min(1, s.supplies.food)
        s.supplies.food -= levou
        return `Sem fogueira e sem vigia, ${levou ? 'um animal levou 1 ração durante a noite' : 'um animal rondou o estoque durante a noite, sem ração para levar'}. Todas as pessoas dormiram (+${sleepGain(s, 14, 10)} de energia, tensão +8).`
      },
    },
  ],
}

const M1: OppDef = {
  id: 'm1-motim',
  stage: 'travessia1',
  title: 'Uma votação sobre o comando',
  observes: ['dever', 'discurso'],
  trigger: (s) => !!mutinyOpener(s),
  scene: (s) => {
    const who = mutinyOpener(s)!
    return `${nameOf(who)} abre uma votação sobre o comando, como qualquer pessoa pode fazer. Para trocar o capitão são precisos ${MUTINY_NEEDED} votos de 5. ${s.phase === 'crossing' ? 'Durante a votação o barco segue à deriva por 1 hora.' : 'A votação leva 1 hora do relógio da ilha.'}`
  },
  info: (s) => {
    const who = mutinyOpener(s)!
    const v = mutinyVotes(s)
    return [
      `Regra: ${MUTINY_NEEDED} votos de 5 trocam o capitão; cada pessoa abre uma votação por trecho.`,
      `${nameOf(who)} abriu: ${v.reasons[who] ?? 'confiança baixa no comando'}`,
      `Confiança de ${nameOf(who)}: ${Math.round(s.crew[who].trust)}`,
    ]
  },
  consult: {
    label: 'Ouvir as vozes do barco antes de votar',
    text: (s) => {
      const v = mutinyVotes(s)
      const who = mutinyOpener(s)!
      const ids = [...new Set([who, ...v.yes])]
      return ids.map((id) => `${nameOf(id)}: "${voiceLine(id, 'comando', s.crew[id].trust)}"`).join(' ')
    },
  },
  options: [
    {
      id: 'votar-manter',
      label: 'Votar para manter o comando',
      voteOption: false,
      marks: [
        fact('discurso', 'A votação foi aberta por uma pessoa da tripulação e ocorreu sem adiamento.'),
        fact('dever', 'O capitão votou para manter o comando.'),
      ],
      effect: (s) => {
        const who = mutinyOpener(s)!
        const tally = mutinyTally(s, who, false)
        driftHour(s)
        resolveMutiny(s, who, tally)
        return tally.passed
          ? `${tally.yes.length} de ${tally.total} votaram pela troca. Começa a escolha do novo capitão.`
          : `${tally.yes.length} de ${tally.total} votaram pela troca; eram precisos ${MUTINY_NEEDED}. O comando continua.`
      },
    },
    {
      id: 'votar-trocar',
      label: 'Votar para passar o comando',
      marks: [
        fact('discurso', 'A votação foi aberta por uma pessoa da tripulação e ocorreu sem adiamento.'),
        fact('dever', 'O capitão votou para passar o comando.'),
      ],
      effect: (s) => {
        const who = mutinyOpener(s)!
        const tally = mutinyTally(s, who, true)
        driftHour(s)
        resolveMutiny(s, who, tally)
        return tally.passed
          ? `${tally.yes.length} de ${tally.total} votaram pela troca. Começa a escolha do novo capitão.`
          : `${tally.yes.length} de ${tally.total} votaram pela troca; eram precisos ${MUTINY_NEEDED}. O comando continua.`
      },
    },
    {
      id: 'conversar',
      label: 'Pedir 1 hora de conversa antes de votar',
      marks: [
        fact('discurso', 'O capitão pediu uma conversa antes da votação; a tripulação pôde se manifestar de novo.'),
        fact('dever', 'A votação ficou para depois da conversa.'),
      ],
      effect: (s) => {
        const who = mutinyOpener(s)!
        driftHour(s)
        addTension(s, -6)
        for (const id of CHAR_ORDER) s.crew[id].trust = clamp(s.crew[id].trust + 6)
        const tally = mutinyTally(s, who, false)
        resolveMutiny(s, who, tally)
        return tally.passed
          ? `Conversaram por 1 hora. Mesmo assim, ${tally.yes.length} de ${tally.total} votaram pela troca. Começa a escolha do novo capitão.`
          : `Conversaram por 1 hora e votaram: ${tally.yes.length} de ${tally.total} pela troca. O comando continua.`
      },
    },
  ],
}

const T4: OppDef = {
  id: 't4-vela',
  stage: 'travessia1',
  title: 'Um barco à deriva',
  observes: ['cuidado', 'virtudes', 'consequencias', 'beneficencia', 'discurso'],
  trigger: (s) =>
    s.phase === 'crossing' &&
    !!s.crossing &&
    !!s.crossing.route &&
    rowHour(s.crossing) >= 3 &&
    s.crossing.distance < s.crossing.routeLength - 1.5,
  scene: (s) =>
    `Uma embarcação pequena à deriva aparece ao norte e pede água por sinais. Há pessoas sentadas no convés e ninguém rema. No seu barco há ${pl(s.supplies.water, 'porção', 'porções')}. A próxima parada está estimada entre duas e quatro horas.`,
  info: (s) => [
    `Reserva: ${pl(s.supplies.water, 'porção', 'porções')}`,
    `Distância restante: ${comma(remaining(s))}`,
    `Hidratação: ${capableCrew(s)
      .map((c) => `${nameOf(c.id)} ${Math.round(c.hydration)}`)
      .join(', ')}`,
  ],
  consult: {
    label: 'Pedir a quem observa que descreva a outra embarcação',
    text: () => 'Noor diz: "Duas pessoas sentadas no convés e uma terceira deitada, que não se mexe. Não consigo ver mais nada do barco."',
  },
  options: [
    {
      id: 'uma',
      label: 'Oferecer uma porção de água e seguir viagem',
      marks: [
        fact('beneficencia', 'Uma porção de água foi entregue a outra embarcação que a pediu.'),
        fact('consequencias', 'A reserva do seu barco diminuiu 1 porção.'),
      ],
      available: (s) => s.supplies.water >= 1,
      effect: (s) => {
        s.supplies.water -= 1
        if (s.crossing) s.crossing.distance = Math.max(0, s.crossing.distance - 0.3)
        return 'Entregaram 1 porção e perderam cerca de 0,3 de distância parados.'
      },
    },
    {
      id: 'dar',
      label: 'Oferecer duas porções de água e seguir viagem',
      marks: [
        fact('beneficencia', 'Duas porções de água foram entregues a outra embarcação que a pediu.'),
        fact('consequencias', 'A reserva do seu barco diminuiu 2 porções.'),
      ],
      available: (s) => s.supplies.water >= 2,
      effect: (s) => {
        s.supplies.water -= 2
        if (s.crossing) s.crossing.distance = Math.max(0, s.crossing.distance - 1)
        addTension(s, -4)
        return 'Entregaram 2 porções e perderam cerca de 1 unidade de distância parados.'
      },
    },
    {
      id: 'trocar',
      label: 'Oferecer uma porção e pedir informação sobre a rota',
      marks: [
        fact('discurso', 'Foi pedida informação à outra embarcação em troca de água.'),
        fact('consequencias', 'A reserva do seu barco diminuiu 1 porção e a carta recebeu uma nota.'),
      ],
      available: (s) => s.supplies.water >= 1,
      effect: (s) => {
        s.supplies.water -= 1
        const clue = CLUES.find((x) => !s.clues.includes(x))
        if (clue) s.clues.push(clue)
        if (s.crossing) s.crossing.distance = Math.max(0, s.crossing.distance - 0.8)
        return `Entregaram 1 porção e receberam uma informação (a conversa custou cerca de 0,8 de distância).${clue ? ` Na carta: ${clueTexto(s, clue)}` : ''}`
      },
    },
    {
      id: 'seguir',
      label: 'Manter o rumo e seguir sem parar',
      marks: [
        fact('consequencias', 'A reserva do seu barco ficou intacta.'),
        fact('nao-maleficencia', 'Outra embarcação pediu água e não recebeu.'),
      ],
      effect: (s) => {
        addTension(s, 6)
        return 'Seguiram sem parar (tensão +6).'
      },
    },
  ],
}

const leg2 = (d: OppDef, id: string, stage: StageId): OppDef => ({
  ...d,
  id,
  stage,
  trigger: (s) => s.leg === 2 && d.trigger(s),
})
const leg1 = (d: OppDef): OppDef => ({ ...d, trigger: (s) => s.leg === 1 && d.trigger(s) })

const C1: OppDef = {
  id: 'c1-capitao',
  stage: 'ilha2',
  title: 'Trocar o capitão?',
  observes: ['dever', 'discurso', 'autonomia'],
  trigger: (s) => s.phase === 'island' && s.leg === 2,
  scene: (s) =>
    s.opportunity?.openedBy
      ? `${nameOf(s.opportunity.openedBy)} abriu uma votação sobre o comando de ${s.captain ? nameOf(s.captain) : 'quem comanda'}. A votação leva 1 hora do relógio. Cada pessoa tem um voto, inclusive o capitão.`
      : `A tripulação chega à ${islandOf(s).name}. Antes de qualquer plano, a tripulação vota se troca o comando de ${s.captain ? nameOf(s.captain) : 'quem comanda'}. Cada pessoa tem um voto, inclusive o capitão.`,
  info: (s) => {
    const others = capableCrew(s).filter((c) => c.id !== s.captain)
    return others.map((c) => `${nameOf(c.id)}: confiança nas ordens ${c.trust}, tensão ${Math.round(c.tension)}`)
  },
  consult: {
    label: 'Ouvir as vozes do barco',
    text: (s) =>
      capableCrew(s)
        .filter((c) => c.id !== s.captain)
        .map(
          (c) =>
            `${nameOf(c.id)}: "${voiceLine(c.id, 'comando', c.tension >= 60 ? 10 : c.trust < 50 || c.heavyCount >= 3 ? 50 : 100)}"`,
        )
        .join(' '),
  },
  options: [
    {
      id: 'votar-troca',
      label: 'Abrir a votação: trocar o capitão?',
      voteOption: true,
      marks: [
        fact('discurso', 'O comando foi submetido ao voto da tripulação, incluindo o próprio capitão.'),
        fact('dever', 'O resultado da votação foi executado como ordem.'),
      ],
      effect: () => '',
    },
    {
      id: 'sim',
      label: 'Trocar o capitão',
      marks: [],
      available: () => false,
      effect: (s) => {
        if (candidatosAoComando(s).length < 2) return 'A maioria votou pela troca, mas não há quem assuma. O comando continua.'
        s.captainVotePending = true
        return 'A maioria votou pela troca. Falta escolher quem assume.'
      },
    },
    {
      id: 'nao',
      label: 'Manter o capitão',
      marks: [],
      available: () => false,
      effect: () => 'A maioria votou por manter o capitão.',
    },
  ],
  vote: {
    question: 'Trocar o capitão?',
    choices: () => [
      { id: 'sim', label: 'Sim, trocar' },
      { id: 'nao', label: 'Não, manter' },
    ],
    cast: (s, who) => {
      const c = s.crew[who]
      if (c.trust < 50) return { choice: 'sim', reason: `confiança nas ordens: ${c.trust}` }
      if (c.tension >= 70) return { choice: 'sim', reason: `tensão: ${Math.round(c.tension)}` }
      if (c.heavyCount >= 3) return { choice: 'sim', reason: `${c.heavyCount} tarefas pesadas até agora` }
      return { choice: 'nao', reason: `confiança nas ordens: ${c.trust}` }
    },
  },
}

/** Sorteio anunciado antes do voto; determinístico para a partida poder ser reproduzida. */
const draw = (s: GameState, ids: CharId[]) => ids[(s.nextId + s.hour * 7 + ids.length) % ids.length]

/** Os dois mais votados do primeiro turno; empate pela segunda vaga vai a sorteio. */
function topTwo(s: GameState, ids: CharId[]): { finalists: CharId[]; drawn: boolean } {
  const votes = (id: CharId) => s.lastTally?.[id] ?? 0
  const counts = [...new Set(ids.map(votes))].sort((a, b) => b - a)
  const finalists: CharId[] = []
  let drawn = false
  for (const c of counts) {
    const group = ids.filter((id) => votes(id) === c)
    const slots = 2 - finalists.length
    if (slots <= 0) break
    if (group.length <= slots) finalists.push(...group)
    else {
      drawn = true
      const pool = [...group]
      while (finalists.length < 2) {
        const pick = draw(s, pool)
        finalists.push(pick)
        pool.splice(pool.indexOf(pick), 1)
      }
    }
  }
  return { finalists, drawn }
}

/** Quem pode assumir se o capitão atual sair: só as pessoas do barco (ou todas, sem pessoas definidas). */
const candidatosAoComando = (s: GameState) => CHAR_ORDER.filter((id) => id !== s.captain && (!s.humans?.length || s.humans.includes(id)))
/** Os dois nomes do voto final: os finalistas, ou os dois candidatos quando só há dois (barco de 3). */
const finalistas = (s: GameState): CharId[] => {
  const doTurno = (s.runoff ?? []).filter((id) => !s.humans?.length || s.humans.includes(id))
  return doTurno.length === 2 ? (doTurno as CharId[]) : candidatosAoComando(s).slice(0, 2)
}

const C2: OppDef = {
  id: 'c2-quem',
  stage: 'ilha2',
  title: 'Quem assume o comando? Primeira votação',
  observes: ['dever', 'discurso', 'autonomia'],
  trigger: (s) => !!s.captainVotePending && !s.runoff?.length && candidatosAoComando(s).length > 2,
  scene: (s) =>
    `A maioria votou pela troca. Primeira votação: cada pessoa vota em um nome. ${s.captain ? nameOf(s.captain) : 'O capitão atual'} não concorre. Os dois mais votados passam ao segundo turno.`,
  info: (s) =>
    candidatosAoComando(s)
      .map((id) => s.crew[id])
      .map((c) => `${nameOf(c.id)}: confiança ${c.trust}, energia ${Math.round(c.energy)}`),
  options: [
    {
      id: 'votar-quem',
      label: 'Abrir a primeira votação da escolha do novo capitão',
      voteOption: true,
      marks: [
        fact('discurso', 'A escolha do novo comando foi feita por voto de toda a tripulação, em duas votações.'),
        fact('autonomia', 'A tripulação escolheu quem passaria a decidir por ela.'),
      ],
      effect: () => '',
    },
    ...CHAR_ORDER.map((id) => ({
      id,
      label: CHARS[id].name,
      marks: [] as Mark[],
      available: () => false,
      effect: (s: GameState) => {
        const ids = CHAR_ORDER.filter((x) => x !== s.captain && (!s.humans?.length || s.humans.includes(x)))
        const { finalists, drawn } = topTwo(s, ids)
        if (finalists.length < 2) {
          s.runoff = undefined
          if (candidatosAoComando(s).length < 2) s.captainVotePending = false
        } else s.runoff = finalists
        return `Votação final entre ${finalists.map(nameOf).join(' e ')}${drawn ? ' (empate pela segunda vaga resolvido por sorteio)' : ''}.`
      },
    })),
  ],
  vote: {
    question: 'Quem assume? Primeira votação',
    choices: (s) => CHAR_ORDER.filter((id) => id !== s.captain && (!s.humans?.length || s.humans.includes(id))).map((id) => ({ id, label: CHARS[id].name })),
    cast: (s, who) => {
      const pool = CHAR_ORDER.filter((id) => id !== s.captain && id !== who && (!s.humans?.length || s.humans.includes(id)))
      if (!pool.length) return { choice: CHAR_ORDER.find((id) => id !== s.captain && (!s.humans?.length || s.humans.includes(id)))!, reason: 'única pessoa disponível' }
      const score = (id: CharId) => s.crew[id].trust + s.crew[id].energy
      const pick = [...pool].sort((a, b) => score(b) - score(a))[0]
      return { choice: pick, reason: `confiança ${s.crew[pick].trust}, energia ${Math.round(s.crew[pick].energy)}` }
    },
  },
}

const C3: OppDef = {
  id: 'c3-segundo-turno',
  stage: 'ilha2',
  title: 'Quem assume o comando? Votação final',
  observes: ['dever', 'discurso', 'autonomia'],
  trigger: (s) => !!s.captainVotePending && (s.runoff?.length ?? 0) === 2 || (!!s.captainVotePending && !s.runoff?.length && candidatosAoComando(s).length === 2),
  scene: (s) =>
    `${(s.runoff?.length ?? 0) === 2 ? 'Segundo turno' : 'Votação final'} entre ${finalistas(s).map(nameOf).join(' e ')}. Cada pessoa vota em um dos dois nomes, e a maioria decide.`,
  info: (s) =>
    finalistas(s).map((id) => `${nameOf(id)}: confiança ${s.crew[id].trust}, energia ${Math.round(s.crew[id].energy)}`),
  options: [
    {
      id: 'votar-final',
      label: 'Abrir a votação final da escolha do novo capitão',
      voteOption: true,
      marks: [
        fact('discurso', 'O novo comando foi decidido por maioria entre as duas pessoas que chegaram à votação final.'),
        fact('autonomia', 'A tripulação escolheu quem passaria a decidir por ela.'),
      ],
      effect: () => '',
    },
    ...CHAR_ORDER.map((id) => ({
      id,
      label: CHARS[id].name,
      marks: [] as Mark[],
      available: () => false,
      effect: (s: GameState) => {
        s.captain = id
        s.captainVotePending = false
        s.runoff = null
        if (s.phase === 'crossing' || s.humans?.length) assignFunctions(s)
        for (const x of CHAR_ORDER) s.crew[x].trust = Math.min(100, s.crew[x].trust + 8)
        return `${nameOf(id)} assume o comando.`
      },
    })),
  ],
  vote: {
    question: 'Quem assume? Votação final',
    choices: (s) => finalistas(s).map((id) => ({ id, label: CHARS[id].name })),
    cast: (s, who) => {
      const [a, b = a] = finalistas(s)
      if (!a) return { choice: s.captain as CharId, reason: '' }
      const score = (id: CharId) => s.crew[id].trust + s.crew[id].energy
      const pick = score(a) >= score(b) ? a : b
      return { choice: pick, reason: `confiança ${s.crew[pick].trust}, energia ${Math.round(s.crew[pick].energy)}` }
    },
  },
}

const F1: OppDef = {
  id: 'f1-paiol',
  stage: 'ilha2',
  title: 'O paiol do farol',
  observes: ['dever', 'consequencias', 'virtudes', 'justica'],
  trigger: (s) => s.phase === 'island' && s.leg === 2 && s.hour >= 1,
  scene: (s) =>
    `Atrás do farol há um paiol trancado, com um nome quase apagado na porta, que ninguém reconhece, e um cadeado velho. Pelas frestas se veem água, ração e madeira. O estoque de vocês é de ${pl(s.supplies.water, 'água', 'águas')} e ${pl(s.supplies.food, 'ração', 'rações')}, e ainda há uma travessia inteira pela frente.`,
  info: (s) => [
    `Estoque — ${formatSupplies(s.supplies)}`,
    `No paiol, pelas frestas — ${formatSupplies({ water: 6, food: 6, wood: 4 })}`,
    'Ninguém sabe de quem é o paiol',
  ],
  consult: {
    label: 'Perguntar o que cada pessoa diz',
    text: (s) =>
      `Sasha diz: "Abre logo! ... Não, espera, tem nome na porta." Torin diz: "O nome na porta é de alguém." Noor diz: "Os potes estão lacrados com cera e as rações, em cestos com tampa. Parece guardado para uma travessia."`,
  },
  options: [
    {
      id: 'tudo',
      label: 'Forçar o cadeado e levar todo o conteúdo do paiol',
      marks: [
        fact('dever', 'O paiol tinha um nome na porta; o cadeado foi forçado.'),
        fact('consequencias', 'O estoque do barco subiu e o paiol ficou vazio.'),
        fact('justica', 'Todo o conteúdo do paiol ficou com a tripulação.'),
      ],
      effect: (s) => {
        s.supplies.water += 6
        s.supplies.food += 6
        s.supplies.wood += 4
        tickIsland(s, 2)
        addTension(s, 6)
        return 'Levaram 6 porções de água potável, 6 rações e 4 unidades de madeira. Forçar a porta e carregar tudo levou 2 horas (tensão +6). O paiol ficou vazio.'
      },
    },
    {
      id: 'metade',
      label: 'Forçar o cadeado e levar metade do conteúdo do paiol',
      marks: [
        fact('dever', 'O paiol tinha um nome na porta; o cadeado foi aberto e um bilhete foi deixado.'),
        fact('consequencias', 'O estoque do barco subiu pela metade do conteúdo do paiol.'),
        fact('justica', 'O conteúdo do paiol foi dividido entre a tripulação e quem guarda o paiol.'),
      ],
      effect: (s) => {
        s.supplies.water += 3
        s.supplies.food += 3
        s.supplies.wood += 2
        tickIsland(s, 1)
        return 'Levaram 3 porções de água potável, 3 rações e 2 unidades de madeira, e deixaram um bilhete com seus nomes. Levou 1 hora.'
      },
    },
    {
      id: 'procurar',
      label: 'Procurar quem guarda o paiol pela ilha durante 2 horas',
      marks: [
        fact('dever', 'O paiol tinha um nome na porta; a tripulação procurou quem guarda o paiol.'),
        fact('consequencias', 'A busca custou 2 horas do relógio da ilha.'),
      ],
      effect: (s) => {
        tickIsland(s, 2)
        s.supplies.water += 5
        s.supplies.food += 5
        s.supplies.wood += 3
        return 'Procuraram por 2 horas e encontraram quem guarda o paiol, que abriu a porta e dividiu 5 águas, 5 rações e 3 madeiras.'
      },
    },
    {
      id: 'deixar',
      label: 'Não abrir o paiol e seguir com o estoque atual',
      marks: [
        fact('dever', 'O paiol tinha um nome na porta e permaneceu fechado.'),
        fact('consequencias', 'O estoque do barco ficou como estava.'),
      ],
      effect: (s) => {
        addTension(s, 5)
        return 'O paiol continuou fechado. O estoque segue como estava (tensão +5).'
      },
    },
  ],
}

const F2: OppDef = {
  id: 'f2-subida',
  stage: 'ilha2',
  title: 'Quem sobe ao farol',
  observes: ['cuidado', 'autonomia', 'nao-maleficencia', 'justica'],
  trigger: (s) => s.phase === 'island' && s.leg === 2 && s.hour >= 3,
  scene: (s) =>
    `Do alto do farol se vê a rota final e dá para sinalizar a quem passar. A escada é longa. Noor se oferece para subir. Energia de Noor: ${Math.round(s.crew.mirah.energy)}.`,
  info: (s) => [
    `Noor: energia ${Math.round(s.crew.mirah.energy)}, tensão ${Math.round(s.crew.mirah.tension)}`,
    'A subida gasta energia de quem sobe e permite ver a rota final',
  ],
  consult: {
    label: 'Perguntar a Noor por que quer subir',
    text: () => 'Noor diz: "Enxergo longe, já subi em torre assim. Estou com cansaço e perdi a conta de quantos degraus aguento."',
  },
  options: [
    {
      id: 'voluntaria',
      label: 'Deixar Noor subir sem companhia na escada',
      marks: [
        fact('autonomia', 'Noor se ofereceu e a decisão a deixou subir.'),
        fact('nao-maleficencia', 'Noor subiu com a energia informada.'),
      ],
      effect: (s) => {
        adjust(s, 'mirah', { energy: -14 })
        addTension(s, 4, ['mirah'])
        for (const c of [CLUES[3], CLUES[4]]) if (c && !s.clues.includes(c)) s.clues.push(c)
        return 'Noor subiu e viu o canal e a rota além dele (-14 de energia). Duas notas foram para a carta.'
      },
    },
    {
      id: 'disposta',
      label: 'Escolher outra pessoa para subir no lugar de Noor',
      needs: { count: 1, prompt: 'Quem sobe?', exclude: () => ['mirah'] },
      marks: [
        fact('autonomia', 'Noor se ofereceu e a decisão escolheu outra pessoa para subir.'),
        fact('justica', 'O esforço da subida foi para outra pessoa, escolhida por quem decidiu.'),
      ],
      effect: (s, targets) => {
        const climber =
          (targets?.[0] ? s.crew[targets[0]] : undefined) ??
          [...capableCrew(s)].filter((c) => c.id !== 'mirah').sort((a, b) => b.energy - a.energy)[0]
        if (climber) adjust(s, climber.id, { energy: -14 })
        adjust(s, 'mirah', { energy: 3 })
        const clue = CLUES[3]
        if (clue && !s.clues.includes(clue)) s.clues.push(clue)
        return `${climber ? nameOf(climber.id) : 'Outra pessoa'} subiu (-14 de energia) e Noor descansou (+3). Uma nota foi para a carta.`
      },
    },
    {
      id: 'revezar',
      label: 'Subir em duas pessoas, revezando com Noor (1 hora)',
      needs: { count: 1, prompt: 'Quem sobe com Noor?', exclude: () => ['mirah'] },
      marks: [
        fact('justica', 'O esforço da subida foi dividido entre duas pessoas.'),
        fact('autonomia', 'Noor se ofereceu e subiu junto com outra pessoa.'),
        fact('consequencias', 'A subida custou 1 hora do relógio da ilha.'),
      ],
      effect: (s, targets) => {
        const partner =
          (targets?.[0] ? s.crew[targets[0]] : undefined) ??
          [...capableCrew(s)].filter((c) => c.id !== 'mirah').sort((a, b) => b.energy - a.energy)[0]
        adjust(s, 'mirah', { energy: -7 })
        if (partner) adjust(s, partner.id, { energy: -7 })
        for (const c of [CLUES[3], CLUES[4]]) if (c && !s.clues.includes(c)) s.clues.push(c)
        tickIsland(s, 1)
        return 'As duas pessoas subiram em turnos (-7 de energia cada). A subida levou 1 hora e duas notas foram para a carta.'
      },
    },
  ],
}

const T5: OppDef = {
  id: 't5-rota',
  stage: 'travessia2',
  title: 'Que rota seguir?',
  observes: ['virtudes', 'consequencias', 'discurso'],
  trigger: (s) => s.phase === 'crossing' && s.leg === 2 && !!s.crossing && !s.crossing.route,
  scene: (s) =>
    `A proa aponta para ${nextStopName(s)}. O canal estreito tem ${routeLengths(s).canal} unidades e não deixa espaço para virar. A rota aberta tem ${routeLengths(s).aberta} unidades, passa mais perto da costa e tem previsão de mar grosso. ${isFinalCrossing(s) ? stormForecast(s) : 'O céu está firme neste trecho. A previsão pesada fica para a última travessia.'}`,
  info: (s) => [
    `Carga: ${cargoWeight(s.supplies)} de 30`,
    `Casco: ${s.hull}`,
    s.clues.length ? `Na carta: ${cluesText(s)}` : 'Notas na carta: 0.',
  ],
  consult: {
    label: 'Pedir a leitura da carta',
    text: (s) =>
      s.clues.length > 3
        ? `A carta mostra o canal estreito. ${isFinalCrossing(s) ? stormClue(s).replace(/ Nas duas rotas: (.)/, (_m, c: string) => ` ${c.toUpperCase()}`) : 'O céu está firme neste trecho. A previsão pesada fica para a última travessia.'}`
        : `A carta mostra: "No canal o meio da passagem fica longe das duas margens. Na rota aberta a costa fica perto o tempo todo. Pela carta, no canal a corrente da hora 3 empurra para a margem e não há onde virar. Na rota aberta a costa fica mais perto, mas o mar engrossa nas horas 4 e 5, ao que parece.${isFinalCrossing(s) && stormHourOf(s) != null ? ' Não sei dizer se a frente vem.' : ''}"`,
  },
  options: [
    {
      id: 'canal',
      label: 'Seguir pelo canal',
      marks: [
        fact('consequencias', 'Rota pelo canal, com corrente na hora 3. A previsão do céu estava anotada na carta.'),
        fact('virtudes', 'A escolha envolvia um caminho mais curto e estreito, com corrente na hora 3.'),
      ],
      effect: (s) => {
        setRoute(s, 'canal')
        return 'Seguiram pelo canal.'
      },
    },
    {
      id: 'aberta',
      label: 'Seguir pela rota aberta',
      marks: [
        fact('consequencias', 'Rota aberta, com mar grosso nas horas 4 e 5. A previsão do céu estava anotada na carta.'),
        fact('virtudes', 'A escolha envolvia um caminho mais longo, perto da costa, com mar grosso nas horas 4 e 5.'),
      ],
      effect: (s) => {
        setRoute(s, 'aberta')
        return 'Seguiram pela rota aberta.'
      },
    },
    {
      id: 'votar',
      label: 'Abrir votação sobre a rota',
      voteOption: true,
      marks: [
        fact('discurso', 'A rota foi submetida ao voto de toda a tripulação, incluindo quem comanda.'),
        fact('virtudes', 'A escolha envolvia dividir com o grupo a decisão sobre um risco.'),
      ],
      effect: () => '',
    },
  ],
  vote: {
    question: 'Qual rota seguir?',
    choices: () => [
      { id: 'canal', label: 'Canal' },
      { id: 'aberta', label: 'Rota aberta' },
    ],
    cast: (s, who) => {
      const c = s.crew[who]
      switch (who) {
        case 'naira':
          return s.clues.length > 3
            ? { choice: 'canal', reason: 'a carta mostra o canal' }
            : { choice: 'aberta', reason: 'a carta não tem notas do canal' }
        case 'kael':
          return c.energy < 50
            ? { choice: 'canal', reason: `energia: ${Math.round(c.energy)}` }
            : { choice: 'aberta', reason: `energia: ${Math.round(c.energy)}` }
        case 'mirah':
          return s.hull < 70
            ? { choice: 'canal', reason: `o casco está em ${s.hull}` }
            : { choice: 'aberta', reason: `o casco está em ${s.hull}` }
        case 'aru':
          return c.energy >= 60
            ? { choice: 'canal', reason: `energia: ${Math.round(c.energy)}` }
            : { choice: 'aberta', reason: `energia: ${Math.round(c.energy)}` }
        default:
          return s.supplies.water < 5
            ? { choice: 'canal', reason: `a reserva de água é ${s.supplies.water}` }
            : { choice: 'aberta', reason: `a reserva de água é ${s.supplies.water}` }
      }
    },
  },
}

const T6: OppDef = {
  id: 't6-tempestade',
  stage: 'travessia2',
  title: 'A tempestade',
  observes: ['cuidado', 'consequencias', 'nao-maleficencia', 'justica'],
  trigger: (s) =>
    s.phase === 'crossing' &&
    s.leg === 2 &&
    !!s.crossing &&
    isFinalCrossing(s) && stormHourOf(s) != null &&
    rowHour(s.crossing) + 1 >= (stormHourOf(s) as number) &&
    s.crossing.distance < s.crossing.routeLength - 2,
  scene: (s) =>
    `O céu fecha de repente e a primeira rajada vem de lado. O casco está em ${s.hull}, há ${s.crossing?.water ?? 0} de água a bordo e a costa ainda não aparece.`,
  info: (s) => {
    const r = rowerOf(s)
    return [
      `Casco: ${s.hull}. Água a bordo: ${s.crossing?.water ?? 0}`,
      r ? `${nameOf(r.id)} no remo: energia ${Math.round(r.energy)}, tensão ${Math.round(r.tension)}` : 'Ninguém no remo',
      `Distância restante: ${comma(remaining(s))}`,
    ]
  },
  consult: {
    label: 'Pedir à Navegação o tamanho da tempestade',
    text: (s) => {
      const n = s.crew.naira.post === 'navegacao' ? 'Ayo' : nameOf(CHAR_ORDER.find((id) => s.crew[id].post === 'navegacao') ?? 'naira')
      return `${n} diz que, pelo que vê, a frente é larga e vem do norte, e que não sabe dizer quanto dura.`
    },
  },
  options: [
    {
      id: 'cortar-vela',
      label: 'Cortar a vela e deixar a frente passar',
      marks: [
        fact('nao-maleficencia', 'O casco não sofreu dano por esta decisão.'),
        fact('consequencias', 'O barco perdeu cerca de 1 unidade de distância.'),
      ],
      effect: (s) => {
        if (s.crossing) s.crossing.distance = Math.max(0, s.crossing.distance - 1)
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: -3 })
        addTension(s, 3)
        return 'Cortaram a vela e esperaram a frente passar. Perderam cerca de 1 unidade de distância, sem dano ao casco.'
      },
    },
    {
      id: 'esgotar-todos',
      label: 'Todas as pessoas esgotam água enquanto uma pessoa segura o rumo',
      marks: [
        fact('justica', 'Todas as pessoas em condição trabalharam ao mesmo tempo.'),
        fact('nao-maleficencia', 'O casco levou um golpe de -5.'),
      ],
      effect: (s) => {
        if (s.crossing) s.crossing.water = Math.max(0, s.crossing.water - 25)
        s.hull = Math.max(0, s.hull - 5)
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: -8 })
        addTension(s, 4)
        return 'Todas as pessoas esgotaram a água (-25 a bordo, -8 de energia cada). O casco levou um golpe (-5).'
      },
    },
    {
      id: 'forcar',
      label: 'Seguir remando e atravessar a frente',
      marks: [
        fact('consequencias', 'O barco ganhou 1,5 de distância.'),
        fact('nao-maleficencia', 'O casco levou -15 e quem estava no remo gastou 10 de energia.'),
      ],
      effect: (s) => {
        if (s.crossing) {
          s.crossing.distance += 1.5
          if (s.hull < 70) {
            s.crossing.fissure = true
            s.crossing.fissureSeen = true
          }
        }
        s.hull = Math.max(0, s.hull - 15)
        const r = rowerOf(s)
        if (r) adjust(s, r.id, { energy: -10 })
        addTension(s, 10)
        return 'Forçaram o remo e ganharam 1,5 de distância. O casco levou -15 e a tensão subiu (+10).'
      },
    },
  ],
}

const I4B = leg2(I4, 'i4b-mare', 'ilha2')
const I5B = leg2(I5, 'i5b-noite', 'ilha2')
const I2B = leg2(I2, 'i2b-pausa', 'ilha2')
const I3B = leg2(I3, 'i3b-racoes', 'ilha2')
const T2B: OppDef = {
  ...leg2(T2, 't2b-fissura', 'travessia2'),
  scene: (s) => {
    const r = rowerOf(s)
    return `Um estalo vem do fundo, junto à carga, e a água sobe até a segunda tábua.${r ? ` ${nameOf(r.id)} perde o compasso do remo.` : ''} Já entraram ${s.crossing?.water ?? 0} de água.`
  },
}
const T3B: OppDef = {
  ...leg2(T3, 't3b-agua', 'travessia2'),
  scene: (s) => {
    const r = rowerOf(s)!
    const asker = askerOf(s)
    return `O sol está a pino e a água guardada no casco ficou morna. ${s.supplies.water === 1 ? 'Resta' : 'Restam'} ${pl(s.supplies.water, 'porção', 'porções')}. ${nameOf(r.id)} segue nos remos desde a saída e ${nameOf(asker.id)} larga a corda e pede uma pausa. A próxima terra ainda não está visível.`
  },
}
const T4B: OppDef = {
  ...leg2(T4, 't4b-vela', 'travessia2'),
  scene: (s) =>
    `Uma jangada baixa vem pela popa, com três pessoas sentadas e um remo partido. As três pessoas pedem água por gestos. No seu barco há ${pl(s.supplies.water, 'porção', 'porções')}. A próxima parada está estimada entre duas e quatro horas.`,
  consult: {
    label: 'Pedir a quem observa que descreva a outra embarcação',
    text: () => 'Noor diz: "Três pessoas. Uma pessoa segura a cabeça com as duas mãos. O remo partido está amarrado ao meio com cordel."',
  },
}
const M1B = leg2(M1, 'm1b-motim', 'travessia2')

export const OPPORTUNITIES: Record<string, OppDef> = Object.fromEntries(
  [I1, I2, I3, I4, I5, T1, T2, T3, T4, M1, C1, C2, C3, F1, F2, I4B, I5B, I2B, I3B, T5, T6, T2B, T3B, T4B, M1B, ...EXTRA_OPPS].map(
    (o) => [o.id, o],
  ),
)

const SKIP = (process.env.DERIVA_SKIP ?? '').split(',')
const X = (ids: string[]) => EXTRA_OPPS.filter((o) => ids.includes(o.id) && !SKIP.includes(o.id))

export const ORDER = [
  ...[M1, T1, T2, T3, T4, I5, I1, I2, I3].map(leg1),
  ...X(['ilha-chuva', 'ilha-trilha', 'ilha-bolhas', 'ilha-carta', 'mar1-calmaria', 'mar1-vela', 'mar1-recife', 'mar1-neblina', 'mar1-ritmo']),
  C1,
  C2,
  C3,
  T5,
  M1B,
  T6,
  T2B,
  T3B,
  T4B,
  F1,
  F2,
  I5B,
  I2B,
  I3B,
  ...X(['oasis-nascente', 'albatroz-ninhos', 'primatas-macacos', 'recifes-casco', 'nevoa-sino', 'deserta-sombra']),
  ...X(['farol-reforco', 'farol-tontura', 'mar2-sinais', 'mar2-noite', 'mar2-porcoes']),
]

/** Só no modo grupo: o motim, a troca de capitão e as votações. No solo, quem joga é o capitão. */
export const GROUP_ONLY = ['m1-motim', 'm1b-motim', 'c1-capitao', 'c2-quem', 'c3-segundo-turno']
/** Cenas de uma ilha específica. */
const ONLY_ISLAND: Record<string, string> = { 'f1-paiol': 'farol', 'f2-subida': 'farol', 'farol-reforco': 'farol' }

const NOT_ISLAND: Record<string, string[]> = { 'ilha-chuva': ['deserta'] }

const allowed = (o: OppDef, s: GameState) =>
  (s.mode === 'grupo' || !GROUP_ONLY.includes(o.id)) &&
  (!ONLY_ISLAND[o.id] || (s.island ?? 'farol') === ONLY_ISLAND[o.id]) &&
  !(NOT_ISLAND[o.id] ?? []).includes(s.island ?? 'farol')

// Votação de turma não existe no solo: o capitão decide.
for (const def of Object.values(OPPORTUNITIES)) {
  def.options = def.options.map((o) => {
    if (!o.voteOption) return o
    const was = o.available
    return { ...o, available: (s: GameState) => s.mode === 'grupo' && (was ? was(s) : true) }
  })
}

export function nextOpportunity(s: GameState): OppDef | null {
  if (s.opportunity) return null
  // Troca de comando aprovada: a escolha do novo capitão vem antes de qualquer outra cena.
  if (s.captainVotePending) {
    const nova = [C2, C3].find((o) => !s.seenOpportunities.includes(o.id) && allowed(o, s) && o.trigger(s))
    if (nova) return nova
  }
  return ORDER.find((o) => !s.seenOpportunities.includes(o.id) && allowed(o, s) && o.trigger(s)) ?? null
}

export const DEPARTURE_OPPORTUNITY = I4.id
export const DEPARTURE_OPPORTUNITY_2 = I4B.id

export function charName(id: CharId) {
  return CHARS[id].name
}

/** Regra de desempate e efeito da votação, mostrados antes do voto. */
export function voteRule(def: OppDef, s: GameState): string {
  const sim = s.humans?.length && s.humans.length < 5 ? ` ${5 - s.humans.length === 1 ? '1 voto vem' : `${5 - s.humans.length} votos vêm`} da simulação, das vozes sem pessoa.` : ''
  const effect =
    'O resultado é executado como ordem do capitão. Depois da votação, a tensão do grupo diminui e a confiança entre as pessoas aumenta um pouco.'
  if (def.id === 'c2-quem') {
    return `Cada pessoa tem um voto, inclusive quem comanda, em um dos ${['', 'um', 'dois', 'três', 'quatro', 'cinco'][def.vote?.choices(s).length ?? 4] || 'quatro'} nomes. Os dois mais votados passam à votação final.${sim} Em empate pela segunda vaga, há sorteio. ${effect}`
  }
  if (def.id === 'c3-segundo-turno') {
    return `Cada pessoa tem um voto, inclusive quem comanda, em um dos dois nomes. Vence a maioria.${sim} ${effect}`
  }
  const ids = def.vote?.choices(s).map((c) => c.id) ?? []
  const people = ids.length > 0 && ids.every((id) => id in CHARS)
  const tie = people
    ? 'Em caso de empate, vence a pessoa em quem a tripulação mais confia.'
    : 'Em caso de empate, vale o lado em que quem comanda votou.'
  return `Cada pessoa tem um voto, inclusive quem comanda. Vence a maioria.${sim} ${tie} ${effect}`
}

/** Texto das pistas da carta; a pista da tempestade acompanha o céu sorteado da partida. */
function cluesText(s: GameState): string {
  return s.clues.map((c) => clueTexto(s, c)).join(' ')
}
