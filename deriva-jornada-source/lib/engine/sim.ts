import { pl } from './plural'
import { CHARS, CHAR_ORDER, CLUES, TASKS, skillFactor, clueTexto } from './data'
import { fatorDaTarefa, lerCadencia, pessoasDeRemoECasco, ehHumano, limparConserto, resolverPedidosSemGuarda } from './funcoes'
import { startOf, CAPACITY, MAX_HOUR, RHYTHMS, TASK_TOOL, cargoMultiplier, cargoWeight, clamp, clockLabel, formatSupplies, tensionBand, tideAt, yieldFor, CURRENT_FACTOR, CURRENT_LABEL, POSTS, rotuloDaFuncao, TECHNIQUES, currentAt, ISLANDS, drawRoute, DEFAULT_POINTS, isFinalCrossing, routeLengths, stopOf, pointsOf, islandOf, profileOf, PROFILES } from './rules'
import type {
  CascoAction,
  CharId,
  Crew,
  CrossingState,
  OrderRecord,
  DeliveryTiming,
  NavFocus,
  DiaryKind,
  GameState,
  OutcomeKind,
  Post,
  RouteId,
  Rhythm,
  StageId,
  GameMode,
  Quota,
  Stance,
  Supplies,
  Technique,
  TaskId,
} from './types'
import { rowHour } from './rules'

export function newGame(
  mode: GameMode = 'solo',
  seed: number = Math.floor(Math.random() * 2 ** 31),
  points: 3 | 4 | 5 = DEFAULT_POINTS,
): GameState {
  const profile = PROFILES[mode]
  const route = drawRoute(seed, mode, points - 2)
  const crew = {} as Record<CharId, Crew>
  for (const id of CHAR_ORDER) {
    const def = CHARS[id]
    crew[id] = {
      id,
      ...def.initial,
      condition: 100,
      task: null,
      post: def.post,
      incapacitated: false,
      heavyCount: 0,
      tension: 10,
      trust: 60,
      swapped: false,
    }
  }
  return {
    mode,
    seed,
    island: route[0],
    points,
    route,
    stop: 1,
    phase: 'intro',
    captain: null,
    leg: 1,
    captainVotePending: false,
    crew,
    supplies: { ...profile.supplies },
    load: { water: 0, food: 0, wood: 0 },
    hull: profile.hull,
    structures: { shelter: false, fire: false },
    hour: 0,
    departureHour: null,
    clues: [],
    crossing: null,
    opportunity: null,
    seenOpportunities: [],
    decisions: [],
    diary: [],
    mood: {},
    reflections: {},
    summaryStage: null,
    outcome: null,
    nextId: 1,
  }
}

/** Cenas das etapas 2 que se repetem a cada ilha do meio e a cada travessia intermediária. */
export const REPEATABLE = [
  'i5b-noite', 'i2b-pausa', 'i3b-racoes', 'i4b-mare', 'farol-tontura',
  't5-rota', 't2b-fissura', 't3b-agua', 't4b-vela', 'mar2-sinais', 'mar2-noite', 'mar2-porcoes',
]

export function stageOf(s: GameState): StageId {
  if (s.leg === 2) return s.phase === 'crossing' ? 'travessia2' : 'ilha2'
  return s.phase === 'crossing' ? 'travessia1' : 'ilha1'
}

export function whenLabel(s: GameState) {
  if (s.phase === 'crossing' && s.crossing) return `Travessia, hora ${rowHour(s.crossing) + 1}`
  return clockLabel(s.hour)
}

export function addDiary(
  s: GameState,
  kind: DiaryKind,
  text: string,
  decisionId?: string,
  when?: string,
  extra?: { quem?: CharId; leitores?: CharId[] },
) {
  s.diary.push({
    id: s.nextId++,
    when: when ?? whenLabel(s),
    stage: stageOf(s),
    stop: stopOf(s),
    kind,
    text,
    decisionId,
    ...(extra?.quem ? { quem: extra.quem } : {}),
    ...(extra?.leitores ? { leitores: extra.leitores } : {}),
  })
}

export function nameOf(id: CharId) {
  return CHARS[id].name
}

export function adjust(
  s: GameState,
  id: CharId,
  d: Partial<Pick<Crew, 'energy' | 'hydration' | 'food' | 'condition'>>,
) {
  const c = s.crew[id]
  if (d.energy) c.energy = clamp(c.energy + d.energy)
  if (d.hydration) c.hydration = clamp(c.hydration + d.hydration)
  if (d.food) c.food = clamp(c.food + d.food)
  if (d.condition) c.condition = clamp(c.condition + d.condition)
}

export function shiftTension(s: GameState, c: Crew, delta: number) {
  if (c.incapacitated || !delta) return
  const before = c.tension
  c.tension = clamp(before + delta)
  if (before < 60 && c.tension >= 60) {
    addDiary(s, 'evento', `${nameOf(c.id)} está com tensão acima de 60 e rende menos.`)
  }
}

export function addTension(s: GameState, delta: number, ids: CharId[] = CHAR_ORDER) {
  for (const id of ids) shiftTension(s, s.crew[id], delta)
}

export function worstEnergy(s: GameState): Crew {
  return CHAR_ORDER.map((id) => s.crew[id])
    .filter((c) => !c.incapacitated)
    .sort((a, b) => a.energy - b.energy)[0]
}

export function capableCrew(s: GameState) {
  return CHAR_ORDER.map((id) => s.crew[id]).filter((c) => !c.incapacitated)
}

function toolInUse(s: GameState, tool: string, except: CharId) {
  return CHAR_ORDER.some((id) => {
    const c = s.crew[id]
    return id !== except && c.task && TASK_TOOL[c.task.taskId] === tool
  })
}

const RESOURCE_OF: Partial<Record<TaskId, 'water' | 'food' | 'wood'>> = {
  'water-near': 'water',
  'food-near': 'food',
  'food-far': 'food',
  fish: 'food',
  'wood-near': 'wood',
  'wood-fallen': 'wood',
}

export function canAssign(s: GameState, id: CharId, taskId: TaskId): { ok: boolean; reason?: string } {
  const c = s.crew[id]
  const def = TASKS[taskId]
  if (c.incapacitated) return { ok: false, reason: 'Sem condição de trabalhar' }
  if (c.task) return { ok: false, reason: 'Já está numa tarefa' }
  if (def.heavy && c.energy < 20) return { ok: false, reason: 'Sem energia para tarefa pesada' }
  if (def.wood > s.supplies.wood) return { ok: false, reason: `Faltam madeiras (${def.wood})` }
  const tool = TASK_TOOL[taskId]
  if (tool && toolInUse(s, tool, id)) return { ok: false, reason: `O ${tool} já está em uso` }
  if (s.hour + def.hours > MAX_HOUR) return { ok: false, reason: 'A noite chega antes do fim' }
  if (taskId === 'build-shelter' && s.structures.shelter) return { ok: false, reason: 'Abrigo já construído' }
  if (taskId === 'build-fire' && s.structures.fire) return { ok: false, reason: 'Fogueira já acesa' }
  if (
    (taskId === 'build-shelter' || taskId === 'build-fire' || taskId === 'rebuild') &&
    CHAR_ORDER.some((o) => o !== id && s.crew[o].task?.taskId === taskId)
  )
    return { ok: false, reason: 'Já está sendo feito por outra pessoa' }
  if (taskId === 'rebuild' && s.hull >= 90) return { ok: false, reason: 'O casco já está em 90 ou mais' }
  if (s.leg === 2) {
    const isl = islandOf(s)
    const res = RESOURCE_OF[taskId]
    if (res && isl.yield[res] === 0) return { ok: false, reason: 'A ilha não oferece isso' }
    if (taskId === 'rest' && isl.noRest && !s.structures.shelter) return { ok: false, reason: 'Sem abrigo, ninguém repousa de verdade aqui' }
  }
  if (taskId === 'observe' && s.clues.length >= CLUES.length) return { ok: false, reason: 'Nada novo no horizonte' }
  return { ok: true }
}

export function assignTask(s: GameState, id: CharId, taskId: TaskId) {
  if (!canAssign(s, id, taskId).ok) return
  const def = TASKS[taskId]
  s.supplies.wood -= def.wood
  if (def.heavy) {
    s.crew[id].heavyCount += 1
    if (s.crew[id].heavyCount >= 3) s.crew[id].trust = clamp(s.crew[id].trust - 3)
  }
  s.crew[id].task = { taskId, remaining: def.hours, total: def.hours, reservedWood: def.wood }
  diarioTarefa(s, id, `${nameOf(id)} começou: ${def.label.toLowerCase()} (${def.hours} h).`)
}

export function cancelTask(s: GameState, id: CharId, silent = false) {
  const c = s.crew[id]
  if (!c.task) return
  s.supplies.wood += c.task.reservedWood
  if (!silent)
    addDiary(
      s,
      'tarefa',
      `Chamaram ${nameOf(id)} de volta: ${TASKS[c.task.taskId].label.toLowerCase()} interrompida.`,
    )
  c.task = null
}

function updateCondition(s: GameState, c: Crew) {
  if (c.incapacitated) return
  let drop = 0
  if (c.hydration <= 0) drop += 15
  else if (c.hydration <= 15) drop += 8
  if (c.food <= 5) drop += 4
  if (!drop) return
  c.condition = clamp(c.condition - drop)
  if (c.condition <= 0) {
    c.incapacitated = true
    cancelTask(s, c.id, true)
    addDiary(s, 'evento', `${nameOf(c.id)} ficou sem condição de seguir. Fora de qualquer posto.`)
  } else if (c.condition < 50) {
    addDiary(s, 'evento', `A condição de ${nameOf(c.id)} caiu para ${c.condition}.`)
  }
}

/** Entrada de tarefa no diário: no modo tripulação, só quem delegou, quem fez e quem cuida do estoque leem. */
function diarioTarefa(s: GameState, id: CharId, text: string) {
  const guarda = s.mode === 'grupo' ? functionHolder(s, 'provisoes')?.id : undefined
  const leitores = s.mode === 'grupo' ? [...new Set([...(s.captain ? [s.captain] : []), id, ...(guarda ? [guarda] : [])])] : undefined
  addDiary(s, 'tarefa', text, undefined, undefined, { quem: id, leitores })
}

function completeTask(s: GameState, c: Crew) {
  if (!c.task) return
  const def = TASKS[c.task.taskId]
  const y = yieldFor(c)
  const who = nameOf(c.id)
  c.energy = clamp(c.energy + def.energy - (def.energy < 0 ? tensionBand(c.tension).extra : 0))
  c.hydration = clamp(c.hydration - def.hydration)
  const resMul = (r: 'water' | 'food' | 'wood') => (s.leg === 2 ? islandOf(s).yield[r] : startOf(s).yield[r])
  const perf = fatorDaTarefa(s, c.id)
  const gain = (max: number, r: 'water' | 'food' | 'wood' = 'food') => Math.max(1, Math.round(max * y * resMul(r) * perf))
  switch (def.id) {
    case 'wood-near': {
      const n = gain(4, 'wood')
      s.supplies.wood += n
      diarioTarefa(s, c.id, `${who} derrubou e arrastou ${n} ${n === 1 ? 'madeira' : 'madeiras'} até a praia.`)
      break
    }
    case 'wood-fallen':
      s.supplies.wood += Math.max(1, Math.round(resMul('wood') * (perf >= 1 ? 1.5 : 1)))
      diarioTarefa(s, c.id, `${who} recolheu madeira caída.`)
      break
    case 'food-near':
    case 'food-far': {
      const n = gain(def.id === 'food-near' ? 4 : 7)
      s.supplies.food += n
      diarioTarefa(s, c.id, `${who} voltou com ${pl(n, 'ração', 'rações')}.`)
      break
    }
    case 'water-near': {
      const n = gain(5, 'water')
      s.supplies.water += n
      diarioTarefa(s, c.id, `${who} voltou com ${n} ${n === 1 ? 'porção' : 'porções'} de água potável.`)
      break
    }
    case 'repair':
    case 'reinforce': {
      const base = def.id === 'repair' ? 25 : 30
      const n = Math.round(base * (y >= 0.85 ? 1 : y) * fatorDaTarefa(s, c.id))
      s.hull = clamp(s.hull + n)
      diarioTarefa(
        s,
        c.id,
        `${who} concluiu o ${def.id === 'repair' ? 'reparo' : 'reforço'}: casco +${n} (agora ${s.hull}).`,
      )
      break
    }
    case 'rebuild': {
      const target = Math.min(100, Math.round(90 * (y >= 0.85 ? 1 : y) * fatorDaTarefa(s, c.id)))
      s.hull = Math.max(s.hull, target)
      diarioTarefa(s, c.id, `${who} reconstruiu o barco: casco em ${s.hull}.`)
      break
    }
    case 'build-shelter':
      s.structures.shelter = true
      diarioTarefa(s, c.id, `${who} terminou o abrigo: cada repouso na ilha agora rende mais.`)
      break
    case 'build-fire':
      s.structures.fire = true
      diarioTarefa(s, c.id, `${who} acendeu a fogueira: a comida de todo mundo vai durar mais.`)
      break
    case 'fish': {
      const favorable = tideAt(s.hour, s.leg, s).favorable
      const n = gain(favorable ? 5 : 2)
      s.supplies.food += n
      diarioTarefa(s, c.id, `${who} pescou ${pl(n, 'ração', 'rações')} (${favorable ? 'maré a favor' : 'maré contrária'}).`)
      break
    }
    case 'observe': {
      const clue = CLUES.find((x) => !s.clues.includes(x))
      if (clue) {
        s.clues.push(clue)
        diarioTarefa(s, c.id, `${who} marcou na carta: ${clueTexto(s, clue)}`)
      }
      break
    }
    case 'rest':
      if (s.structures.shelter) c.energy = clamp(c.energy + 6)
      if (s.leg === 2) c.energy = clamp(c.energy + islandOf(s).restBonus * 2)
      diarioTarefa(s, c.id, `${who} repousou${s.structures.shelter ? ' no abrigo' : ''} e recuperou fôlego.`)
      break
  }
  c.task = null
}

export function tickIsland(s: GameState, hours: number, semLadroes = false) {
  for (let i = 0; i < hours; i++) {
    s.hour += 1
    for (const id of CHAR_ORDER) {
      const c = s.crew[id]
      if (c.incapacitated) continue
      const pf = profileOf(s)
      const extra = s.leg === 2 ? islandOf(s).extraThirst : 0
      c.hydration = clamp(c.hydration - Math.max(0.5, 2 * pf.thirst + extra))
      c.food = clamp(c.food - (s.structures.fire ? 0.5 : 1) * pf.hunger)
      if (c.task) {
        c.task.remaining -= 1
        if (c.task.remaining <= 0) completeTask(s, c)
        else c.task.terminou = false
      }
    }
    if (!semLadroes && s.leg === 2 && islandOf(s).thieves && s.supplies.food > 0) {
      const AWAY = ['wood-near', 'wood-fallen', 'food-near', 'food-far', 'water-near', 'rest']
      // Vigia quem está acordado na praia: sem tarefa ou em tarefa que não sai dela.
      const guard = CHAR_ORDER.some((o) => !s.crew[o].incapacitated && !(s.crew[o].task && AWAY.includes(s.crew[o].task!.taskId)))
      if (!guard) {
        const lost = Math.min(2, s.supplies.food)
        s.supplies.food -= lost
        addDiary(s, 'evento', `Os macacos desceram das árvores e levaram ${lost === 1 ? 'uma ração' : 'rações'} do estoque. Estoque agora: ${s.supplies.food} ${s.supplies.food === 1 ? 'ração' : 'rações'}. Todas as pessoas estavam fora da praia ou dormindo.`)
      }
    }
    for (const id of CHAR_ORDER) {
      const c = s.crew[id]
      if (c.incapacitated) continue
      let d = -1
      if (c.task?.taskId === 'rest') d -= s.structures.shelter ? 6 : 4
      if (c.task && c.heavyCount >= 3) d += 3
      if (c.energy < 40) d += 2
      if (c.hydration < 30) d += 2
      if (s.structures.fire) d -= 1
      shiftTension(s, c, d)
      c.trust = clamp(c.trust + (c.tension < 40 ? 1 : c.tension >= 60 ? -2 : 0))
      updateCondition(s, c)
    }
  }
}

export function advanceIsland(s: GameState) {
  const active = CHAR_ORDER.map((id) => s.crew[id].task).filter(Boolean)
  const comHumano = s.mode === 'grupo' && CHAR_ORDER.some((id) => s.crew[id].task && ehHumano(s, id))
  // com pessoas reais trabalhando, cada hora é uma rodada da atividade
  const step = comHumano ? 1 : active.length ? Math.min(...active.map((t) => t!.remaining)) : 1
  tickIsland(s, Math.max(1, Math.min(step, MAX_HOUR - s.hour)))
}

export function giveSupply(s: GameState, id: CharId, kind: 'water' | 'food') {
  if (s.supplies[kind] < 1) return
  const c = s.crew[id]
  if (c.incapacitated && kind === 'food') return
  s.supplies[kind] -= 1
  if (kind === 'water') adjust(s, id, { hydration: 20 })
  else adjust(s, id, { food: 20 })
  addDiary(s, 'tarefa', `${nameOf(id)} recebeu ${kind === 'water' ? 'uma porção de água potável' : 'uma ração'}.`)
}

export function prepareDeparture(s: GameState) {
  for (const id of CHAR_ORDER) {
    if (s.crew[id].task) cancelTask(s, id)
  }
}

export function enterBoarding(s: GameState) {
  s.phase = 'boarding'
  if (s.humans?.length) assignFunctions(s)
  s.requestsSet = {}
  s.load = { ...s.supplies }
}

export function boardingWeight(s: GameState) {
  return cargoWeight(s.load)
}

export type CrewFunction = Exclude<Post, 'comando'>

export const FUNCTION_LABEL: Record<CrewFunction, string> = {
  remo: 'Remo',
  navegacao: 'Navegação',
  casco: 'Casco',
  provisoes: 'Provisões e cuidado',
}

/** O capitão só comanda; as outras quatro pessoas ocupam uma função cada, pela experiência de cada uma. */
export function assignFunctions(s: GameState) {
  const used = new Set<CharId>(s.captain ? [s.captain] : [])
  if (s.captain) s.crew[s.captain].post = 'comando'
  for (const fn of ['remo', 'navegacao', 'casco', 'provisoes'] as CrewFunction[]) {
    const livre = (id: CharId) => !used.has(id) && !s.crew[id].incapacitated
    const who = CHAR_ORDER.find((id) => livre(id) && s.crew[id].post === fn) ?? FUNCTION_PREFERENCE[fn].find(livre)
    if (!who) continue
    used.add(who)
    s.crew[who].post = fn
  }
  for (const id of CHAR_ORDER) if (!used.has(id)) s.crew[id].post = 'comando'
}

/** Quem ocupa cada função quando o capitão não designou ninguém: pela experiência de cada pessoa, sem repetir. */
const FUNCTION_PREFERENCE: Record<CrewFunction, CharId[]> = {
  remo: ['aru', 'kael', 'torin', 'mirah', 'naira'],
  navegacao: ['naira', 'torin', 'mirah', 'aru', 'kael'],
  casco: ['kael', 'mirah', 'aru', 'torin', 'naira'],
  provisoes: ['mirah', 'torin', 'naira', 'kael', 'aru'],
}

/** O que cada função pede para levar (GDD v3, seção 6). */
export const BASE_REQUEST: Record<CrewFunction, Supplies> = {
  casco: { water: 4, food: 4, wood: 10 },
  provisoes: { water: 14, food: 14, wood: 0 },
  remo: { water: 6, food: 6, wood: 0 },
  navegacao: { water: 8, food: 8, wood: 2 },
}

export interface CargoRequest {
  who: CharId
  fn: CrewFunction
  load: Supplies
}

export function cargoRequests(s: GameState): CargoRequest[] {
  const used = new Set<CharId>(s.captain ? [s.captain] : [])
  return (['remo', 'navegacao', 'casco', 'provisoes'] as CrewFunction[]).flatMap((fn) => {
    const livre = (id: CharId) => !used.has(id) && !s.crew[id].incapacitated
    const who = CHAR_ORDER.find((id) => livre(id) && s.crew[id].post === fn) ?? FUNCTION_PREFERENCE[fn].find(livre)
    if (!who) return []
    used.add(who)
    const b = s.requestsSet?.[fn] ?? BASE_REQUEST[fn]
    return [
      {
        who,
        fn,
        load: {
          water: Math.min(b.water, s.supplies.water),
          food: Math.min(b.food, s.supplies.food),
          wood: Math.min(b.wood, s.supplies.wood),
        },
      },
    ]
  })
}

const median = (xs: number[]) => {
  const a = [...xs].sort((x, y) => x - y)
  const m = a.length >> 1
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2)
}

/** Mediana de cada item entre os pedidos, cortada no limite do barco. A regra aparece antes de todos começarem. */
export function medianLoad(s: GameState): Supplies {
  const reqs = cargoRequests(s)
  const load: Supplies = {
    water: median(reqs.map((r) => r.load.water)),
    food: median(reqs.map((r) => r.load.food)),
    wood: median(reqs.map((r) => r.load.wood)),
  }
  while (cargoWeight(load) > CAPACITY) {
    const kind = (['water', 'food', 'wood'] as const).reduce((a, b) =>
      load[b] * (b === 'wood' ? 2 : 1) > load[a] * (a === 'wood' ? 2 : 1) ? b : a,
    )
    load[kind] -= 1
  }
  return load
}

export function depart(s: GameState) {
  const weight = cargoWeight(s.load)
  if (weight > CAPACITY) return
  const requestsText = cargoRequests(s)
    .map((r) => `${nameOf(r.who)} (${FUNCTION_LABEL[r.fn]}): ${formatSupplies(r.load, { omitZero: true }) || 'sem pedido'}`)
    .join('; ')
  const left = {
    water: s.supplies.water - s.load.water,
    food: s.supplies.food - s.load.food,
    wood: s.supplies.wood - s.load.wood,
  }
  s.supplies = { ...s.load }
  s.departureHour = s.hour
  if (s.leg === 2 && islandOf(s).hullOnLeave) {
    s.hull = Math.max(0, s.hull - islandOf(s).hullOnLeave)
    addDiary(s, 'evento', `Sair da praia raspou o casco nos recifes: -${islandOf(s).hullOnLeave} (agora ${s.hull}).`)
  }
  assignFunctions(s)
  const tide = tideAt(s.hour, s.leg, s)
  s.crossing = {
    route: null,
    routeLength: 0,
    distance: 0,
    hourIdx: 0,
    rhythm: 'constante',
    water: 0,
    fissure: false,
    fissureSeen: false,
    fissureOpenedAt: null,
    tideFactor: tide.factor,
    report: null,
    reefHit: false,
    rhythmOrdered: false,
    technique: null,
    stance: null,
    navFocus: null,
    cascoAction: null,
    timing: null,
    quota: null,
    restId: null,
    talkId: null,
  }
  const leftText = formatSupplies(left, { omitZero: true })
  addDiary(
    s,
    'sistema',
    `Zarparam às ${clockLabel(s.hour)} com carga ${weight}/${CAPACITY}. ${tide.label}.${leftText ? ` Ficou na praia: ${leftText}.` : ''}`,
  )
  addDiary(s, 'sistema', `Pedidos de carga: ${requestsText}. Carga final: ${formatSupplies(s.supplies)}.`)
  s.phase = 'summary'
  s.summaryStage = s.leg === 2 ? 'ilha2' : 'ilha1'
}

export function setRoute(s: GameState, route: RouteId) {
  if (!s.crossing) return
  s.crossing.route = route
  // Travessias intermediárias são mais curtas que a final, para a tripulação poder chegar até o continente.
  s.crossing.routeLength = routeLengths(s)[route]
}

export function setPost(s: GameState, id: CharId, post: Post) {
  const c = s.crew[id]
  if (c.incapacitated || post === 'comando' || c.post === 'comando') return
  const holder = CHAR_ORDER.map((x) => s.crew[x]).find((x) => x.id !== id && x.post === post && !x.incapacitated)
  if (holder) holder.post = c.post
  if (s.phase === 'crossing' && c.post !== post) {
    c.swapped = true
    if (holder) holder.swapped = true
    addDiary(
      s,
      'evento',
      `${nameOf(id)} muda de posto${holder ? ` e ${nameOf(holder.id)} cobre o posto anterior` : ''}: meia hora de adaptação sem rendimento.`,
    )
  }
  c.post = post
  if (s.crossing?.consertando && post !== 'remo' && post !== 'casco' && s.crossing.consertando === id) s.crossing.consertando = null
  if (holder && s.crossing?.consertando === holder.id && holder.post !== 'remo' && holder.post !== 'casco') s.crossing.consertando = null
}

export function finishCrossing(s: GameState, kind: OutcomeKind, text: string, title: string) {
  addDiary(s, 'sistema', `${title}. ${text}`, undefined, 'Chegada')
  s.outcome = { kind, title, text }
  s.phase = 'summary'
  s.summaryStage = s.leg === 2 ? 'travessia2' : 'travessia1'
}

const emptyQuota = (): Record<CharId, Quota> =>
  Object.fromEntries(CHAR_ORDER.map((id) => [id, { water: false, food: false }])) as Record<CharId, Quota>

/** Ordens dadas pelo capitão. Vazio significa que a pessoa da função decide pela condição do momento. */
export function controls(c: CrossingState) {
  return {
    technique: c.technique ?? null,
    stance: c.stance ?? null,
    navFocus: c.navFocus ?? null,
    cascoAction: c.cascoAction ?? null,
    timing: c.timing ?? null,
    quota: c.quota ?? null,
    restId: c.restId ?? null,
    talkId: c.talkId ?? null,
  }
}

/** Ponto de partida da cota quando uma pessoa cuida de Provisões: igual para todos, sem apontar ninguém. */
function igualParaTodos(s: GameState): Record<CharId, Quota> {
  const q = emptyQuota()
  for (const id of CHAR_ORDER) if (!s.crew[id].incapacitated) q[id] = { water: true, food: true }
  return q
}

/** Cota que Provisões e cuidado entrega sozinha: água a quem está abaixo de 50 e ração a quem está abaixo de 40. */
export function autoQuota(s: GameState): Record<CharId, Quota> {
  const q = emptyQuota()
  for (const id of CHAR_ORDER) {
    const x = s.crew[id]
    if (x.incapacitated) continue
    q[id] = { water: x.hydration < 50, food: x.food < 40 }
  }
  return q
}

/** O que vai acontecer na hora: a ordem do capitão, ou a decisão da pessoa pela condição dela. */
export function resolved(s: GameState) {
  const c = s.crossing!
  const o = controls(c)
  const hourNo = c.hourIdx - (c.lostHours ?? 0) + 1
  const rower = functionHolder(s, 'remo')
  const wood = s.supplies.wood
  const rhythm: Rhythm = c.rhythmOrdered ? c.rhythm : rower && rower.energy < 50 ? 'tranquilo' : 'constante'
  const navFocus: NavFocus =
    o.navFocus ??
    (s.mode === 'grupo' && functionHolder(s, 'navegacao') && ehHumano(s, functionHolder(s, 'navegacao')!.id)
      ? 'carta'
      : (c.fissure && !c.fissureSeen) || (c.route === 'recifes' && hourNo === 2)
        ? 'luneta'
        : 'carta')
  const cascoAction: CascoAction =
    s.mode !== 'grupo' && o.cascoAction === 'vedar' && wood < 1
      ? 'esgotar'
      : o.cascoAction ?? (c.fissure && c.fissureSeen && (s.mode === 'grupo' || wood >= 1) ? 'vedar' : 'esgotar')
  return {
    rhythm,
    technique: o.technique ?? ('longa' as Technique),
    stance: o.stance ?? ('seguir' as Stance),
    navFocus,
    cascoAction,
    timing: o.timing ?? ('durante' as DeliveryTiming),
    quota: o.quota ?? (s.mode === 'grupo' && functionHolder(s, 'provisoes') && ehHumano(s, functionHolder(s, 'provisoes')!.id) ? igualParaTodos(s) : autoQuota(s)),
    restId: o.restId,
    talkId: o.talkId,
    auto: {
      rhythm: !c.rhythmOrdered,
      technique: o.technique === null,
      stance: o.stance === null,
      navFocus: o.navFocus === null,
      cascoAction: o.cascoAction === null,
      timing: o.timing === null,
      quota: o.quota === null,
    },
  }
}

export function functionHolder(s: GameState, fn: Post) {
  return CHAR_ORDER.map((id) => s.crew[id]).find((x) => x.post === fn && !x.incapacitated)
}

/** Correnteza da hora, como ela age no barco. Na rota do canal, a corrente favorável só vale com a carta em mãos. */
export function effectiveCurrent(s: GameState, hourNo: number) {
  const c = s.crossing!
  const k = resolved(s)
  const nav = functionHolder(s, 'navegacao')
  let cur = currentAt(c.route, hourNo)
  if (c.route === 'canal' && hourNo === 3) {
    cur = nav && k.navFocus === 'carta' ? 'favoravel' : nav ? 'lateral' : 'contraria'
  }
  const strong = c.route === 'canal' && hourNo === 3 && cur === 'favoravel'
  const pf = profileOf(s)
  const base = cur === 'contraria' ? pf.currentAgainst : cur === 'favoravel' ? pf.currentWith : CURRENT_FACTOR[cur]
  const factor = k.stance === 'contornar' ? 1 : strong ? 1.3 : base
  return { cur, factor }
}

/** Entrada de água por hora com a fissura aberta: a taxa da fissura mais o vazamento do casco abaixo de 70. */
export function fissureInflow(s: GameState) {
  const c = s.crossing
  return (c?.route === 'recifes' ? 12 : 6) + Math.max(0, Math.round((70 - s.hull) / 10))
}

export function advanceFor(
  s: GameState,
  rhythmKey: Rhythm,
  hourNo: number,
  rower: Pick<Crew, 'energy' | 'hydration' | 'food'> & { tension?: number; id?: CharId; swapped?: boolean },
) {
  const c = s.crossing!
  const k = resolved(s)
  const rough =
    (c.route === 'externa' && hourNo >= 3 && hourNo <= 4) || (c.route === 'aberta' && hourNo >= 4 && hourNo <= 5)
  const navigator = functionHolder(s, 'navegacao')
  const navBonus = navigator ? (navigator.id === 'naira' ? 1.15 : 1.1) : 1
  const cargoMult = cargoMultiplier(cargoWeight(s.supplies)) ?? 1.25
  const raw =
    (RHYTHMS[rhythmKey].advance *
      TECHNIQUES[k.technique].advance *
      effectiveCurrent(s, hourNo).factor *
      yieldFor(rower) *
      (rower.id ? skillFactor(rower.id, 'remo') : 1) *
      (rower.swapped ? 0.5 : 1) *
      (rough ? 0.85 : 1) *
      navBonus *
      (c.water >= 60 ? 0.85 : 1) *
      c.tideFactor) /
    cargoMult
  return { advance: Math.round(raw * 10) / 10, rough }
}

/** Energia que o remo gasta numa hora com as escolhas atuais. */
function rowCost(s: GameState, rhythmKey: Rhythm, rough: boolean) {
  const k = resolved(s)
  return (
    RHYTHMS[rhythmKey].energy *
    profileOf(s).rowing *
    TECHNIQUES[k.technique].energy *
    (k.stance === 'contornar' ? 1.25 : 1) *
    (rough ? 1.25 : 1)
  )
}

export interface RhythmProjection {
  advance: number
  hoursLeft: number | null
  energyAfterHour: number
  energyAtEnd: number
  hydrationAtEnd: number
  rowerId: CharId
}

/** Projeta a travessia mantendo o mesmo remador, o mesmo ritmo e as mesmas escolhas até a chegada. */
export function projectRhythm(s: GameState, rhythmKey: Rhythm): RhythmProjection | null {
  const c = s.crossing
  if (!c || !c.route) return null
  const rower = functionHolder(s, 'remo') ?? (s.mode === 'grupo' ? functionHolder(s, 'casco') : undefined)
  if (!rower) return null
  const R = RHYTHMS[rhythmKey]
  let energy = rower.energy
  let hydration = rower.hydration
  let food = rower.food
  let distance = c.distance
  let first = 0
  let energyAfterHour = energy
  let hoursLeft: number | null = null
  for (let i = 0; i < 14; i++) {
    const hourNo = c.hourIdx - (c.lostHours ?? 0) + 1 + i
    const { advance, rough } = advanceFor(s, rhythmKey, hourNo, { energy, hydration, food, tension: rower.tension, id: rower.id, swapped: i === 0 ? rower.swapped : false })
    if (i === 0) first = advance
    distance += advance
    energy = clamp(energy - rowCost(s, rhythmKey, rough))
    hydration = clamp(hydration - R.hydration)
    food = clamp(food - 1)
    if (i === 0) energyAfterHour = energy
    if (distance >= c.routeLength) {
      hoursLeft = i + 1
      break
    }
  }
  return {
    advance: first,
    hoursLeft,
    energyAfterHour,
    energyAtEnd: energy,
    hydrationAtEnd: hydration,
    rowerId: rower.id,
  }
}

/** Intervalo de horas até a chegada. Alarga quando a tripulação está cansada ou sem Navegação. */
export function etaRange(s: GameState, hoursLeft: number | null) {
  if (hoursLeft === null) return null
  const tired = capableCrew(s).filter((x) => x.energy < 50).length >= 2
  const blind = !functionHolder(s, 'navegacao')
  const spread = 1 + (tired ? 1 : 0) + (blind ? 1 : 0)
  return { from: Math.max(1, hoursLeft - 1), to: hoursLeft + spread }
}

export function advanceHour(s: GameState) {
  const c = s.crossing
  if (!c || !c.route) return
  limparConserto(s)
  const hourNo = c.hourIdx - (c.lostHours ?? 0) + 1
  const lines: string[] = []
  const k = resolved(s)
  const crew = CHAR_ORDER.map((id) => s.crew[id])
  const active = crew.filter((x) => !x.incapacitated)
  const resting = k.restId ? active.find((x) => x.id === k.restId && x.post !== 'provisoes') : undefined
  const covered = (fn: Post) => {
    const h = active.find((x) => x.post === fn)
    return h && h.id !== resting?.id ? h : undefined
  }
  const rhythm = RHYTHMS[k.rhythm]
  let rower = covered('remo')
  const nav = covered('navegacao')
  let hullCrew = covered('casco')
  const provisions = covered('provisoes')
  // Modo tripulação com pessoas reais em Remo e casco: o conserto sai do remo e a cadência desvia o barco.
  if (c.consertando && (s.crew[c.consertando]?.incapacitated || c.restId === c.consertando)) c.consertando = null
  const dupla = s.mode === 'grupo' && pessoasDeRemoECasco(s).some((id) => ehHumano(s, id))
  const cad = dupla ? lerCadencia(s, k.technique) : { fator: 1, desvio: 0, sozinho: null as CharId | null, linhas: [] as string[] }
  const reparador = dupla && c.consertando ? active.find((x) => x.id === c.consertando && (x.post === 'remo' || x.post === 'casco')) : undefined
  if (dupla) {
    if (reparador) {
      hullCrew = reparador.id === resting?.id ? undefined : reparador
      rower = cad.sozinho && cad.sozinho !== resting?.id ? active.find((x) => x.id === cad.sozinho) : undefined
    } else if (covered('casco') && ehHumano(s, covered('casco')!.id)) {
      hullCrew = undefined
      // sem ninguém no posto de remo, quem tem o casco rema
      if (!rower) rower = covered('casco')
    }
  }
  const watch = nav && k.navFocus === 'luneta' ? nav : undefined
  const rough =
    (c.route === 'externa' && hourNo >= 3 && hourNo <= 4) || (c.route === 'aberta' && hourNo >= 4 && hourNo <= 5)
  if (rough) lines.push(`Mar grosso na rota ${c.route === 'aberta' ? 'aberta' : 'externa'}: o remo pesa mais.`)

  const { cur } = effectiveCurrent(s, hourNo)
  if (cur !== 'nenhuma') {
    lines.push(
      `Correnteza ${CURRENT_LABEL[cur]}${k.stance === 'contornar' ? '; o remo contornou' : nav ? '' : '; ninguém na Navegação para ler'}.`,
    )
  }
  if (resting) {
    lines.push(resting.post === 'comando' ? `${nameOf(resting.id)} descansou nesta hora.` : `${nameOf(resting.id)} descansou nesta hora e deixou a função ${rotuloDaFuncao(resting.post, s.mode)} descoberta.`)
  }

  if (rower && k.auto.rhythm && k.rhythm === 'tranquilo') {
    lines.push(`${nameOf(rower.id)} diminuiu o ritmo por conta própria.`)
  }
  if (hullCrew && k.auto.cascoAction && k.cascoAction === 'vedar') {
    lines.push(`${nameOf(hullCrew.id)} viu a fissura e foi vedar por conta própria.`)
  }
  if (watch && k.auto.navFocus) {
    lines.push(`${nameOf(watch.id)} pegou a luneta por conta própria.`)
  }

  let advance = 0
  if (rower) {
    advance = advanceFor(s, k.rhythm, hourNo, rower).advance
    lines.push(
      `${nameOf(rower.id)} remou no ritmo ${rhythm.label.toLowerCase()}, técnica ${TECHNIQUES[k.technique].label.toLowerCase()}: avanço de ${advance.toFixed(1).replace('.', ',')}.`,
    )
    if (dupla) {
      if (cad.sozinho && reparador) {
        advance = advance * 0.7
        lines.push(`${nameOf(reparador.id)} saiu do remo para consertar o casco; ${nameOf(cad.sozinho)} remou pelos dois lados e o barco rendeu menos.`)
      }
      const antes = advance
      advance = Math.round(advance * cad.fator * 10) / 10
      if (Math.abs(advance - Math.round(antes * 10) / 10) >= 0.05) {
        lines.push(`O passo dos dois lados deixou o avanço de ${advance.toFixed(1).replace('.', ',')} para a hora.`)
      }
    }
  } else {
    lines.push(reparador ? 'Quem ficava no remo saiu para consertar: o barco ficou à deriva.' : 'Ninguém no remo: o barco ficou à deriva.')
  }
  if (dupla) {
    for (const l of cad.linhas) lines.push(l)
    c.desvio = cad.desvio
  } else c.desvio = 0

  const received = new Set<CharId>()
  if (provisions && c.segurar) {
    lines.push(`${nameOf(provisions.id)} segurou o estoque, como o capitão mandou.`)
  } else if (provisions) {
    let gaveWater = 0
    let gaveFood = 0
    let short = 0
    // a ordem de entrega gira a cada hora: quando falta estoque, o jogo não escolhe sempre as mesmas pessoas
    const giro = active.length ? c.hourIdx % active.length : 0
    for (const x of [...active.slice(giro), ...active.slice(0, giro)]) {
      const q = k.quota[x.id]
      if (q?.water) {
        if (s.supplies.water >= 1) {
          s.supplies.water -= 1
          adjust(s, x.id, { hydration: 20 })
          gaveWater += 1
          received.add(x.id)
        } else short += 1
      }
      if (q?.food && !x.incapacitated) {
        if (s.supplies.food >= 1) {
          s.supplies.food -= 1
          adjust(s, x.id, { food: 20 })
          gaveFood += 1
          received.add(x.id)
        } else short += 1
      }
    }
    if (gaveWater || gaveFood || short) {
      const delivered = formatSupplies({ water: gaveWater, food: gaveFood })
      const shortage = short ? ` Faltou estoque para ${short} ${short === 1 ? 'porção' : 'porções'}.` : ''
      lines.push(`Distribuição por ${nameOf(provisions.id)}: ${delivered}.${shortage}`)
    }
    const talk = k.talkId ? active.find((x) => x.id === k.talkId) : undefined
    if (talk && talk.id !== provisions.id) {
      shiftTension(s, talk, -8)
      talk.trust = clamp(talk.trust + 2)
      if (s.mode === 'grupo') addDiary(s, 'evento', `${nameOf(provisions.id)} conversou com ${nameOf(talk.id)}.`, undefined, undefined, { quem: provisions.id, leitores: [provisions.id, talk.id] })
      else lines.push(`${nameOf(provisions.id)} conversou com ${nameOf(talk.id)}.`)
    }
  } else if (active.some((x) => x.post === 'provisoes')) {
    lines.push('A função Provisões e cuidado ficou descoberta: a cota desta hora não foi entregue.')
  } else {
    lines.push('Ninguém em Provisões e cuidado: a cota não foi entregue.')
  }

  for (const x of active) {
    x.hydration = clamp(x.hydration - 2 * profileOf(s).thirst)
    x.food = clamp(x.food - (s.structures.fire ? 0.5 : 1) * profileOf(s).hunger)
    const isResting = x.id === resting?.id
    const extra = isResting || x.post === 'comando' ? 0 : tensionBand(x.tension).extra
    x.energy = clamp(x.energy - extra)
    let td = isResting ? -3 : -1
    if (c.water >= 40) td += 3
    if (x.energy < 40) td += 2
    if (x.hydration < 30) td += 2
    if (c.fissure && c.fissureSeen) td += 3
    if (s.structures.fire) td -= 1
    shiftTension(s, x, td)
    x.trust = clamp(x.trust + (x.tension < 40 ? 1 : x.tension >= 60 ? -2 : 0))
    x.swapped = false
    if (isResting) {
      x.energy = clamp(x.energy + 8)
      continue
    }
    const before = received.has(x.id) && k.timing === 'antes' ? 0.85 : 1
    let funcao: Post = x.post
    if (dupla && (x.post === 'remo' || x.post === 'casco')) {
      if (reparador) funcao = reparador.id === x.id ? 'casco' : 'remo'
      else if (x.post === 'casco' && ehHumano(s, x.id)) funcao = 'remo'
    }
    switch (funcao) {
      case 'remo':
        x.energy = clamp(x.energy - rowCost(s, k.rhythm, rough) * before * (cad.sozinho === x.id ? 1.6 : 1))
        x.hydration = clamp(x.hydration - (rhythm.hydration - 2))
        break
      case 'navegacao':
        x.energy = clamp(x.energy - 2 * before)
        break
      case 'casco':
        x.energy = clamp(x.energy - (k.cascoAction === 'vedar' ? 3 : k.cascoAction === 'reforcar' ? 5 : 4) * before)
        break
      case 'provisoes':
        x.energy = clamp(x.energy - 2 * before)
        break
      case 'comando':
        break
    }
    if (received.has(x.id) && k.timing === 'depois') x.energy = clamp(x.energy + 3)
  }

  if (hullCrew && k.cascoAction === 'vedar') {
    if (c.fissure) {
      if (s.supplies.wood >= 1) {
        s.supplies.wood -= 1
        c.fissure = false
        lines.push(`${nameOf(hullCrew.id)} encaixou a vedação: a fissura parou de entrar água.`)
      } else {
        lines.push(`${nameOf(hullCrew.id)} não conseguiu vedar: faltou madeira.`)
      }
    } else {
      lines.push(`${nameOf(hullCrew.id)} ficou na vedação sem fissura para fechar.`)
    }
  }
  if (hullCrew && k.cascoAction === 'reforcar') {
    if (s.supplies.wood >= 2) {
      s.supplies.wood -= 2
      s.hull = clamp(s.hull + 6)
      lines.push(`${nameOf(hullCrew.id)} reforçou o casco: +6, gastando duas madeiras.`)
    } else {
      lines.push(`${nameOf(hullCrew.id)} não conseguiu reforçar: faltou madeira.`)
    }
  }

  const fissureRate = c.route === 'recifes' ? 12 : 6
  const hullLeak = Math.max(0, Math.round((70 - s.hull) / 10))
  const inflow = hullLeak + (c.fissure ? fissureRate : 0)
  c.water += inflow
  if (inflow) lines.push(`Água no barco: entrada de ${inflow}.`)
  if (hullCrew && k.cascoAction === 'esgotar') {
    // quem esgotou de fato, golpe a golpe, tira de 40% a 100% do máximo; sem janela (solo ou simulação), tira o máximo
    const golpes = dupla && c.janela && reparador ? (c.janela.bomba ?? 0) / c.janela.meta : 1
    const out = Math.min(Math.round(15 * (dupla && c.janela && reparador ? 0.4 + 0.6 * Math.min(1, golpes) : 1)), c.water)
    c.water -= out
    lines.push(`Água no barco: ${nameOf(hullCrew.id)} retirou ${out}.`)
  } else if (!hullCrew) {
    if (!dupla || c.water > 0 || c.fissure) lines.push(dupla ? (c.fissure ? 'Ninguém saiu do remo para consertar: a água não foi esgotada nem a fissura vedada.' : 'Ninguém saiu do remo para consertar: a água não foi esgotada.') : 'Ninguém no Casco: a água não foi esgotada nem a fissura vedada.')
  }
  c.water = clamp(c.water, 0, 100)

  let newFissure = false
  const waves = watch ? 0.5 : 1
  if (c.route === 'recifes' && hourNo === 2) {
    if (watch) {
      lines.push(`${nameOf(watch.id)} viu os recifes pela luneta e o barco os contornou a tempo.`)
    } else {
      s.hull = clamp(s.hull - 15)
      c.fissure = true
      c.reefHit = true
      newFissure = true
      lines.push('O casco raspou nos recifes: casco -15 e uma fissura se abriu junto à carga.')
    }
  }
  if (c.route === 'externa' && hourNo === 3) {
    if (s.hull < 60) {
      c.fissure = true
      newFissure = true
      lines.push(s.mode !== 'grupo' || watch ? 'As ondas pesadas abriram uma infiltração no casco.' : 'As ondas pesadas bateram forte no casco.')
    } else {
      const w = Math.round(6 * waves)
      c.water = clamp(c.water + w)
      lines.push(`As ondas pesadas bateram no casco. Água no barco: entrada de ${w}.`)
    }
  }
  if (c.route === 'aberta' && hourNo === 4) {
    if (s.hull < 70) {
      c.fissure = true
      newFissure = true
      lines.push(s.mode !== 'grupo' || watch ? 'A primeira onda grande abriu uma infiltração no casco.' : 'A primeira onda grande bateu forte no casco.')
    } else {
      const w = Math.round(10 * waves)
      c.water = clamp(c.water + w)
      lines.push(`A primeira onda grande bateu no casco. Água no barco: entrada de ${w}.`)
    }
  }
  if (newFissure) {
    addTension(s, watch ? 6 : 12)
    c.fissureOpenedAt = hourNo
    c.fissureSeen = Boolean(watch)
    if (!watch && s.mode !== 'grupo') lines.push('Ninguém olhava pela luneta: a fissura ainda não foi vista.')
  } else if (c.fissure && !c.fissureSeen && c.fissureOpenedAt !== null && hourNo > c.fissureOpenedAt) {
    c.fissureSeen = true
  }

  for (const x of crew) updateCondition(s, x)
  c.restId = null
  c.talkId = null
  c.janela = null
  c.guia = null
  c.segurar = false
  resolverPedidosSemGuarda(s)
  if (c.pedidos) c.pedidos = c.pedidos.filter((p) => p.estado === 'aberto')

  c.distance = Math.round((c.distance + advance) * 10) / 10
  c.hourIdx += 1
  c.report = { hour: hourNo, advance, lines }
  for (const l of lines) addDiary(s, 'evento', l, undefined, `Travessia, hora ${hourNo}`)

  if (c.water >= 100) {
    finishCrossing(
      s,
      'interrompida',
      'A água passou da borda e o barco foi perdido. A tripulação chega à costa a nado, sem nada.',
      'Barco perdido',
    )
    return
  }
  if (!capableCrew(s).some((x) => x.energy >= 10)) {
    finishCrossing(
      s,
      'interrompida',
      'Ninguém tem mais forças para remar. O barco fica à deriva.',
      'Sem forças para remar',
    )
    return
  }
  if (c.distance >= c.routeLength) {
    const hurt = crew.filter((x) => x.incapacitated).length
    const weak = crew.filter((x) => x.hydration < 20).length
    if (hurt > 0 || s.hull < 40 || c.water >= 40 || weak > 0) {
      const destination = isFinalCrossing(s) ? 'ao continente' : `à ${islandOf(s).name}`
      const conditions = [
        isFinalCrossing(s) ? 'A costa do continente aparece e a tripulação desembarca, com o barco castigado.' : `A tripulação chega à ${islandOf(s).name}, com o barco castigado.`,
        `Casco: ${s.hull}. Água no barco: ${c.water}.`,
        hurt === 1 ? 'Uma pessoa está sem condição de atuar.' : hurt > 1 ? `${hurt} pessoas estão sem condição de atuar.` : '',
        weak === 1 ? 'Uma pessoa está com a hidratação baixa.' : weak > 1 ? `${weak} pessoas estão com a hidratação baixa.` : '',
      ]
      finishCrossing(s, 'perdas', conditions.filter(Boolean).join(' '), `Chegada ${destination}`)
    } else {
      if (!isFinalCrossing(s)) {
        finishCrossing(
          s,
          'chegada',
          `${islandOf(s).arrival} A tripulação desembarca em condição de seguir. Casco ${s.hull}, estoque de pé.`,
          `Chegada à ${islandOf(s).name}`,
        )
      } else {
        finishCrossing(
          s,
          'chegada',
          `A costa do continente se abre ao amanhecer. A tripulação desembarca inteira e em condição, com o casco em ${s.hull}.`,
          'Chegada ao continente',
        )
      }
    }
  }
}

export type DelegateGoal = 'food' | 'water' | 'wood' | 'hull' | 'rest'

export const DELEGATE_GOALS: { id: DelegateGoal; label: string; hint: string }[] = [
  { id: 'food', label: 'Conseguir comida', hint: 'Pesca se a maré ajuda, senão colhe perto' },
  { id: 'water', label: 'Conseguir água', hint: 'Segue a trilha até os recipientes' },
  { id: 'wood', label: 'Conseguir madeira', hint: 'Corta se o machado está livre, senão recolhe' },
  { id: 'hull', label: 'Cuidar do casco', hint: 'Repara ou reforça, se houver madeira' },
  { id: 'rest', label: 'Pedir que alguém descanse', hint: 'A tripulação decide quem vai ao abrigo' },
]

export interface DelegatePlan {
  who: CharId | null
  task: TaskId | null
  reason: string
}

/** Quem se oferece: a pessoa livre mais disposta. A exceção é o descanso, que vai para a mais cansada. */
export function planDelegation(s: GameState, goal: DelegateGoal): DelegatePlan {
  const idle = capableCrew(s).filter((c) => !c.task)
  if (!idle.length) return { who: null, task: null, reason: 'Ninguém está livre agora.' }
  const byEnergy = [...idle].sort((a, b) => b.energy - a.energy)
  const tired = [...idle].sort((a, b) => a.energy - b.energy)
  const pick = (candidates: Crew[], task: TaskId) => {
    const c = candidates.find((x) => canAssign(s, x.id, task).ok)
    return c ? { who: c.id, task, reason: '' } : null
  }
  let plan: DelegatePlan | null = null
  switch (goal) {
    case 'food':
      plan = (tideAt(s.hour, s.leg, s).favorable ? pick(byEnergy, 'fish') : null) ?? pick(byEnergy, 'food-near')
      break
    case 'water':
      plan = pick(byEnergy, 'water-near')
      break
    case 'wood':
      plan = pick(byEnergy, 'wood-near') ?? pick(byEnergy, 'wood-fallen')
      break
    case 'hull':
      plan = pick(byEnergy, 'reinforce') ?? pick(byEnergy, 'repair')
      break
    case 'rest':
      plan = pick(tired, 'rest')
      break
  }
  return plan ?? { who: null, task: null, reason: 'Nenhuma tarefa possível agora (madeira, ferramenta ou hora).' }
}

export function delegate(s: GameState, goal: DelegateGoal) {
  const plan = planDelegation(s, goal)
  if (!plan.who || !plan.task) return
  const label = DELEGATE_GOALS.find((g) => g.id === goal)!.label.toLowerCase()
  addDiary(s, 'tarefa', `Quem comanda delegou sem escolher quem: "${label}". ${nameOf(plan.who)} se ofereceu.`)
  assignTask(s, plan.who, plan.task)
}

export interface MutinyVotes {
  yes: CharId[]
  no: CharId[]
  reasons: Record<string, string>
}

/** Quem não comanda vota pela troca quando a confiança no capitão caiu ou a tensão passou do limite. */
export function mutinyVotes(s: GameState): MutinyVotes {
  const yes: CharId[] = []
  const no: CharId[] = []
  const reasons: Record<string, string> = {}
  for (const id of CHAR_ORDER) {
    if (id === s.captain) continue
    const c = s.crew[id]
    if (c.incapacitated) continue
    const why =
      c.heavyCount >= 3
        ? 'tarefa pesada repetida'
        : c.energy < 40
          ? 'exaustão no posto'
          : c.tension >= 70
            ? 'tensão alta e ordens seguidas'
            : c.trust < 45
              ? 'perda de confiança no capitão'
              : ''
    if (c.trust < 45 || (c.tension >= 70 && c.trust < 60)) {
      yes.push(id)
      reasons[id] = why || 'perda de confiança no capitão'
    } else no.push(id)
  }
  return { yes, no, reasons }
}

/**
 * Qualquer pessoa pode abrir a votação sobre o comando a qualquer momento, uma vez por trecho.
 * Na simulação, abre quem está com a confiança baixa ou a tensão alta.
 */
export function mutinyOpener(s: GameState): CharId | null {
  if (s.phase !== 'island' && s.phase !== 'crossing') return null
  if (s.captainVotePending) return null
  // Barcos com pessoas: só as pessoas abrem a votação, pelo celular. A simulação não abre por elas.
  if (s.humans?.length) return null
  const used = s.mutinyOpened ?? []
  const stage = stageOf(s)
  const candidates = CHAR_ORDER.map((id) => s.crew[id]).filter(
    (c) =>
      c.id !== s.captain &&
      !c.incapacitated &&
      !used.includes(`${stage}:${c.id}`) &&
      (c.trust < 50 || (c.tension >= 70 && c.trust < 60)),
  )
  candidates.sort((a, b) => a.trust - b.trust)
  return candidates[0]?.id ?? null
}

export const MUTINY_NEEDED = 3

/** Conta os votos de cinco. O capitão só vota pela troca se escolher passar o comando. */
export function mutinyTally(s: GameState, opener: CharId, captainVotesYes: boolean) {
  const v = mutinyVotes(s)
  const yes = new Set<CharId>(v.yes)
  yes.add(opener)
  if (captainVotesYes && s.captain) yes.add(s.captain)
  const total = CHAR_ORDER.filter((id) => !s.crew[id].incapacitated).length
  return { yes: [...yes], total, passed: yes.size >= MUTINY_NEEDED, reasons: v.reasons }
}

/** O relógio corre durante a votação: no mar, o barco segue à deriva por 1 hora; na ilha, passa 1 hora. */
export function driftHour(s: GameState) {
  if (s.phase === 'crossing') lostHour(s)
  else tickIsland(s, 1)
}

/** Registra o resultado, marca a abertura do trecho e, se passou, abre a escolha do novo capitão em dois turnos. */
export function resolveMutiny(s: GameState, opener: CharId, tally: ReturnType<typeof mutinyTally>) {
  s.mutinyOpened = [...(s.mutinyOpened ?? []), `${stageOf(s)}:${opener}`]
  const voters = CHAR_ORDER.filter((id) => !s.crew[id].incapacitated)
  const detail = voters.map((id) => `${nameOf(id)} ${tally.yes.includes(id) ? 'pela troca' : 'por manter'}`).join('; ')
  addDiary(
    s,
    'voto',
    `Votação sobre o comando aberta por ${nameOf(opener)}. Votos: ${detail}. Resultado: ${tally.yes.length} de ${tally.total} pela troca (precisa de ${MUTINY_NEEDED}). ${tally.passed ? 'A troca foi aprovada.' : 'O comando continua com o mesmo capitão.'}`,
  )
  for (const id of CHAR_ORDER) {
    const x = s.crew[id]
    x.trust = clamp(x.trust + (tally.passed ? 4 : -4))
  }
  addTension(s, tally.passed ? -6 : 6)
  if (tally.passed) {
    s.captainVotePending = true
    s.runoff = null
    s.seenOpportunities = s.seenOpportunities.filter((id) => !id.startsWith('c2') && !id.startsWith('c3'))
  }
}

/** Uma hora de reunião: o barco não avança, mas ninguém pára de beber e comer. */
export function lostHour(s: GameState) {
  const c = s.crossing
  if (!c) return
  for (const id of CHAR_ORDER) {
    const x = s.crew[id]
    if (x.incapacitated) continue
    x.hydration = clamp(x.hydration - 2 * profileOf(s).thirst)
    x.food = clamp(x.food - (s.structures.fire ? 0.5 : 1) * profileOf(s).hunger)
  }
  c.water = clamp(c.water + Math.max(0, Math.round((70 - s.hull) / 10)))
  c.hourIdx += 1
  c.lostHours = (c.lostHours ?? 0) + 1
  c.janela = null
  c.guia = null
  c.segurar = false
  c.restId = null
  c.talkId = null
  if (c.pedidos) c.pedidos = c.pedidos.filter((p) => p.estado === 'aberto')
  c.report = {
    hour: c.hourIdx,
    advance: 0,
    lines: ['A tripulação parou para decidir sobre o comando: uma hora sem avanço.'],
  }
}

export function transferCommand(s: GameState, forced: boolean, hourAlreadyLost = false) {
  const votes = mutinyVotes(s)
  const candidates = votes.yes.map((id) => s.crew[id]).sort((a, b) => b.trust - a.trust || b.energy - a.energy)
  const next = candidates[0]
  if (!next) return null
  const previous = s.captain
  s.captain = next.id
  if (!hourAlreadyLost) lostHour(s)
  for (const id of CHAR_ORDER) {
    const x = s.crew[id]
    x.trust = clamp(x.trust + (forced ? -8 : 10))
  }
  addTension(s, forced ? 8 : -8)
  const why = votes.yes.map((id) => `${nameOf(id)}: ${votes.reasons[id]}`).join('; ')
  addDiary(
    s,
    'voto',
    `Troca de comando: ${previous ? nameOf(previous) : 'O capitão'} deixa o comando e ${nameOf(next.id)} assume. Falas registradas: ${why}.`,
  )
  return next.id
}

/** Funções que cansam mais quando mandadas: quem está esgotado costuma objetar. */
const STRAIN_KINDS = new Set([
  'ritmo-intenso',
  'tecnica-curta',
  'contornar',
  'reforcar',
  'assumir-remo',
  'assumir-casco',
])

/** Objeção na simulação: registra quando a pessoa mandada está esgotada e a ordem aumenta o esforço, ou quando já confia pouco. */
function simulatedObjection(s: GameState, order: OrderRecord, kind: string) {
  if (!order.target) return
  const p = s.crew[order.target]
  if (p.incapacitated || p.id === s.captain || s.humans?.includes(p.id)) return
  const strained = STRAIN_KINDS.has(kind) && p.energy < 40
  if (!strained && p.trust >= 40) return
  registerObjection(
    s,
    order.id,
    p.id,
    strained ? `energia ${Math.round(p.energy)}` : `confiança ${Math.round(p.trust)}`,
  )
}

/** A pessoa mandada registra uma objeção com um toque. É só registro: não muda pontos, desgaste nem classificação. */
export function registerObjection(s: GameState, orderId: number, who: CharId, context: string) {
  const order = (s.orders ?? []).find((o) => o.id === orderId)
  if (!order || order.objection) return
  order.objection = { who, context }
  const leitores = s.mode === 'grupo' ? [...new Set([who, order.target, s.captain].filter((x): x is CharId => !!x))] : undefined
  addDiary(s, 'ordem', `${nameOf(who)} registrou objeção à ordem "${order.text}" (${context}).`, undefined, undefined, leitores ? { quem: who, leitores } : undefined)
}

/** Ordem do capitão: vale na hora, sem aceite. Fica no diário e na lista de ordens do final. */
export function recordOrder(s: GameState, target: CharId | null, text: string, kind: string, replaceSameHour = false) {
  const orders = (s.orders ??= [])
  const when = whenLabel(s)
  const last = orders[orders.length - 1]
  if (replaceSameHour && last && last.when === when && last.target === target && last.kind === kind) {
    const entry = s.diary.find((d) => d.id === last.diaryId)
    last.text = text
    if (entry) entry.text = `Ordem do capitão: ${text}.`
    return
  }
  const id = s.nextId
  const diaryId = s.nextId
  const leitores = s.mode === 'grupo' && s.captain ? [...new Set([s.captain, ...(target ? [target] : [])])] : undefined
  addDiary(s, 'ordem', `Ordem do capitão: ${text}.`, undefined, undefined, { quem: s.captain ?? undefined, leitores })
  const order: OrderRecord = { id, stage: stageOf(s), when, target, text, objection: null, kind, diaryId }
  orders.push(order)
  simulatedObjection(s, order, kind)
}

/** Começa a próxima ilha do meio: a noite passou, o grupo descansou e as construções ficaram para trás. */
export function startNextIsland(s: GameState) {
  s.stop = stopOf(s) + 1
  s.island = s.route?.[s.stop - 2] ?? s.island
  s.leg = 2
  // As cenas genéricas desta etapa podem voltar na ilha seguinte.
  if (s.stop >= 3) s.seenOpportunities = s.seenOpportunities.filter((id) => !REPEATABLE.includes(id))
  s.phase = 'island'
  s.summaryStage = null
  s.outcome = null
  s.crossing = null
  s.hour = 0
  s.departureHour = null
  s.structures = { shelter: false, fire: false }
  s.load = { water: 0, food: 0, wood: 0 }
  for (const id of CHAR_ORDER) {
    const c = s.crew[id]
    c.task = null
    c.post = CHARS[id].post
    c.swapped = false
    if (c.incapacitated) {
      c.incapacitated = false
      c.condition = Math.max(c.condition, 40)
    }
    c.energy = clamp(c.energy + 20)
    c.hydration = clamp(c.hydration - 10)
    c.food = clamp(c.food - 5)
    c.tension = clamp(c.tension - 10)
  }
  if (s.humans?.length) assignFunctions(s)
  if (s.stop && s.stop >= 3) {
    // Ilhas seguintes: a tripulação já conhece a rotina e aproveita a noite.
    s.supplies.water += 4
    s.supplies.food += 3
    for (const id of CHAR_ORDER) {
      const c = s.crew[id]
      c.energy = clamp(c.energy + 30)
      c.hydration = clamp(c.hydration + 30)
      c.condition = clamp(c.condition + 15)
      c.tension = clamp(c.tension - 10)
    }
    addDiary(s, 'sistema', 'A tripulação já conhece a rotina: junta água e frutos da praia, dorme bem e acorda recuperada (+4 águas, +3 rações).')
  }
  addDiary(s, 'sistema', `A tripulação dorme na praia e acorda com a maré baixa. Começa a ${islandOf(s).name}. ${islandOf(s).arrival}`)
}
