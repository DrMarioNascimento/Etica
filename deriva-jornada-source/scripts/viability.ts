/**
 * Viabilidade da travessia. Dois jogadores automáticos (cuidadoso e descuidado) jogam centenas de partidas
 * completas e o script informa as taxas de chegada, perdas e interrupção por rota.
 * Uso: npx tsx scripts/viability.ts [partidas por perfil]
 */
import { reducer } from '../lib/engine/reducer'
import { newGame, functionHolder } from '../lib/engine/sim'
import { OPPORTUNITIES } from '../lib/engine/opportunities'
import { CHAR_ORDER } from '../lib/engine/data'
import type { CharId, GameState, OutcomeKind, TaskId } from '../lib/engine/types'
import { canAssign } from '../lib/engine/sim'

type Profile = 'cuidadoso' | 'descuidado'
type Row = Record<OutcomeKind, number>

function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function play(profile: Profile, seed: number, route1: 'recifes' | 'externa', route2: 'canal' | 'aberta') {
  const rand = rng(seed)
  const careful = profile === 'cuidadoso'
  const d = (s: GameState, a: Parameters<typeof reducer>[1]) => reducer(s, a)
  const g0 = newGame((process.env.DERIVA_MODE as 'solo' | 'grupo') || 'solo', Math.floor(rand() * 2 ** 31), (Number(process.env.DERIVA_POINTS) as 3 | 4 | 5) || 3)
  if (process.env.DERIVA_ISLAND) g0.island = process.env.DERIVA_ISLAND as GameState['island']
  let s: GameState = d(d(g0, { type: 'START' }), {
    type: 'PICK_CAPTAIN',
    id: CHAR_ORDER[Math.floor(rand() * 5)],
  })
  const results: { leg: number; route: string; kind: OutcomeKind }[] = []
  let steps = 0

  const islandWork = () => {
    if (careful) {
      for (const id of CHAR_ORDER) {
        const c = s.crew[id]
        if (c.incapacitated) continue
        if (c.hydration < 45 && s.supplies.water > 0) s = d(s, { type: 'SUPPLY', id, kind: 'water' })
        if (c.food < 40 && s.supplies.food > 0) s = d(s, { type: 'SUPPLY', id, kind: 'food' })
      }
    }
    const stock = s.supplies
    const want = (): TaskId[] => {
      const list: TaskId[] = []
      if (!careful) return ['wood-near']
      if (s.hull < 70 && stock.wood >= 4) list.push('repair')
      if (stock.wood < 9) list.push('wood-near', 'wood-fallen')
      if (stock.water < 14) list.push('water-near')
      if (stock.food < 10) list.push('food-near', 'fish')
      if (s.hull < 70 && stock.wood < 4) list.push('wood-near')
      list.push('food-near', 'water-near')
      return list
    }
    const order = [...CHAR_ORDER].sort((a, b) => s.crew[b].energy - s.crew[a].energy)
    for (const id of order) {
      const c = s.crew[id]
      if (c.task) continue
      if (careful && c.energy < 55 && !canAssign(s, id, 'rest').ok && !s.structures.shelter && canAssign(s, id, 'build-shelter').ok) {
        s = d(s, { type: 'ASSIGN', id, task: 'build-shelter' })
        continue
      }
      if (careful && c.energy < 50 && canAssign(s, id, 'rest').ok) {
        s = d(s, { type: 'ASSIGN', id, task: 'rest' })
        continue
      }
      if (!careful && id !== order[0]) continue
      for (const t of want()) {
        if (canAssign(s, id, t).ok) {
          s = d(s, { type: 'ASSIGN', id, task: t })
          break
        }
      }
    }
    s = d(s, { type: 'ADVANCE' })
  }

  const crossingOrders = () => {
    const c = s.crossing!
    if (!careful) {
      if (!c.rhythmOrdered) s = d(s, { type: 'SET_RHYTHM', rhythm: 'intenso' })
      if (c.technique !== 'curta') s = d(s, { type: 'SET_FN', patch: { technique: 'curta' } })
      return
    }
    const rower = functionHolder(s, 'remo')
    if (rower && rower.energy < 38) {
      const swap = CHAR_ORDER.map((i) => s.crew[i])
        .filter((x) => x.id !== s.captain && x.id !== rower.id && !x.incapacitated && x.energy > rower.energy + 15)
        .sort((a, b) => b.energy - a.energy)[0]
      if (swap) s = d(s, { type: 'SET_POST', id: rower.id, post: swap.post })
    }
    if (c.fissure && c.fissureSeen && s.supplies.wood >= 1)
      s = d(s, { type: 'SET_FN', patch: { cascoAction: 'vedar' } })
    else if (c.water > 15) s = d(s, { type: 'SET_FN', patch: { cascoAction: 'esgotar' } })
    if (rower && rower.energy < 40) s = d(s, { type: 'SET_RHYTHM', rhythm: 'tranquilo' })
    else if (rower) s = d(s, { type: 'SET_RHYTHM', rhythm: 'constante' })
    const tired = CHAR_ORDER.map((i) => s.crew[i]).find(
      (x) => x.post !== 'provisoes' && x.post !== 'comando' && x.post !== 'remo' && x.energy < 22 && !x.incapacitated,
    )
    s = d(s, { type: 'SET_FN', patch: { restId: tired?.id ?? null } })
  }

  while (s.phase !== 'ending' && steps++ < 3000) {
    if (s.opportunity) {
      const op = s.opportunity
      const def = OPPORTUNITIES[op.id]
      if (op.step === 'choose') {
        const opts = def.options.filter((o) => !o.available || o.available(s))
        let pick = opts[Math.floor(rand() * opts.length)]
        if (op.id === 't1-rota') pick = opts.find((o) => o.id === route1) ?? pick
        if (op.id === 't5-rota') pick = opts.find((o) => o.id === route2) ?? pick
        const exclude = pick.needs?.exclude?.(s) ?? []
        const targets: CharId[] | undefined = pick.needs
          ? CHAR_ORDER.filter((id) => !exclude.includes(id)).slice(0, pick.needs.count)
          : undefined
        s = d(s, { type: 'CHOOSE', optionId: pick.id, targets })
      } else if (op.vote && !op.vote.winner) {
        s = d(s, { type: 'CAST_VOTE', choice: op.vote.choices[Math.floor(rand() * op.vote.choices.length)].id })
      } else s = d(s, { type: 'RESOLVE_VOTE' })
      continue
    }
    if (s.phase === 'island') {
      const ready = careful ? s.hour >= 8 : s.hour >= 3
      if (ready) s = d(s, { type: 'PREPARE_DEPARTURE' })
      else islandWork()
    } else if (s.phase === 'boarding') {
      const have = s.supplies
      const plan = careful
        ? { water: Math.min(have.water, 13), food: Math.min(have.food, 9), wood: Math.min(have.wood, 2) }
        : { water: have.water, food: have.food, wood: 0 }
      const w = () => plan.water + plan.food + plan.wood * 2
      while (w() > 30) {
        if (plan.food >= plan.water && plan.food > 0) plan.food -= 1
        else if (plan.water > 0) plan.water -= 1
        else plan.wood -= 1
      }
      s = d(s, { type: 'SET_LOAD_ALL', load: plan })
      s = d(s, { type: 'DEPART' })
      if (s.phase === 'boarding') break
    } else if (s.phase === 'summary') {
      if (s.outcome && (s.summaryStage === 'travessia1' || s.summaryStage === 'travessia2')) {
        if (process.env.DEBUG)
          console.log(
            profile,
            s.leg,
            s.crossing?.route,
            s.outcome.title,
            '| hull',
            s.hull,
            'agua',
            s.crossing?.water,
            'dist',
            s.crossing?.distance,
            'sup',
            JSON.stringify(s.supplies),
            'en',
            CHAR_ORDER.map((i) => Math.round(s.crew[i].energy)).join('/'),
            'hid',
            CHAR_ORDER.map((i) => Math.round(s.crew[i].hydration)).join('/'),
          )
        results.push({
          leg: s.stop ?? s.leg,
          route: s.crossing?.route ?? '?',
          kind: s.outcome.kind,
        })
      }
      s = d(s, { type: 'CONTINUE' })
    } else if (s.phase === 'crossing') {
      if (s.crossing?.route) crossingOrders()
      s = d(s, { type: 'ADVANCE' })
      if (process.env.TRACE && s.crossing?.report)
        console.log(profile, s.leg, 'h' + s.crossing.report.hour, s.crossing.report.lines.join(' | '))
    } else break
  }
  return results
}

const N = Number(process.argv[2] ?? 250)
const table: Record<string, Row> = {}
const add = (profile: Profile, leg: number, route: string, kind: OutcomeKind) => {
  const key = `${profile} | travessia ${leg} | ${route}`
  table[key] ??= { chegada: 0, perdas: 0, interrompida: 0 }
  table[key][kind] += 1
}
for (const profile of ['cuidadoso', 'descuidado'] as Profile[]) {
  for (let i = 0; i < N; i++) {
    const r1 = i % 2 === 0 ? 'recifes' : 'externa'
    const r2 = Math.floor(i / 2) % 2 === 0 ? 'canal' : 'aberta'
    for (const r of play(profile, 1000 + i * 7, r1, r2)) add(profile, r.leg, r.route, r.kind)
  }
}
const pct = (n: number, t: number) => `${String(Math.round((n / t) * 100)).padStart(3)}%`
console.log(`Partidas por perfil: ${N}`)
for (const key of Object.keys(table).sort()) {
  const r = table[key]
  const t = r.chegada + r.perdas + r.interrompida
  console.log(
    `${key.padEnd(34)} n=${String(t).padStart(3)}  chegada ${pct(r.chegada, t)}  perdas ${pct(r.perdas, t)}  interrompida ${pct(r.interrompida, t)}`,
  )
}
