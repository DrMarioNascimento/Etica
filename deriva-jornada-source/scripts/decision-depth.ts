/**
 * Profundidade das decisões: o jogador precisa olhar e pesar, ou dá para clicar no óbvio?
 * Para cada cena sorteia estados e pesos de prioridade, aplica cada opção e mede:
 *  - opção que vence quase sempre (decisão óbvia);
 *  - opção que nunca vence (opção morta);
 *  - opção dominada (pior ou igual em tudo que o motor mede e pior em algo, em quase todos os estados).
 * Uso: npx tsx scripts/decision-depth.ts [estados por cena]
 */
import { OPPORTUNITIES } from '../lib/engine/opportunities'
import { base } from './states'
import { CHAR_ORDER } from '../lib/engine/data'
import { advanceHour, capableCrew } from '../lib/engine/sim'
import type { CharId, GameState } from '../lib/engine/types'

const N = Number(process.argv[2] ?? 150)
function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const R = rng(7)
const between = (a: number, b: number) => a + (b - a) * R()

function metrics(s: GameState): number[] {
  const crew = capableCrew(s)
  const lost = CHAR_ORDER.filter((id) => s.crew[id].incapacitated).length
  return [
    s.supplies.water,
    s.supplies.food,
    s.supplies.wood,
    crew.reduce((a, c) => a + c.energy, 0) / 10,
    crew.reduce((a, c) => a + c.hydration, 0) / 10,
    s.hull / 5,
    -(s.hour ?? 0) * 1.5 + (s.crossing?.distance ?? 0) * 2,
    -CHAR_ORDER.reduce((a, id) => a + s.crew[id].tension, 0) / 20,
    -lost * 8,
  ]
}
function randomize(s: GameState) {
  s.supplies = { water: Math.round(between(0, 9)), food: Math.round(between(0, 8)), wood: Math.round(between(0, 8)) }
  s.hull = Math.round(between(30, 90))
  for (const id of CHAR_ORDER) {
    const c = s.crew[id]
    c.energy = between(15, 95)
    c.hydration = between(15, 90)
    c.food = between(15, 90)
    c.trust = between(25, 80)
    c.tension = between(0, 60)
  }
  if (s.crossing) {
    s.crossing.water = between(0, 50)
    s.crossing.distance = between(0, (s.crossing.routeLength || 10) * 0.7)
  } else s.hour = Math.round(between(1, 9))
}
const targetsFor = (def: any, o: any, s: GameState): CharId[] | undefined => {
  if (!o.needs) return undefined
  const ex: CharId[] = o.needs.exclude?.(s) ?? []
  const pool = CHAR_ORDER.filter((id) => !ex.includes(id) && !s.crew[id].incapacitated)
  return pool.sort(() => R() - 0.5).slice(0, o.needs.count)
}

const rows: string[] = []
let flagged = 0
for (const def of Object.values<any>(OPPORTUNITIES)) {
  if (def.vote || def.options.every((o: any) => o.voteOption)) continue
  const wins: Record<string, number> = {}
  const dominated: Record<string, number> = {}
  let trials = 0
  let doms = 0
  for (let i = 0; i < N; i++) {
    const s0 = base(def)
    randomize(s0)
    const opts = def.options.filter((o: any) => !o.voteOption && (!o.available || o.available(s0)))
    if (opts.length < 2) continue
    const out: { id: string; m: number[] }[] = []
    for (const o of opts) {
      const s = structuredClone(s0)
      try {
        o.effect(s, targetsFor(def, o, s))
        if (s.crossing && s.phase === 'crossing')
          for (let h = 0; h < 3 && s.phase === 'crossing'; h++) advanceHour(s)
      } catch {
        continue
      }
      out.push({ id: o.id, m: metrics(s) })
    }
    if (out.length < 2) continue
    trials++
    for (const a of out)
      if (out.some((b) => b.id !== a.id && b.m.every((v, k) => v >= a.m[k]) && b.m.some((v, k) => v > a.m[k])))
        dominated[a.id] = (dominated[a.id] ?? 0) + 1
    if (out.some((a) => out.every((b) => b.id === a.id || a.m.every((v, k) => v >= b.m[k]))) ) doms++
    for (let w = 0; w < 6; w++) {
      const wt = out[0].m.map(() => R() * R())
      const score = (m: number[]) => m.reduce((a, v, k) => a + v * wt[k], 0)
      const best = [...out].sort((x, y) => score(y.m) - score(x.m))[0]
      wins[best.id] = (wins[best.id] ?? 0) + 1
    }
  }
  if (!trials) continue
  const total = Object.values(wins).reduce((a, b) => a + b, 0)
  const ids = def.options.filter((o: any) => !o.voteOption).map((o: any) => o.id)
  const share = ids.map((id: string) => ({ id, w: (wins[id] ?? 0) / total, d: (dominated[id] ?? 0) / trials }))
  const top = share.reduce((a: any, b: any) => (b.w > a.w ? b : a))
  const dead = share.filter((x: any) => x.w < 0.05)
  const dom = share.filter((x: any) => x.d > 0.9)
  const flags: string[] = []
  if (top.w > 0.7) flags.push(`óbvia: "${top.id}" vence ${Math.round(top.w * 100)}%`)
  if (dead.length) flags.push(`quase nunca vence: ${dead.map((x: any) => x.id).join(', ')}`)
  if (dom.length) flags.push(`dominada: ${dom.map((x: any) => x.id).join(', ')}`)
  if (flags.length) flagged++
  rows.push(
    `${flags.length ? '⚠' : '·'} ${def.id.padEnd(16)} ${share.map((x: any) => `${x.id}:${Math.round(x.w * 100)}%`).join('  ')}${flags.length ? '\n    ' + flags.join(' | ') : ''}`,
  )
}
console.log(rows.join('\n'))
console.log(`\n${flagged} cena(s) com alerta de profundidade.`)
