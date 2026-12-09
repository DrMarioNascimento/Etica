/**
 * Partida automática pelas duas ilhas. Uso: npx tsx scripts/playthrough.ts [estratégia]
 * Estratégias: first (padrão), last, mid. Serve para validar o motor depois de mexer em texto ou regras.
 */
import { reducer } from '../lib/engine/reducer'
import { newGame } from '../lib/engine/sim'
import { OPPORTUNITIES } from '../lib/engine/opportunities'
import { previewFor } from '../lib/engine/previews'
import { CHAR_ORDER } from '../lib/engine/data'
import type { CharId, GameState } from '../lib/engine/types'

export interface Captured {
  oppId: string
  scene: string
  info: string[]
  consult?: string
  options: { id: string; label: string; preview: string | null }[]
  chosen: string
  effect: string
}

export const SNAPS: { label: string; state: GameState }[] = []
const seenSnap = new Set<string>()
function snap(s: GameState, strat: string) {
  const op = s.opportunity
  const key = `${strat}|${s.phase}|${s.leg}|${op ? op.id + op.step : ''}|${s.phase === 'island' ? Math.floor(s.hour / 4) : ''}|${s.phase === 'crossing' ? (s.crossing?.hourIdx ?? 0) % 3 : ''}`
  if (seenSnap.has(key)) return
  seenSnap.add(key)
  SNAPS.push({ label: `${strat}-${SNAPS.length}-${s.phase}-${s.leg}${op ? '-' + op.id + '-' + op.step : ''}`, state: JSON.parse(JSON.stringify(s)) })
}
export function play(strategy: 'first' | 'last' | 'mid' = 'first', maxSteps = 2500) {
  let s: GameState = reducer(reducer(newGame(), { type: 'START' }), { type: 'PICK_CAPTAIN', id: 'naira' })
  const captured: Captured[] = []
  const phases: string[] = []
  let last = ''
  let steps = 0
  const choose = (n: number) => (strategy === 'first' ? 0 : strategy === 'last' ? n - 1 : Math.floor(n / 2))

  while (s.phase !== 'ending' && steps++ < maxSteps) {
    snap(s, strategy)
    const tag = `${s.phase}/${s.leg}`
    if (tag !== last) {
      phases.push(tag)
      last = tag
    }
    if (s.opportunity) {
      const op = s.opportunity
      const def = OPPORTUNITIES[op.id]
      if (op.step === 'choose') {
        const opts = def.options.filter((o) => !o.available || o.available(s))
        const pick = opts[choose(opts.length)]
        const cap: Captured = {
          oppId: def.id,
          scene: def.scene(s),
          info: def.info(s),
          consult: def.consult?.text(s),
          options: opts.map((o) => ({ id: o.id, label: o.label, preview: previewFor(def.id, o.id, s) })),
          chosen: pick.id,
          effect: '',
        }
        captured.push(cap)
        const exclude = pick.needs?.exclude?.(s) ?? []
        const targets: CharId[] | undefined = pick.needs
          ? CHAR_ORDER.filter((id) => !exclude.includes(id)).slice(0, pick.needs.count)
          : undefined
        s = reducer(s, { type: 'CHOOSE', optionId: pick.id, targets })
        const rec = s.decisions[s.decisions.length - 1]
        if (rec && rec.opportunityId === def.id) cap.effect = rec.effectText
      } else if (op.vote && !op.vote.winner) {
        s = reducer(s, { type: 'CAST_VOTE', choice: op.vote.choices[choose(op.vote.choices.length)].id })
      } else {
        s = reducer(s, { type: 'RESOLVE_VOTE' })
        const rec = s.decisions[s.decisions.length - 1]
        const cap = captured.find((c) => c.oppId === rec?.opportunityId && !c.effect)
        if (cap && rec) cap.effect = rec.effectText
      }
      continue
    }
    if (s.phase === 'island') {
      if (s.hour >= 5) {
        s = reducer(s, { type: 'PREPARE_DEPARTURE' })
        continue
      }
      for (const id of CHAR_ORDER) if (!s.crew[id].task) s = reducer(s, { type: 'ASSIGN', id, task: 'wood-near' })
      s = reducer(s, { type: 'ADVANCE' })
    } else if (s.phase === 'boarding') {
      for (const k of ['water', 'food', 'wood'] as const) {
        s = reducer(s, { type: 'SET_LOAD', kind: k, value: k === 'wood' ? 2 : 8 })
      }
      s = reducer(s, { type: 'DEPART' })
      if (s.phase === 'boarding') throw new Error('Embarque bloqueado')
    } else if (s.phase === 'summary') s = reducer(s, { type: 'CONTINUE' })
    else if (s.phase === 'crossing') s = reducer(s, { type: 'ADVANCE' })
    else break
  }
  return { state: s, captured, phases, steps }
}

for (const st of ['first', 'last', 'mid'] as const) play(st)
import { writeFileSync } from 'fs'
writeFileSync('/tmp/shots/snaps.json', JSON.stringify(SNAPS))
console.log(SNAPS.length, 'snapshots')
