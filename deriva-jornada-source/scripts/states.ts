import { reducer } from '../lib/engine/reducer'
import { assignFunctions, newGame } from '../lib/engine/sim'
import { CHAR_ORDER } from '../lib/engine/data'
import type { GameState } from '../lib/engine/types'

/** Estado preparado para abrir qualquer cena em teste. */
export function base(def: { id: string; stage: string }): GameState {
  let s: GameState = reducer(reducer(newGame(), { type: 'START' }), { type: 'PICK_CAPTAIN', id: 'torin' })
  const leg2 = def.stage === 'ilha2' || def.stage === 'travessia2'
  s.leg = leg2 ? 2 : 1
  s.supplies = { water: 6, food: 5, wood: 6 }
  s.hull = 55
  for (const id of CHAR_ORDER) s.crew[id].trust = 30
  s.crew.kael.energy = 38
  if (def.stage.startsWith('travessia')) {
    s.phase = 'crossing'
    s.crossing = {
      route: leg2 ? 'canal' : 'recifes',
      routeLength: 10,
      distance: 3,
      hourIdx: 3,
      rhythm: 'constante',
      water: 20,
      fissure: true,
      fissureSeen: true,
      fissureOpenedAt: 2,
      tideFactor: 1,
      report: null,
      reefHit: false,
    }
    assignFunctions(s)
    s.crossing.cascoAction = 'vedar'
  } else {
    s.phase = 'island'
    s.hour = def.id.includes('noite') ? 12 : 4
  }
  if (def.id.startsWith('c2')) s.captainVotePending = true
  if (def.id.startsWith('c3')) {
    s.captainVotePending = true
    s.runoff = ['kael', 'torin']
  }
  return s
}
