import { pl } from './plural'
import { CHARS, CHAR_ORDER, STORM_CLUE } from './data'
import { POSTS, RHYTHMS, TECHNIQUES } from './rules'
import { pessoasDeRemoECasco } from './funcoes'
import {
  DEPARTURE_OPPORTUNITY,
  DEPARTURE_OPPORTUNITY_2,
  OPPORTUNITIES,
  voteRule,
  nextOpportunity,
  type OppDef,
} from './opportunities'
import { OPP_PRESSURE, BAND_TENSION, EXTRA_BAND_TENSION } from './pressure'
import { EXTRA_PRESSURE } from './opportunities-extra'
import { MAX_HOUR, clamp, startOf, isFinalCrossing, stopOf } from './rules'
import {
  abrirJanela,
  atender,
  avisar,
  guiar,
  consertar,
  darNoMar,
  janelaCompleta,
  limparConserto,
  resolverPedidosSemGuarda,
  pedir,
  precisaJanela,
  registrarRemadas,
  registrarTarefa,
  segurar,
  tarefasPendentes,
  type DestinoAviso,
  type RemadasEntrada,
} from './funcoes'
import {
  addDiary,
  addTension,
  advanceHour,
  advanceIsland,
  assignFunctions,
  assignTask,
  cancelTask,
  delegate,
  driftHour,
  depart,
  type DelegateGoal,
  enterBoarding,
  giveSupply,
  newGame,
  prepareDeparture,
  autoQuota,
  resolved,
  functionHolder,
  recordOrder as recordOrderOf,
  stageOf,
  registerObjection,
  setPost,
  startNextIsland,
  whenLabel,
} from './sim'
import type {
  VoteRecord,
  CharId,
  CrossingState,
  GameMode,
  GameState,
  Mark,
  Post,
  PedidoTipo,
  Rhythm,
  StageId,
  Technique,
  Supplies,
  TaskId,
} from './types'

type OrderPatch = Partial<
  Pick<
    CrossingState,
    'technique' | 'stance' | 'navFocus' | 'cascoAction' | 'timing' | 'restId' | 'talkId' | 'rhythmOrdered' | 'quota'
  >
>

/** Aplica as ordens na hora, sem aceite, e registra cada uma. Valor nulo devolve a decisão à pessoa da função. */
/** Decisão da própria pessoa da função (modo tripulação): fica no diário, mas não é ordem do capitão. */
let autorAtual: CharId | null = null
function recordOwn(s: GameState, target: CharId | null, text: string, leitoresFixos?: (CharId | null)[]) {
  const quem = autorAtual ?? target
  if (s.mode === 'grupo' && leitoresFixos) {
    const leitores = [...new Set([...(quem ? [quem] : []), ...leitoresFixos.filter((x): x is CharId => !!x)])]
    addDiary(s, 'decisao', `${quem ? CHARS[quem].name : 'A função'} decide: ${text}.`, undefined, undefined, { quem: quem ?? undefined, leitores })
    return
  }
  if (s.mode === 'grupo') {
    // a escolha própria é lida por quem decidiu, pela dupla da função e pelo capitão
    const dupla = target && (s.crew[target].post === 'remo' || s.crew[target].post === 'casco') ? pessoasDeRemoECasco(s) : []
    const leitores = [...new Set([...(quem ? [quem] : []), ...(target ? [target] : []), ...dupla, ...(s.captain ? [s.captain] : [])])]
    addDiary(s, 'decisao', `${quem ? CHARS[quem].name : 'A função'} decide: ${text}.`, undefined, undefined, { quem: quem ?? undefined, leitores })
    return
  }
  addDiary(s, 'decisao', `${quem ? CHARS[quem].name : 'A função'} decide: ${text}.`)
}

function applyOrders(s: GameState, patch: OrderPatch, own = false) {
  const c = s.crossing
  if (!c) return
  const recordOrder: typeof recordOrderOf = own ? (st, target, text) => recordOwn(st, target, text) : recordOrderOf
  const holder = (fn: Post) => functionHolder(s, fn)?.id ?? null
  const name = (id: CharId | null | undefined) => (id ? CHARS[id].name : 'ninguém')
  for (const key of Object.keys(patch) as (keyof OrderPatch)[]) {
    const value = patch[key] as string | null | undefined
    if (value === undefined) continue
    ;(c as unknown as Record<string, unknown>)[key] = value
    if (value === null) continue
    switch (key) {
      case 'technique':
        recordOrder(
          s,
          holder('remo'),
          `técnica ${TECHNIQUES[value as 'longa' | 'curta'].label.toLowerCase()} no Remo`,
          value === 'curta' ? 'tecnica-curta' : 'tecnica',
        )
        break
      case 'stance':
        recordOrder(
          s,
          holder('remo'),
          value === 'contornar' ? 'contornar a correnteza no Remo' : 'remar com a correnteza no Remo',
          value === 'contornar' ? 'contornar' : 'seguir',
        )
        break
      case 'navFocus':
        recordOrder(s, holder('navegacao'), `Navegação olha a ${value}`, 'foco')
        break
      case 'cascoAction':
        recordOrder(
          s,
          holder('casco'),
          `Casco ${value === 'reforcar' ? 'reforça' : value === 'vedar' ? 'veda' : 'esgota'}`,
          value === 'reforcar' ? 'reforcar' : 'casco',
        )
        break
      case 'timing':
        recordOrder(s, holder('provisoes'), `entrega ${value === 'durante' ? 'durante o esforço' : `${value} do esforço`}`, 'entrega')
        break
      case 'restId':
        if (own) recordOwn(s, holder('provisoes'), `${name(value as CharId)} repousa nesta hora`, [value as CharId, s.captain])
        else recordOrder(s, value as CharId, `${name(value as CharId)} repousa nesta hora`, 'repouso')
        break
      case 'talkId':
        if (own) recordOwn(s, holder('provisoes'), `Provisões conversa com ${name(value as CharId)}`, [value as CharId])
        else recordOrder(s, holder('provisoes'), `Provisões conversa com ${name(value as CharId)}`, 'conversa')
        break
    }
  }
}

export type Action =
  | import('../sala/rodada').AcaoRodada
  | { type: 'NEW_GAME'; mode?: GameMode; points?: 3 | 4 | 5; seed?: number }
  | { type: 'START' }
  | { type: 'PICK_CAPTAIN'; id: CharId }
  | { type: 'ASSIGN'; id: CharId; task: TaskId }
  | { type: 'CANCEL'; id: CharId }
  | { type: 'DELEGATE'; goal: DelegateGoal }
  | { type: 'ADVANCE'; forcar?: boolean }
  /** Modo tripulação: remadas de quem está no remo (a janela fecha quando todas as pessoas reais terminam). */
  | ({ type: 'REMADAS'; who: CharId } & RemadasEntrada)
  | { type: 'CONSERTAR'; who: CharId; ativo: boolean }
  | { type: 'REMO_DIR'; tipo: Technique }
  | { type: 'PEDIR'; who: CharId; tipo: PedidoTipo }
  | { type: 'ATENDER'; who: CharId; id: number; dar: boolean }
  | { type: 'DAR_MAR'; who: CharId; para: CharId; kind: 'water' | 'food' }
  | { type: 'SEGURAR'; ativo: boolean }
  | { type: 'GUIAR'; who: CharId; lado: 'esq' | 'dir' | 'igual' }
  | { type: 'AVISAR'; who: CharId; frase: string | null; para: DestinoAviso }
  | { type: 'TAREFA'; who: CharId; nota: number; hora?: number }
  | { type: 'SUPPLY'; id: CharId; kind: 'water' | 'food' }
  | { type: 'PREPARE_DEPARTURE' }
  | { type: 'BACK_TO_ISLAND' }
  | { type: 'SET_LOAD'; kind: keyof Supplies; value: number }
  | { type: 'SET_LOAD_ALL'; load: Supplies }
  | { type: 'OBJECT'; orderId: number; who: CharId; context?: string }
  | { type: 'DEPART' }
  | { type: 'CONTINUE' }
  | { type: 'SET_RHYTHM'; rhythm: Rhythm; own?: boolean }
  | { type: 'SET_POST'; id: CharId; post: Post }
  | {
      type: 'SET_FN'
      patch: OrderPatch
      /** Modo tripulação: a escolha é da pessoa da função, não uma ordem do capitão. */
      own?: boolean
    }
  | { type: 'SET_QUOTA'; id: CharId; kind: 'water' | 'food'; on: boolean; own?: boolean }
  | { type: 'CONSULT' }
  | { type: 'CHOOSE'; optionId: string; targets?: CharId[] }
  | { type: 'CAST_VOTE'; choice: string; who?: CharId }
  /** Modo tripulação (só o cérebro da sala manda): quem são as pessoas reais agora. */
  | { type: 'SET_HUMANS'; humans: CharId[] }
  /** Modo tripulação (só o cérebro da sala manda): resultado de uma nova escolha de capitão. */
  | { type: 'SET_CAPTAIN'; id: CharId; motivo?: string }
  /** Modo tripulação (só o cérebro da sala manda): repete a votação aberta. */
  | { type: 'REVOTE' }
  /** Modo tripulação: a pessoa da função faz o próprio pedido de carga no embarque. */
  | { type: 'SET_REQUEST'; fn: 'remo' | 'navegacao' | 'casco' | 'provisoes'; load: Supplies }
  /** Modo tripulação: qualquer pessoa que não comanda abre uma votação sobre o comando, uma vez por trecho. */
  | { type: 'OPEN_MUTINY'; who?: CharId }
  | { type: 'RESOLVE_VOTE' }
  | { type: 'SET_MOOD'; stage: StageId; mood: string }
  | { type: 'SET_BOAT_SUMMARY'; version: number; text: string }
  | { type: 'RESTORE'; state: GameState }
  | { type: 'RESTART' }

function openOpportunity(s: GameState, id: string) {
  const p = OPP_PRESSURE[id]
  if (p) addTension(s, (id in EXTRA_PRESSURE ? EXTRA_BAND_TENSION : BAND_TENSION)[p.band])
  s.opportunity = { id, step: 'choose', consulted: false, vote: null, votingOptionId: null }
}

function openDeparture(s: GameState) {
  prepareDeparture(s)
  const id = s.leg === 2 ? DEPARTURE_OPPORTUNITY_2 : DEPARTURE_OPPORTUNITY
  if (s.seenOpportunities.includes(id)) enterBoarding(s)
  else openOpportunity(s, id)
}

function settle(s: GameState) {
  const next = nextOpportunity(s)
  if (next) {
    openOpportunity(s, next.id)
    return
  }
  if (s.phase === 'island' && !s.opportunity && s.hour >= MAX_HOUR) openDeparture(s)
}

interface Resolution {
  timedOut?: boolean
  label: string
  marks: Mark[]
  effect: (s: GameState) => string
  vote?: VoteRecord
}

function finalize(s: GameState, def: OppDef, res: Resolution) {
  const consulted = s.opportunity?.consulted ?? false
  const consultText = s.mode !== 'grupo' && consulted ? s.opportunity?.consultText : undefined
  const info = def.info(s)
  const when = whenLabel(s)
  const effectText = res.effect(s)
  const id = `d${s.decisions.length + 1}`
  s.decisions.push({
    id,
    opportunityId: def.id,
    stage: /^(c1|c2|c3|m1)/.test(def.id) ? stageOf(s) : def.stage,
    title: def.title,
    when,
    info,
    consulted,
    ...(consultText ? { consultText } : {}),
    optionId: res.label,
    optionLabel: res.label,
    effectText,
    marks: res.marks,
    observes: def.observes,
    timedOut: res.timedOut,
    vote: res.vote,
  })
  if (!def.id.startsWith('m1')) s.seenOpportunities.push(def.id)
  addDiary(s, 'decisao', `${def.title}: ${res.label}. ${effectText}`, id, when)
  s.opportunity = null
}

/** Depois de qualquer ação no mar, solta o conserto de quem não pode mais consertar e resolve pedidos sem Provisões real. */
export function reducer(state: GameState, action: Action): GameState {
  const r = reducerBase(state, action)
  if (r !== state && r.phase === 'crossing' && r.crossing) {
    limparConserto(r)
    resolverPedidosSemGuarda(r)
  }
  return r
}

function reducerBase(state: GameState, action: Action): GameState {
  if (action.type === 'NEW_GAME') return newGame(action.mode ?? 'solo', action.seed, action.points ?? 4)
  if (action.type === 'RESTART') return newGame(state.mode ?? 'solo', undefined, state.points ?? 3)
  if (action.type === 'RESTORE') {
    const saved = { ...newGame(), mode: 'solo' as const, island: 'farol' as const, ...action.state }
    if (!saved.route) saved.route = [saved.island ?? 'farol']
    if (!saved.points) saved.points = 3
    if (!saved.stop) saved.stop = saved.leg
    const oldStormClue = 'Nuvens carregadas a oeste: a rota aberta pega tempestade a partir da quarta hora.'
    saved.clues = [...new Set(saved.clues.map((clue) => (clue === oldStormClue ? STORM_CLUE : clue)))]
    return saved
  }
  const s = structuredClone(state)
  const lock = !!s.opportunity

  switch (action.type) {
    case 'START':
      s.phase = 'captain'
      break

    case 'PICK_CAPTAIN':
      s.captain = action.id
      s.phase = 'island'
      if (s.humans?.length) assignFunctions(s)
      addDiary(s, 'sistema', `${s.humans?.length ? 'A tripulação chega' : 'Cinco pessoas chegam'} à ${startOf(s).name}. ${startOf(s).arrival}`)
      break

    case 'ASSIGN':
      if (lock) break
      assignTask(s, action.id, action.task)
      break

    case 'DELEGATE':
      if (lock || s.phase !== 'island') break
      delegate(s, action.goal)
      break

    case 'CANCEL':
      if (lock) break
      cancelTask(s, action.id)
      break

    case 'SUPPLY':
      if (lock) break
      // No mar, em modo tripulação, quem dá é Provisões (ação DAR_MAR). O capitão não tem botões soltos.
      if (s.mode === 'grupo' && s.phase === 'crossing') break
      giveSupply(s, action.id, action.kind)
      break

    case 'ADVANCE':
      if (lock) break
      if (s.phase === 'island') {
        // Modo tripulação: a hora só passa quando quem trabalha de fato toca "Terminei", ou o capitão força.
        if (tarefasPendentes(s).length && !action.forcar) break
        if (tarefasPendentes(s).length && action.forcar) addTension(s, 2)
        advanceIsland(s)
      } else if (s.phase === 'crossing') {
        // Modo tripulação: "Remar" abre a janela de remadas; um segundo toque do capitão a encerra.
        if (precisaJanela(s) && !s.crossing?.janela) {
          abrirJanela(s)
          break
        }
        advanceHour(s)
      }
      settle(s)
      break

    case 'REMADAS':
      if (lock || s.phase !== 'crossing') break
      if (registrarRemadas(s, action.who, action) && janelaCompleta(s)) {
        advanceHour(s)
        settle(s)
      }
      break

    case 'CONSERTAR':
      if (s.phase !== 'crossing') break
      // sair do remo exige rota e mesa livre; voltar ao remo vale sempre
      if (action.ativo && (lock || !s.crossing?.route)) break
      consertar(s, action.who, action.ativo)
      break

    case 'REMO_DIR':
      if (lock || s.phase !== 'crossing') break
      if (s.crossing && (action.tipo === 'longa' || action.tipo === 'curta')) s.crossing.remoDir = action.tipo
      break

    case 'PEDIR':
      if (s.phase === 'crossing') pedir(s, action.who, action.tipo)
      break

    case 'ATENDER':
      if (s.phase === 'crossing') atender(s, action.who, action.id, action.dar)
      break

    case 'DAR_MAR':
      if (s.phase === 'crossing') darNoMar(s, action.who, action.para, action.kind)
      break

    case 'SEGURAR':
      if (s.phase === 'crossing' && !lock) segurar(s, action.ativo)
      break

    case 'GUIAR':
      if (s.phase === 'crossing') guiar(s, action.who, action.lado)
      break

    case 'AVISAR':
      if (s.phase === 'crossing') avisar(s, action.who, action.frase, action.para)
      break

    case 'TAREFA':
      // rodada atrasada (a hora já passou) não vale para a hora nova
      if (s.phase === 'island' && (action.hora === undefined || action.hora === s.hour)) registrarTarefa(s, action.who, action.nota)
      break

    case 'PREPARE_DEPARTURE':
      if (lock || s.phase !== 'island') break
      openDeparture(s)
      break

    case 'BACK_TO_ISLAND':
      if (s.phase === 'boarding') s.phase = 'island'
      break

    case 'SET_LOAD':
      if (s.phase !== 'boarding') break
      s.load[action.kind] = clamp(Math.round(action.value), 0, s.supplies[action.kind])
      break

    case 'SET_LOAD_ALL':
      if (s.phase !== 'boarding') break
      for (const k of ['water', 'food', 'wood'] as const) {
        s.load[k] = clamp(Math.round(action.load[k]), 0, s.supplies[k])
      }
      break

    case 'DEPART':
      if (s.phase === 'boarding') depart(s)
      break

    case 'CONTINUE':
      if (s.phase !== 'summary') break
      if (s.summaryStage === 'ilha1' || s.summaryStage === 'ilha2') {
        s.phase = 'crossing'
        s.summaryStage = null
        // Travessia intermediária: a ilha de referência passa a ser o destino.
        if (!isFinalCrossing(s)) s.island = s.route?.[stopOf(s) - 1] ?? s.island
        settle(s)
      } else if (
        (s.summaryStage === 'travessia1' || s.summaryStage === 'travessia2') &&
        s.outcome?.kind !== 'interrompida' &&
        !isFinalCrossing(s)
      ) {
        startNextIsland(s)
        settle(s)
      } else {
        s.phase = 'ending'
      }
      break

    case 'SET_FN':
      if (s.crossing && !lock) {
        autorAtual = (action as { autor?: CharId }).autor ?? null
        applyOrders(s, action.patch, action.own)
        autorAtual = null
        if (s.crossing.restId && s.crossing.consertando === s.crossing.restId) s.crossing.consertando = null
        if (s.crossing.restId && s.crew[s.crossing.restId]?.post === 'navegacao') s.crossing.guia = null
        if (s.crossing.janela && janelaCompleta(s)) {
          advanceHour(s)
          settle(s)
        }
      }
      break

    case 'SET_QUOTA':
      if (s.crossing && !lock) {
        const prov = functionHolder(s, 'provisoes')
        const quota = { ...(s.crossing.quota ?? resolved(s).quota) }
        quota[action.id] = { ...quota[action.id], [action.kind]: action.on }
        s.crossing.quota = quota
        const water = CHAR_ORDER.filter((id) => quota[id]?.water).length
        const food = CHAR_ORDER.filter((id) => quota[id]?.food).length
        if (action.own) recordOwn(s, prov?.id ?? null, `cota de ${pl(water, 'água', 'águas')} e ${pl(food, 'ração', 'rações')}`, [])
        else recordOrderOf(s, prov?.id ?? null, `cota de ${pl(water, 'água', 'águas')} e ${pl(food, 'ração', 'rações')}`, 'cota', true)
      }
      break

    case 'SET_RHYTHM':
      if (s.crossing && !lock) {
        const wasOrdered = s.crossing.rhythmOrdered && s.crossing.rhythm === action.rhythm
        s.crossing.rhythm = action.rhythm
        s.crossing.rhythmOrdered = true
        if (!wasOrdered) {
          const who = functionHolder(s, 'remo')?.id ?? null
          const text = `ritmo ${RHYTHMS[action.rhythm].label.toLowerCase()} no Remo`
          if (action.own) recordOwn(s, who, text)
          else recordOrderOf(s, who, text, action.rhythm === 'intenso' ? 'ritmo-intenso' : 'ritmo')
        }
      }
      break

    case 'SET_POST':
      if (!lock && s.phase === 'crossing') {
        const before = s.crew[action.id].post
        const other = CHAR_ORDER.map((x) => s.crew[x]).find((x) => x.id !== action.id && x.post === action.post)
        setPost(s, action.id, action.post)
        if (s.crossing?.janela && janelaCompleta(s)) {
          advanceHour(s)
          settle(s)
        }
        if (s.crew[action.id].post !== before) {
          const kind = action.post === 'remo' ? 'assumir-remo' : action.post === 'casco' ? 'assumir-casco' : 'trocar'
          recordOrderOf(
            s,
            action.id,
            `${CHARS[action.id].name} assume ${POSTS[action.post].label}${other ? ` e ${CHARS[other.id].name} assume ${POSTS[before].label}` : ''}`,
            kind,
          )
        }
      }
      break

    case 'OBJECT':
      if (s.phase === 'crossing' || s.phase === 'island') {
        const order = (s.orders ?? []).find((o) => o.id === action.orderId)
        if (order && order.target === action.who) {
          registerObjection(s, action.orderId, action.who, action.context ?? 'registrada com um toque')
        }
      }
      break

    case 'CONSULT':
      if (s.opportunity && !s.opportunity.consulted) {
        s.opportunity.consulted = true
        addTension(s, -3)
        for (const id of CHAR_ORDER) s.crew[id].trust = clamp(s.crew[id].trust + 2)
        const consultText = s.mode !== 'grupo' ? OPPORTUNITIES[s.opportunity.id]?.consult?.text(s).trim() : undefined
        if (consultText) s.opportunity.consultText = consultText
      }
      break

    case 'CHOOSE': {
      const op = s.opportunity
      if (!op) break
      const def = OPPORTUNITIES[op.id]
      const opt = def.options.find((o) => o.id === action.optionId)
      if (!opt || (opt.available && !opt.available(s))) break
      if (opt.voteOption && def.vote) {
        op.step = 'vote'
        op.votingOptionId = opt.id
        op.vote = {
          question: def.vote.question,
          choices: def.vote.choices(s),
          lines: [],
          tally: {},
          winner: null,
        }
        break
      }
      const targets = action.targets?.filter((id) => id in s.crew)
      if (opt.needs && targets?.length !== opt.needs.count) break
      const marks = opt.marksFor && targets ? opt.marksFor(s, targets) : opt.marks
      finalize(s, def, { label: opt.label, marks, effect: (st) => opt.effect(st, targets) })
      settle(s)
      break
    }

    case 'CAST_VOTE': {
      const op = s.opportunity
      if (!op || op.step !== 'vote' || !op.vote || op.vote.winner || !s.captain) break
      const def = OPPORTUNITIES[op.id]
      if (!def.vote) break
      if (!op.vote.choices.some((c) => c.id === action.choice)) break
      const humans = s.humans
      let lines
      if (humans?.length) {
        // Modo tripulação: cada pessoa vota no próprio aparelho; as outras reagem pela simulação quando todas votaram.
        const voter = action.who
        if (!voter || !humans.includes(voter)) break
        op.vote.ballots = { ...(op.vote.ballots ?? {}), [voter]: action.choice }
        const waiting = humans.filter((h) => !s.crew[h].incapacitated && !(h in op.vote!.ballots!))
        if (waiting.length) break
        lines = CHAR_ORDER.map((who) =>
          humans.includes(who) && op.vote!.ballots![who]
            ? { who, choice: op.vote!.ballots![who], reason: who === s.captain ? 'voto de quem comanda' : 'voto da própria pessoa' }
            : { who, ...def.vote!.cast(s, who) },
        )
      } else {
        lines = CHAR_ORDER.map((who) =>
          who === s.captain
            ? { who, choice: action.choice, reason: 'voto de quem comanda' }
            : { who, ...def.vote!.cast(s, who) },
        )
      }
      const tally: Record<string, number> = {}
      for (const l of lines) tally[l.choice] = (tally[l.choice] ?? 0) + 1
      const top = Math.max(...Object.values(tally))
      const leaders = Object.keys(tally).filter((k) => tally[k] === top)
      const byTrust = leaders.every((l) => l in s.crew)
        ? [...leaders].sort((a, b) => s.crew[b as CharId].trust - s.crew[a as CharId].trust)[0]
        : undefined
      const captainChoice = lines.find((l) => l.who === s.captain)?.choice ?? action.choice
      op.vote = {
        ...op.vote,
        lines,
        tally,
        winner:
          leaders.length === 1
            ? leaders[0]
            : (byTrust ?? (leaders.includes(captainChoice) ? captainChoice : leaders[0])),
      }
      break
    }

    case 'SET_HUMANS': {
      s.humans = action.humans
      limparConserto(s)
      resolverPedidosSemGuarda(s)
      // quem faltava terminar saiu: a janela de remadas pode estar completa agora
      if (s.phase === 'crossing' && s.crossing?.janela && janelaCompleta(s)) {
        advanceHour(s)
        settle(s)
      }
      const op = s.opportunity
      if (op?.step === 'vote' && op.vote && !op.vote.winner) {
        const ballots = Object.fromEntries(Object.entries(op.vote.ballots ?? {}).filter(([k]) => action.humans.includes(k as CharId)))
        op.vote.ballots = ballots
        const who = Object.keys(ballots)[0] as CharId | undefined
        const waiting = action.humans.filter((h) => !s.crew[h].incapacitated && !(h in ballots))
        // se quem faltava saiu e todas as que ficaram já votaram, a votação fecha agora
        if (who && !waiting.length) return reducer(s, { type: 'CAST_VOTE', choice: ballots[who], who })
      }
      break
    }

    case 'SET_CAPTAIN': {
      const before = s.captain
      s.captain = action.id
      if (s.phase === 'crossing' || s.humans?.length) assignFunctions(s)
      limparConserto(s)
      if (s.phase === 'crossing' && !s.opportunity && s.crossing?.janela && janelaCompleta(s)) {
        advanceHour(s)
        settle(s)
      }
      addDiary(
        s,
        'voto',
        `${action.motivo ?? 'Nova escolha de comando'}: ${CHARS[action.id].name} assume o comando${before && before !== action.id ? ` no lugar de ${CHARS[before].name}` : ''}.`,
      )
      break
    }

    case 'SET_REQUEST': {
      if (s.phase !== 'boarding') break
      const clean = (k: keyof Supplies) => clamp(Math.round(action.load[k] ?? 0), 0, 30)
      s.requestsSet = { ...(s.requestsSet ?? {}), [action.fn]: { water: clean('water'), food: clean('food'), wood: clean('wood') } }
      break
    }

    case 'OPEN_MUTINY': {
      const who = action.who
      if ((s.phase !== 'island' && s.phase !== 'crossing') || lock || s.captainVotePending) break
      if (!who || who === s.captain || s.crew[who].incapacitated || !s.humans?.includes(who)) break
      const key = `${stageOf(s)}:${stopOf(s)}:${who}`
      if ((s.mutinyOpened ?? []).includes(key)) break
      s.mutinyOpened = [...(s.mutinyOpened ?? []), key]
      s.seenOpportunities = s.seenOpportunities.filter((id) => !id.startsWith('c2') && !id.startsWith('c3'))
      const def = OPPORTUNITIES['c1-capitao']
      addDiary(s, 'voto', `${CHARS[who].name} abre uma votação sobre o comando. A votação leva 1 hora do relógio.`)
      driftHour(s)
      s.opportunity = {
        id: 'c1-capitao',
        step: 'vote',
        consulted: false,
        votingOptionId: 'votar-troca',
        openedBy: who,
        vote: { question: def.vote!.question, choices: def.vote!.choices(s), lines: [], tally: {}, winner: null },
      }
      break
    }

    case 'REVOTE': {
      const op = s.opportunity
      if (op?.step === 'vote' && op.vote && !op.vote.winner) {
        op.vote = { ...op.vote, ballots: {}, lines: [], tally: {}, winner: null }
        addDiary(s, 'voto', 'A votação foi repetida a pedido de quem conduz a atividade.')
      }
      break
    }

    case 'RESOLVE_VOTE': {
      const op = s.opportunity
      if (!op || !op.vote?.winner) break
      const def = OPPORTUNITIES[op.id]
      const voteOpt = def.options.find((o) => o.id === op.votingOptionId)
      const winnerOpt = def.options.find((o) => o.id === op.vote!.winner)
      const isC2 = def.id === 'c2-quem'
      const winnerLabel = op.vote.choices.find((c) => c.id === op.vote!.winner)?.label ?? ''
      if (!voteOpt || !winnerOpt) break
      const choiceLabel = (id: string) => op.vote!.choices.find((c) => c.id === id)?.label ?? id
      const summary = op.vote.lines.map((l) => `${CHARS[l.who].name}: ${choiceLabel(l.choice)}`).join('; ')
      const record: VoteRecord = {
        question: op.vote.question,
        rule: voteRule(def, s),
        ballots: op.vote.lines.map((l) => ({ who: l.who, choice: choiceLabel(l.choice), reason: l.reason })),
        result: isC2 ? `Contagem: ${op.vote.choices.map((c) => `${c.label} ${op.vote!.tally[c.id] ?? 0}`).join(', ')}` : `${winnerLabel} (${op.vote.choices.map((c) => `${c.label} ${op.vote!.tally[c.id] ?? 0}`).join(' x ')})`,
        captainBallot: choiceLabel(op.vote.lines.find((l) => l.who === s.captain)?.choice ?? ''),
        executed: isC2 ? 'votação final entre os dois nomes mais votados' : winnerLabel,
      }
      s.lastTally = { ...op.vote.tally }
      addDiary(s, 'voto', `Votação (${op.vote.question}): ${summary}.`)
      addTension(s, -4)
      for (const id of CHAR_ORDER) s.crew[id].trust = clamp(s.crew[id].trust + 3)
      finalize(s, def, {
        label: isC2 ? 'Os dois nomes mais votados passam à votação final' : `Resultado da votação: ${winnerLabel}`,
        marks: voteOpt.marks,
        effect: winnerOpt.effect,
        vote: record,
      })
      settle(s)
      break
    }

    case 'SET_MOOD':
      s.mood[action.stage] = action.mood
      s.moodStop = { ...s.moodStop, [action.stage]: stopOf(s) }
      break

    case 'SET_BOAT_SUMMARY':
      if (s.mode !== 'grupo' || s.phase !== 'ending' || action.version !== (s.boatSummary?.version ?? 0) ||
          typeof action.text !== 'string' || !action.text.trim() || action.text.length > 800) return state
      s.boatSummary = { version: action.version + 1, text: action.text.trim() }
      break
  }
  return s
}
