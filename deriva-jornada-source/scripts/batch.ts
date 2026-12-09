import { OPPORTUNITIES } from '../lib/engine/opportunities'
import { reducer } from '../lib/engine/reducer'
import { newGame } from '../lib/engine/sim'
import { cargoWeight } from '../lib/engine/rules'
import { CHAR_ORDER } from '../lib/engine/data'

type S = any
const pick = (id: string) =>
  (
    ({
      'i1-combinado': 'manter',
      'i2-pausa': 'repouso',
      'i3-racoes': 'fragil',
      'i4-mare': 'zarpar',
      't1-rota': ROUTE,
      't2-fissura': 'reduzir',
      't3-agua': 'remador',
    }) as any
  )[id]
let ROUTE = 'externa'
const answer = (s: S) => {
  let g = 0
  while (s.opportunity && g++ < 6) s = chooseWith(s, pick(s.opportunity.id))
  return s
}
const d = (s: S, a: any) => answer(reducer(s, a))
const assign = (s: S, id: string, task: string) => d(s, { type: 'ASSIGN', id, task })

function cross(s: S, rotate: boolean) {
  s = d(s, { type: 'CONTINUE' })
  s = answer(s)
  const log: string[] = []
  let g = 0
  let maxWater = 0
  const start = s.crew.aru.energy
  while (s.phase === 'crossing' && g++ < 14) {
    if (rotate) {
      const rower = CHAR_ORDER.map((i) => s.crew[i])
        .filter((c: any) => !c.incapacitated && c.post !== 'comando' && c.post !== 'casco')
        .sort((a: any, b: any) => b.energy - a.energy)[0]
      if (rower) s = reducer(s, { type: 'SET_POST', id: rower.id, post: 'remo' })
    }
    s = d(s, { type: 'ADVANCE' })
    maxWater = Math.max(maxWater, s.crossing.water)
  }
  return { s, hours: s.crossing.hourIdx, maxWater, aruStart: start }
}

function strategy(name: string, route: string, plan: (s: S) => S, rotate: boolean) {
  ROUTE = route
  let s = newGame()
  s = reducer(s, { type: 'START' })
  s = reducer(s, { type: 'PICK_CAPTAIN', id: 'naira' })
  s = plan(s)
  s = d(s, { type: 'PREPARE_DEPARTURE' })
  const hourLeft = s.hour
  const supplies = { ...s.supplies }
  s = reducer(s, { type: 'DEPART' })
  const aruOut = s.crew.aru.energy
  const r = cross(s, rotate)
  s = r.s
  console.log(
    name.padEnd(22),
    route.padEnd(8),
    'saída',
    hourLeft + 'h',
    'carga',
    cargoWeight(s.supplies),
    'estoque_ilha',
    JSON.stringify(supplies),
    '| Haru',
    aruOut,
    '->',
    s.crew.aru.energy,
    '| horas mar',
    r.hours,
    '| água max',
    r.maxWater,
    '| casco',
    s.hull,
    '| resta água/ração',
    s.supplies.water,
    s.supplies.food,
    '|',
    s.outcome?.title,
  )
}

const adv = (s: S, n = 1) => {
  for (let i = 0; i < n; i++) s = d(s, { type: 'ADVANCE' })
  return s
}

for (const route of ['recifes', 'externa']) {
  strategy(
    'A Haru faz tudo',
    route,
    (s) => {
      s = assign(s, 'aru', 'wood-near')
      s = adv(s, 2)
      s = assign(s, 'aru', 'repair')
      s = adv(s, 2)
      return s
    },
    false,
  )
  strategy(
    'B rodízio',
    route,
    (s) => {
      s = assign(s, 'aru', 'wood-near')
      s = assign(s, 'mirah', 'water-near')
      s = assign(s, 'torin', 'food-near')
      s = adv(s, 2)
      s = assign(s, 'kael', 'repair')
      s = assign(s, 'aru', 'rest')
      s = adv(s, 2)
      return s
    },
    true,
  )
  strategy('C cedo e leve', route, (s) => s, false)
  strategy(
    'D tardio abastecido',
    route,
    (s) => {
      s = assign(s, 'aru', 'wood-near')
      s = assign(s, 'mirah', 'water-near')
      s = assign(s, 'torin', 'food-far')
      s = assign(s, 'kael', 'wood-fallen')
      s = adv(s, 2)
      s = assign(s, 'kael', 'repair')
      s = assign(s, 'mirah', 'water-near')
      s = assign(s, 'aru', 'wood-near')
      s = adv(s, 2)
      s = assign(s, 'kael', 'reinforce')
      s = adv(s, 3)
      return s
    },
    true,
  )
}

function chooseWith(s: any, optionId: string) {
  const options = OPPORTUNITIES[s.opportunity.id].options.filter((o) => !o.available || o.available(s))
  const opt = options.find((o) => o.id === optionId) ??
    (s.opportunity.id === 't2-fissura' ? options.find((o) => o.id === `${optionId}-esgotar`) ?? options[0] : undefined)
  if (!opt) return s
  const ids = ['aru', 'naira', 'kael', 'mirah', 'torin'].filter(
    (id) => !(opt?.needs?.exclude?.(s) ?? []).includes(id as never),
  )
  const targets = opt.needs ? ids.slice(0, opt.needs.count) : undefined
  return reducer(s, { type: 'CHOOSE', optionId: opt.id, targets: targets as never })
}
