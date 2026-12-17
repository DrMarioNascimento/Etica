'use client'

import { useRef } from 'react'
import { useGame } from './store'
import { OPPORTUNITIES, type OppDef, type OptionDef } from '@/lib/engine/opportunities'
import { previewFor } from '@/lib/engine/previews'
import type { GameState } from '@/lib/engine/types'

/** A ordem varia entre jornadas e permanece estável entre aparelhos, consultas e retomadas. */
export function ordemDaCena(def: OppDef, s: GameState): (OptionDef | null)[] {
  const saida: (OptionDef | null)[] = def.options.filter(o => !o.available || o.available(s))
  if (def.consult) saida.push(null)
  let seed = (s.seed ?? 0) ^ s.decisions.length
  for (const letra of def.id) seed = Math.imul(seed ^ letra.charCodeAt(0), 16777619)
  for (let i = saida.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const j = Math.floor(seed / 4294967296 * (i + 1))
    ;[saida[i], saida[j]] = [saida[j], saida[i]]
  }
  return saida
}

export function EpisodeOptions({ targets }: { targets: (key: string) => void }) {
  const { state, dispatch } = useGame()
  const atual = state.opportunity
  const consulta = useRef<HTMLDivElement>(null)
  if (!atual) return null
  const def = OPPORTUNITIES[atual.id]
  return (
    <ul className="flex flex-col gap-2">
      {ordemDaCena(def, state).map((opcao) => {
        if (!opcao && atual.consulted && def.consult) {
          return (
            <li key="consulta">
              <div ref={consulta} tabIndex={-1} role="status" className="bg-secondary rounded-xl p-3 text-sm leading-relaxed">
                {atual.consultText ?? def.consult.text(state)}
              </div>
            </li>
          )
        }
        const custo = opcao ? previewFor(def.id, opcao.id, state) : 'A conversa acontece antes de fechar a decisão.'
        return (
          <li key={opcao?.id ?? 'consulta'}>
            <button type="button" className="bg-card hover:border-primary/60 focus-visible:ring-ring flex min-h-14 w-full flex-col gap-1.5 rounded-xl border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none"
              onClick={() => {
                if (!opcao) {
                  dispatch({ type: 'CONSULT' })
                  requestAnimationFrame(() => consulta.current?.focus())
                } else if (opcao.needs) targets(atual.id + ':' + opcao.id)
                else dispatch({ type: 'CHOOSE', optionId: opcao.id })
              }}>
              <span className="text-base leading-snug text-pretty">{opcao?.label ?? def.consult?.label}</span>
              {custo && <span className="text-muted-foreground border-border border-t pt-1.5 text-sm leading-snug text-pretty">{custo}</span>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
