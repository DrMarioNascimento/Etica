/**
 * Auditoria das regras de escrita (docs/BASE_ETICA_E_ESCRITA.md).
 * Roda partidas automáticas, coleta cenas, opções, prévias e efeitos, e procura:
 * - palavras de julgamento, emoção classificada, recomendação e rótulos teóricos;
 * - justificativa dentro do rótulo de opção;
 * - opções com tamanhos muito diferentes na mesma cena;
 * - prévias que anunciam ganhos;
 * - marks que descrevem qualidades da pessoa em vez de fatos;
 * - lentes sem marks em nenhuma opção.
 * Uso: npx tsx scripts/audit-texts.ts
 */
import { readFileSync } from 'fs'
import { play } from './playthrough'
import { base } from './states'
import { previewFor } from '../lib/engine/previews'
import { reducer } from '../lib/engine/reducer'
import { CHAR_ORDER } from '../lib/engine/data'
import type { CharId } from '../lib/engine/types'
import { OPPORTUNITIES } from '../lib/engine/opportunities'
import { LENSES, PRINCIPLES } from '../lib/engine/data'

const BANNED_WORDS = [
  'melhor',
  'pior escolha',
  'certo',
  'errado',
  'correto',
  'incorreto',
  'responsável',
  'irresponsável',
  'justo',
  'injusto',
  'merece',
  'egoísta',
  'generos',
  'covard',
  'corajos',
  'heroi',
  'herói',
  'bondade',
  'culpa',
  'sábio',
  'sabia escolha',
  'respirou',
  'aliviad',
  'alívio',
  'incomodad',
  'orgulho',
  'envergonh',
  'assustad',
  'desesperad',
  'ansios',
  'ganho:',
  'custo:',
  'vantagem',
  'desvantagem',
  ' dica',
  'ideal',
  'ótim',
  'péssim',
  'bom ',
  'boa ',
  'ruim',
  'deveria',
  'você deve',
  'precisa agir',
  'o certo',
  'pelo bem',
  'utilitar',
  'deontolog',
  'kant',
  'virtude',
  'ética',
  'motim',
  'a mais disposta',
  'o mais disposto',
  'mais cansad',
  'mais fraco',
  'mais seco',
  'quem mais precisa',
  'recomend',
  'ideal',
  'melhor ',
  'prefira',
  'aconselh',
  'está pior',
  'mais necessit',
  'mais urgente',
  'o ideal',
  'vale a pena',
  'convém',
  'sugerimos',
  'dica',
]
const JUSTIFICATION = [/por causa/i, /para que /i, /porque/i, /já que/i, /a fim de/i]
const FUTURE_GAIN = [/ganho/i, /benefício/i, /recompensa/i, /rende /i, /vai ajudar/i, /ajudará/i]
const PERSON_QUALITY = [/^(priorizou|poupou|respeitou|demonstrou|mostrou|preferiu|escolheu proteger|agiu com)/i]

const problems: string[] = []
const seen = new Set<string>()
const flag = (where: string, what: string, text: string) => {
  const key = `${where}|${what}|${text}`
  if (seen.has(key)) return
  seen.add(key)
  problems.push(`[${where}] ${what}: "${text}"`)
}
const scan = (where: string, text: string) => {
  const low = text.toLowerCase()
  for (const w of BANNED_WORDS) if (low.includes(w)) flag(where, `palavra proibida "${w}"`, text)
}

const captured = ['first', 'last', 'mid'].flatMap((st) => play(st as 'first' | 'last' | 'mid').captured)
for (const c of captured) {
  const w = c.oppId
  scan(`${w} cena`, c.scene)
  c.info.forEach((i) => scan(`${w} info`, i))
  if (c.consult) scan(`${w} consulta`, c.consult)
  scan(`${w} efeito`, c.effect)
  const lens = c.options.map((o) => o.label.length)
  if (c.options.length > 1 && Math.max(...lens) / Math.max(1, Math.min(...lens)) > 2.6) {
    flag(w, 'rótulos com tamanhos muito diferentes', c.options.map((o) => `${o.label.length}`).join('/'))
  }
  for (const o of c.options) {
    scan(`${w}/${o.id} rótulo`, o.label)
    for (const re of JUSTIFICATION) if (re.test(o.label)) flag(`${w}/${o.id}`, 'justificativa no rótulo', o.label)
    if (!o.preview) flag(`${w}/${o.id}`, 'opção sem prévia', o.label)
    else {
      scan(`${w}/${o.id} prévia`, o.preview)
      for (const re of FUTURE_GAIN) if (re.test(o.preview)) flag(`${w}/${o.id}`, 'prévia anuncia ganho', o.preview)
    }
  }
}

// Toda cena e opção em estado preparado, inclusive as que a partida automática não alcança.
for (const def of Object.values(OPPORTUNITIES)) {
  const s0 = base(def)
  s0.opportunity = { id: def.id, step: 'choose', consulted: false, vote: null, votingOptionId: null }
  scan(`${def.id} cena`, def.scene(s0))
  def.info(s0).forEach((i) => scan(`${def.id} info`, i))
  if (def.consult) scan(`${def.id} consulta`, def.consult.text(s0))
  const labels = def.options.filter((o) => !o.available || o.available(s0)).map((o) => o.label.length)
  if (labels.length > 1 && Math.max(...labels) / Math.max(1, Math.min(...labels)) > 2.6) {
    flag(def.id, 'rótulos com tamanhos muito diferentes', labels.join('/'))
  }
  for (const o of def.options) {
    if (o.available && !o.available(s0)) continue
    scan(`${def.id}/${o.id} rótulo`, o.label)
    const pv = previewFor(def.id, o.id, s0)
    if (pv) {
      scan(`${def.id}/${o.id} prévia`, pv)
      for (const re of FUTURE_GAIN) if (re.test(pv)) flag(`${def.id}/${o.id}`, 'prévia anuncia ganho', pv)
    }
    const exclude = o.needs?.exclude?.(s0) ?? []
    const targets: CharId[] | undefined = o.needs
      ? CHAR_ORDER.filter((id) => !exclude.includes(id)).slice(0, o.needs.count)
      : undefined
    const after = reducer(s0, { type: 'CHOOSE', optionId: o.id, targets })
    const rec = after.decisions[after.decisions.length - 1]
    if (rec && rec.opportunityId === def.id) scan(`${def.id}/${o.id} efeito`, rec.effectText)
  }
}

for (const def of Object.values(OPPORTUNITIES)) {
  scan(`${def.id} título`, def.title)
  const lensesSeen = new Set<string>()
  for (const o of def.options) {
    for (const m of o.marks) {
      lensesSeen.add(m.axis)
      scan(`${def.id}/${o.id} mark`, m.criterion)
      for (const re of PERSON_QUALITY)
        if (re.test(m.criterion)) flag(`${def.id}/${o.id}`, 'mark descreve qualidade da pessoa', m.criterion)
    }
  }
  if (def.observes.length < 2) flag(def.id, 'cena observa menos de 2 lentes', def.observes.join(','))
  const ids = new Set([...LENSES, ...PRINCIPLES].map((l) => l.id))
  for (const a of def.observes) if (!ids.has(a)) flag(def.id, 'lente desconhecida em observes', a)
}

// varredura de texto estático nos arquivos de interface e motor
const FILES = [
  'lib/engine/sim.ts',
  'lib/engine/data.ts',
  'components/game/intro-screen.tsx',
  'components/game/captain-screen.tsx',
  'components/game/island-screen.tsx',
  'components/game/boarding-screen.tsx',
  'components/game/crossing-screen.tsx',
  'components/game/summary-screen.tsx',
  'components/game/opportunity-sheet.tsx',
  'components/game/task-sheet.tsx',
  'components/game/delegate-sheet.tsx',
  'components/game/rhythm-panel.tsx',
  'components/game/function-cards.tsx',
  'components/game/orders-panel.tsx',
  'components/game/target-picker.tsx',
  'lib/engine/rules.ts',
]
// Textos de lentes e princípios aparecem só na devolutiva; podem usar os termos teóricos.
const FILE_ALLOW: Record<string, string[]> = {
  'lib/engine/data.ts': ['generos', 'virtude', 'ética', 'utilitar', 'deontolog'],
}
const STRING = /(['"`])((?:\\.|(?!\1).)*?[A-Za-zÀ-ú]{4,}(?:\\.|(?!\1).)*?)\1/g
for (const f of FILES) {
  const src = readFileSync(f, 'utf8')
  for (const m of src.matchAll(STRING)) {
    const text = m[2]
    if (text.length < 12 || /^[\w./@:-]+$/.test(text) || text.includes('className')) continue
    const low = text.toLowerCase()
    for (const w of BANNED_WORDS) {
      if (FILE_ALLOW[f]?.includes(w)) continue
      if (low.includes(w)) flag(f, `palavra proibida "${w}"`, text.slice(0, 120))
    }
  }
}

if (problems.length) {
  console.log(problems.join('\n'))
  console.log(`\n${problems.length} problema(s).`)
  process.exit(1)
}
console.log(`Sem problemas em ${captured.length} cenas capturadas e ${Object.keys(OPPORTUNITIES).length} decisões.`)
