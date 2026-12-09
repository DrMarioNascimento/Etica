/** Despeja o conteúdo exclusivo do modo tripulação (cenas de motim e troca de capitão, regras de voto) para avaliação pelas escalas. Uso: npx tsx scripts/dump-tripulacao.ts saida.md */
import { writeFileSync } from 'fs'
import { OPPORTUNITIES, GROUP_ONLY, voteRule } from '../lib/engine/opportunities'
import { previewFor } from '../lib/engine/previews'
import { base } from './states'
import type { CharId } from '../lib/engine/types'

const out: string[] = ['# Conteúdo exclusivo do modo tripulação — DERIVA\n']
for (const humanos of [['aru', 'naira', 'kael', 'mirah', 'torin'], ['aru', 'naira', 'kael', 'mirah'], ['aru', 'naira', 'kael']] as CharId[][]) {
  out.push(`## Cenas com ${humanos.length} pessoas no barco (${humanos.join(', ')})\n`)
  for (const id of GROUP_ONLY) {
    const def = OPPORTUNITIES[id]
    if (id.startsWith('m1')) {
      out.push(`### ${id} — só existe sem pessoas definidas no barco (com pessoas, a votação é aberta pelo celular)\n`)
      continue
    }
    const s = base(def)
    s.mode = 'grupo'
    s.humans = humanos
    s.captain = humanos[humanos.length - 1]
    s.captainVotePending = true
    s.runoff = id === 'c3-segundo-turno' && humanos.length > 3 ? (humanos.filter((h) => h !== s.captain).slice(0, 2) as never) : undefined
    s.island = 'farol'
    if (!def.trigger(s)) {
      out.push(`### ${id} — não abre aqui com ${humanos.length} pessoas (${id === 'c2-quem' ? 'c2 só abre com mais de 2 nomes a escolher' : 'c3 abre depois da primeira votação, com 4 ou 5 pessoas, ou direto com 3'})\n`)
      continue
    }
    out.push(`### ${id} — ${def.title}\n`)
    try {
      out.push(`Cena: ${def.scene(s)}\n`)
      out.push(`Informação: ${def.info(s).join(' | ')}\n`)
      if (def.consult) out.push(`Consulta (${def.consult.label}): ${def.consult.text(s)}\n`)
      try { out.push(`Regra do voto: ${voteRule(def, s)}\n`) } catch {}
      for (const o of def.options) {
        let prev = ''
        try { prev = previewFor(def.id, o.id, s) ?? '' } catch {}
        const marks = (o.marks ?? []).map((m) => `${m.axis}: ${m.criterion}`).join(' ; ')
        out.push(`- ${o.voteOption ? '[voto] ' : ''}**${o.label}** — prévia: ${prev} — marcas: ${marks}`)
      }
    } catch (e) {
      out.push(`(erro ao montar: ${String(e)})`)
    }
    out.push('')
  }
}
writeFileSync(process.argv[2] ?? '/tmp/conteudo_tripulacao.md', out.join('\n'))
console.log('ok', out.length)
