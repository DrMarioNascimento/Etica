/** Despeja o conteúdo do solo (cenas, opções, prévias, marcas, ilhas, vozes) para avaliação pelas escalas. Uso: npx tsx scripts/dump-content.ts saida.md */
import { writeFileSync } from 'fs'
import { OPPORTUNITIES, ORDER, GROUP_ONLY } from '../lib/engine/opportunities'
import { previewFor } from '../lib/engine/previews'
import { ISLANDS, PROFILES } from '../lib/engine/rules'
import { CHARS, CHAR_ORDER, VOICE } from '../lib/engine/data'
import { base } from './states'

const out: string[] = ['# Conteúdo do modo solo — DERIVA\n']
out.push('## Perfil rígido do solo\n```json\n' + JSON.stringify(PROFILES.solo) + '\n```\n')
out.push('## Ilhas (a segunda é sorteada)\n')
for (const i of Object.values(ISLANDS)) out.push(`- **${i.name}**: ${i.arrival} ${i.summary} ${i.noRest ? 'Repouso: ' + i.restNote : ''} (rende água ×${i.yield.water}, comida ×${i.yield.food}, madeira ×${i.yield.wood}; casco ao sair -${i.hullOnLeave}; só solo: ${i.soloOnly})`)
out.push('\n## Personagens\n')
for (const id of CHAR_ORDER) out.push(`- ${CHARS[id].name}: ${JSON.stringify(CHARS[id]).slice(0, 400)}`)
out.push('\n## Vozes\n```json\n' + JSON.stringify(VOICE) + '\n```\n')
out.push('## Cenas\n')
for (const def of ORDER) {
  if (GROUP_ONLY.includes(def.id)) continue
  const s = base(def)
  s.mode = 'solo'
  const ilha = def.id.startsWith('oasis') ? 'oasis' : def.id.startsWith('recifes') ? 'recifes' : def.id.startsWith('nevoa') ? 'nevoa' : def.id.startsWith('deserta') ? 'deserta' : 'farol'
  s.island = ilha as never
  if (def.id.startsWith('i3')) { (s.crew.aru as any).task = { id: 'wood' }; (s.crew.kael as any).task = { id: 'wood' } }
  const ONDE: Record<string, string> = { ilha1: 'Ilha do Recomeço (primeira ilha, fixa)', travessia1: 'primeira travessia', ilha2: 'segunda ilha (sorteada)', travessia2: 'segunda travessia' }
  out.push(`### ${def.id} — ${def.title} [aparece em: ${ONDE[def.stage] ?? def.stage}]\n`)
  try {
    out.push(`Cena: ${def.scene(s)}\n`)
    out.push(`Informação: ${def.info(s).join(' | ')}\n`)
    if (def.consult) out.push(`Consulta (${def.consult.label}): ${def.consult.text(s)}\n`)
    for (const o of def.options) {
      if (o.voteOption) continue
      if (o.available && !o.available(s)) continue
      let prev = ''
      try { prev = previewFor(def.id, o.id, s) ?? '' } catch {}
      const marks = (o.marks ?? []).map((m) => `${m.axis}: ${m.criterion}`).join(' ; ')
      out.push(`- **${o.label}** — prévia: ${prev} — marcas: ${marks}`)
    }
  } catch (e) {
    out.push(`(erro ao montar: ${String(e)})`)
  }
  out.push('')
}

out.push('## Variantes de repouso por ilha (segunda ilha, sem abrigo)\n')
for (const ilha of ['recifes', 'nevoa', 'deserta', 'oasis']) {
  for (const id of ['i2b-pausa', 'i5b-noite']) {
    const def = OPPORTUNITIES[id]
    if (!def) continue
    const s = base(def)
    s.mode = 'solo'
    s.island = ilha as never
    out.push(`### ${id} em ${ilha}\n`)
    try {
      out.push(`Informação: ${def.info(s).join(' | ')}\n`)
      for (const o of def.options) {
        if (o.voteOption) continue
        if (o.available && !o.available(s)) continue
        out.push(`- **${o.label}** — prévia: ${previewFor(def.id, o.id, s) ?? ''}`)
      }
    } catch (e) { out.push(`(erro: ${String(e)})`) }
    out.push('')
  }
}
writeFileSync(process.argv[2] ?? '/tmp/conteudo_solo.md', out.join('\n'))
console.log('ok', out.length)
