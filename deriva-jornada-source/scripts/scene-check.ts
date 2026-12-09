/**
 * Executa toda opção de toda cena (inclusive votações) em estados preparados e confere que o motor registra a decisão.
 * Uso: npx tsx scripts/scene-check.ts
 */
import assert from 'node:assert/strict'
import { reducer } from '../lib/engine/reducer'
import { advanceHour, depart, resolved } from '../lib/engine/sim'
import { base } from './states'
import { OPPORTUNITIES } from '../lib/engine/opportunities'
import { previewFor } from '../lib/engine/previews'
import { atualizarNomesRegistrados } from '../lib/engine/nomes'
import { CHARS, CHAR_ORDER } from '../lib/engine/data'
import type { CharId, GameState } from '../lib/engine/types'

const failures: string[] = []
const fail = (m: string) => failures.push(m)
let runs = 0

assert.deepEqual(CHAR_ORDER, ['aru','naira','kael','mirah','torin'])
assert.deepEqual(CHAR_ORDER.map(id => CHARS[id].name), ['Haru','Ayo','Sasha','Noor','Torin'])
const velho = base(OPPORTUNITIES['i1-combinado'])
velho.diary.push({ id: 777, when: '07:30', stage: 'ilha1', kind: 'ordem', text: 'Aru pediu que Naira chamasse Kael e Mirah.', quem: 'aru' })
velho.reflections['teste'] = 'Texto livre sobre Mirah.'
const comNomes = atualizarNomesRegistrados(velho)
assert.deepEqual(comNomes.diary.at(-1), { ...velho.diary.at(-1), text: 'Haru pediu que Ayo chamasse Sasha e Noor.' })
assert.equal(comNomes.reflections['teste'], 'Texto livre sobre Mirah.')
assert.deepEqual(Object.keys(comNomes.crew), Object.keys(velho.crew))

const madeira = OPPORTUNITIES['i1-combinado']
const cena = base(madeira)
cena.crew.mirah.energy = 71.6
cena.crew.aru.energy = 65.4
cena.crew.mirah.hydration = 59.6
assert.equal(madeira.info(cena)[2], 'Noor: energia 72, hidratação 60')
assert.equal(madeira.info(cena)[3], 'Haru: energia 65')

const deriva = OPPORTUNITIES['t4-vela']
const travessia = base(deriva)
travessia.crew.aru.hydration = 67.4
assert.match(deriva.info(travessia)[2], /\bHaru 67(?:, |$)/)
assert.equal(travessia.crew.aru.hydration, 67.4)

const racoes = OPPORTUNITIES['i3-racoes']
const distribuicao = base(racoes)
distribuicao.hour = 6
distribuicao.crew.mirah.food = 38.6
distribuicao.crew.aru.food = 38.8
distribuicao.opportunity = { id: racoes.id, step: 'choose', consulted: false, vote: null, votingOptionId: null }
const depoisDasRacoes = reducer(distribuicao, { type: 'CHOOSE', optionId: 'fragil', targets: ['mirah', 'naira'] })
assert.equal(
  depoisDasRacoes.decisions.at(-1)?.marks.find((m) => m.axis === 'cuidado')?.criterion,
  'Entre quem recebeu havia a pessoa com a menor reserva de comida (39).',
)
assert.equal(distribuicao.crew.mirah.food, 38.6)

const mare = OPPORTUNITIES['i4-mare']
const votacao = base(mare)
votacao.crew.kael.energy = 34.8
assert.deepEqual(mare.vote?.cast(votacao, 'kael'), { choice: 'esperar', reason: 'energia: 35' })

const embarque = base(mare)
embarque.phase = 'boarding'
embarque.load = { water: 5, food: 3, wood: 2 }
depart(embarque)
assert.match(embarque.diary.at(-2)?.text ?? '', /carga 12\/30/)
assert.match(embarque.diary.at(-1)?.text ?? '', /Carga final: Água potável: 5 · Rações: 3 · Madeira: 2\./)

for (const count of [1, 2]) {
  const shortage = base(deriva)
  shortage.supplies = { water: 0, food: 0, wood: 0 }
  const quota = resolved(shortage).quota
  for (const id of CHAR_ORDER) quota[id] = { water: id === 'aru', food: id === 'aru' && count === 2 }
  shortage.crossing!.quota = quota
  advanceHour(shortage)
  const distribution = shortage.diary.find((entry) => entry.text.startsWith('Distribuição por '))
  assert.ok(distribution?.text.endsWith(
    `Água potável: 0 · Rações: 0. Faltou estoque para ${count} ${count === 1 ? 'porção' : 'porções'}.`,
  ))
}

const porcoes = OPPORTUNITIES['mar2-porcoes']
const porcoesState = (water: number, food: number, mode: GameState['mode']) => {
  const estado = base(porcoes)
  estado.mode = mode
  estado.crossing!.hourIdx = 4
  estado.supplies = { water, food, wood: 0 }
  estado.opportunity = { id: porcoes.id, step: 'choose', consulted: false, vote: null, votingOptionId: null }
  return estado
}
for (const mode of ['solo', 'grupo'] as const) {
  const opcoes = ['igual', 'remo', 'sorteio', 'capitao']
  for (const [water, food] of [[1, 6], [0, 6], [0, 1]]) {
    const s0 = porcoesState(water, food, mode)
    assert.ok(porcoes.trigger(s0))
    assert.deepEqual(porcoes.options.filter((o) => o.available?.(s0)).map((o) => o.id), opcoes)
    const metrica = water ? 'hydration' : 'food'
    const inalterada = water ? 'food' : 'hydration'
    for (const optionId of opcoes) {
      const targets: CharId[] | undefined = optionId === 'capitao' ? ['kael', 'mirah'] : undefined
      const depois = reducer(s0, { type: 'CHOOSE', optionId, targets })
      assert.equal(depois.supplies.water, water ? water - 1 : 0)
      assert.equal(depois.supplies.food, water ? food : food - 1)
      assert.equal(depois.decisions.at(-1)?.opportunityId, porcoes.id)
      const deltas = CHAR_ORDER.map((id) => depois.crew[id][metrica] - s0.crew[id][metrica])
      assert.ok(Math.abs(deltas.reduce((x, y) => x + y, 0) - 5) < 1e-8)
      CHAR_ORDER.forEach((id) => assert.equal(depois.crew[id][inalterada], s0.crew[id][inalterada]))
      assert.match(previewFor(porcoes.id, optionId, s0)!, water ? /1 porção de água/ : /1 ração/)
      if (optionId === 'igual') deltas.forEach((d) => assert.equal(d, 1))
      if (targets) {
        const [a, b] = targets.map((id) => deltas[CHAR_ORDER.indexOf(id)])
        assert.equal(a, b)
        assert.equal(deltas.filter((d) => d < a).length, 3)
      }
    }
  }
  const s0 = porcoesState(0, 0, mode)
  assert.equal(porcoes.trigger(s0), false)
  assert.deepEqual(porcoes.options.filter((o) => o.available?.(s0)).map((o) => o.id), ['seguir'])
  for (const optionId of opcoes) {
    const tentou = reducer(s0, { type: 'CHOOSE', optionId, targets: ['kael', 'mirah'] })
    assert.equal(tentou.opportunity?.id, porcoes.id)
    assert.deepEqual(tentou.supplies, s0.supplies)
    assert.equal(tentou.decisions.length, s0.decisions.length)
  }
  const saiu = reducer(s0, { type: 'CHOOSE', optionId: 'seguir' })
  assert.notEqual(saiu.opportunity?.id, porcoes.id)
  assert.deepEqual(saiu.supplies, s0.supplies)
  CHAR_ORDER.forEach((id) => assert.equal(saiu.crew[id].hydration, s0.crew[id].hydration))
}

for (const def of Object.values(OPPORTUNITIES)) {
  for (const opt of def.options) {
    const s0 = base(def)
    s0.opportunity = { id: def.id, step: 'choose', consulted: false, vote: null, votingOptionId: null }
    if (opt.available && !opt.available(s0)) continue
    runs++
    try {
      def.scene(s0)
      def.info(s0)
      def.consult?.text(s0)
      if (previewFor(def.id, opt.id, s0) === null) fail(`${def.id}/${opt.id}: sem prévia`)
      const exclude = opt.needs?.exclude?.(s0) ?? []
      const targets: CharId[] | undefined = opt.needs
        ? CHAR_ORDER.filter((id) => !exclude.includes(id)).slice(0, opt.needs.count)
        : undefined
      let s = reducer(s0, { type: 'CHOOSE', optionId: opt.id, targets })
      if (opt.voteOption) {
        if (!s.opportunity || s.opportunity.step !== 'vote' || !s.opportunity.vote) {
          fail(`${def.id}/${opt.id}: votação não abriu`)
          continue
        }
        const choices = s.opportunity.vote.choices
        s = reducer(s, { type: 'CAST_VOTE', choice: choices[0].id })
        s = reducer(s, { type: 'RESOLVE_VOTE' })
        const rec = s.decisions[s.decisions.length - 1]
        if (!rec?.vote) fail(`${def.id}/${opt.id}: decisão sem registro de voto`)
        else if (!rec.vote.rule || !rec.vote.ballots.length || !rec.vote.captainBallot)
          fail(`${def.id}/${opt.id}: registro de voto incompleto`)
      }
      const rec = s.decisions[s.decisions.length - 1]
      if (!rec || rec.opportunityId !== def.id) fail(`${def.id}/${opt.id}: decisão não registrada`)
      else if (!opt.voteOption && !rec.effectText) fail(`${def.id}/${opt.id}: efeito sem texto`)
      else if (
        opt.marks.length === 0 &&
        !opt.marksFor &&
        rec.marks.length === 0 &&
        !['sim', 'nao', ...CHAR_ORDER].includes(opt.id)
      ) {
        fail(`${def.id}/${opt.id}: opção sem nenhum fato registrado`)
      }
    } catch (e) {
      fail(`${def.id}/${opt.id}: exceção ${(e as Error).message}`)
    }
  }
}

for (const id of ['t2-fissura', 't2b-fissura']) {
  const def = OPPORTUNITIES[id]
  const s0 = base(def)
  const c0 = s0.crossing!
  s0.opportunity = { id, step: 'choose', consulted: false, vote: null, votingOptionId: null }
  c0.route = s0.leg === 1 ? 'externa' : 'canal'
  c0.hourIdx = 5
  c0.routeLength = 14
  s0.supplies.wood = 0

  assert.deepEqual(def.options.filter((o) => o.available?.(s0)).map((o) => o.id), [
    'remo-segue-esgotar', 'trocar-esgotar', 'reduzir-esgotar',
  ])
  assert.equal(reducer(s0, { type: 'CHOOSE', optionId: 'remo-segue' }).opportunity?.id, id)

  for (const optionId of ['remo-segue-esgotar', 'trocar-esgotar', 'reduzir-esgotar']) {
    assert.ok(previewFor(id, optionId, s0))
    const s = reducer(s0, { type: 'CHOOSE', optionId, targets: optionId === 'trocar-esgotar' ? ['kael'] : undefined })
    assert.equal(s.decisions.at(-1)?.opportunityId, id)
    assert.equal(s.crossing?.cascoAction, 'esgotar')
    assert.equal(s.crossing?.fissure, true)
    if (optionId === 'trocar-esgotar') assert.equal(s.crew.kael.post, 'remo')
    if (optionId === 'reduzir-esgotar') {
      assert.equal(resolved(s).rhythm, 'tranquilo')
      assert.equal(s.crossing?.water, c0.water - 10)
    }
  }

  assert.equal(resolved(s0).cascoAction, 'esgotar')
  advanceHour(s0)
  assert.equal(c0.fissure, true)
  assert.match(c0.report?.lines.join(' ') ?? '', /Água no barco: \S+ retirou 15\./)

  const withWood = base(def)
  withWood.crossing!.route = c0.route
  withWood.crossing!.hourIdx = 5
  withWood.supplies.wood = 1
  advanceHour(withWood)
  assert.equal(withWood.supplies.wood, 0)
  assert.equal(withWood.crossing?.fissure, false)
  assert.equal(resolved(withWood).cascoAction, 'esgotar')
}

if (failures.length) {
  console.log(failures.join('\n'))
  console.log(`\n${failures.length} falha(s) em ${runs} execuções.`)
  process.exit(1)
}
console.log(`OK: ${runs} opções executadas em ${Object.keys(OPPORTUNITIES).length} cenas.`)
