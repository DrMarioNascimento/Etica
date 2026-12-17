'use client'

import { useId, useState } from 'react'
import type { DiaryKind } from '@/lib/engine/types'
import { ENDING_STAGES, endingStageTitle } from './ending-stages'
import { useGame, useMeuChar } from './store'
import { linhaVisivel, textoVisivel, verBarras } from '@/lib/engine/visao'
import { paraOGrupo } from '@/lib/engine/texto-grupo'

const KIND_LABEL: Record<DiaryKind, string> = {
  tarefa: 'Tarefa',
  evento: 'Evento',
  decisao: 'Decisão',
  voto: 'Voto',
  sistema: 'Marco',
  ordem: 'Ordem',
  aviso: 'Aviso',
  pedido: 'Pedido',
  remo: 'Remo e casco',
}

export function EndingDiary({ refletir }: { refletir?: (id: string) => void } = {}) {
  const { state } = useGame()
  const meu = useMeuChar()
  const grupo = state.mode === 'grupo'
  const ok = (t: string) => !grupo || linhaVisivel(t, state, meu)
  const lê = (e: { leitores?: string[]; quem?: string }) => !grupo || !e.leitores || !!(meu ?? state.captain) && (e.leitores.includes((meu ?? state.captain)!) || e.quem === (meu ?? state.captain))
  const mask = (t: string) => textoVisivel(t, state, meu)
  const [openId, setOpenId] = useState<string | null>(null)
  const headingId = useId()

  return (
    <div className="flex flex-col gap-6">
      <h2 className="font-heading text-xl font-semibold">Diário da expedição</h2>
      {Array.from(new Map(state.diary.map((d) => [`${d.stage}:${ENDING_STAGES.includes(d.stage) && state.points && state.points > 3 ? d.stop ?? 1 : 0}`, d] as const)).entries())
        .sort((a, b) => (state.points && state.points > 3 ? ((a[1].stop ?? 1) * 2 + (a[1].stage.startsWith('travessia') ? 1 : 0)) - ((b[1].stop ?? 1) * 2 + (b[1].stage.startsWith('travessia') ? 1 : 0)) : ENDING_STAGES.indexOf(a[1].stage) - ENDING_STAGES.indexOf(b[1].stage)))
        .map(([key, first]) => {
        const stage = first.stage
        const multi = !!state.points && state.points > 3
        const entries = state.diary.filter((d) => lê(d) && (!grupo || d.decisionId || mask(d.text).trim()) && d.stage === stage && (!multi || (d.stop ?? 1) === (first.stop ?? 1)))
        if (!entries.length) return null
        const stageHeadingId = `${headingId}-${key.replace(/:/g, '-')}`
        return (
          <section key={key} className="flex flex-col gap-2" aria-labelledby={stageHeadingId}>
            <h3 id={stageHeadingId} className="font-heading text-lg font-semibold">
              {endingStageTitle(stage, state.island, state.route, first.stop, state.points)}
            </h3>
            <ol className="border-border ml-2 flex flex-col gap-2 border-l pl-4">
              {entries.map((e) => {
                const decision = e.decisionId ? state.decisions.find((d) => d.id === e.decisionId) : null
                const expanded = decision && openId === decision.id
                return (
                  <li key={e.id} className="relative">
                    <span
                      className={`absolute top-2 -left-[21px] size-2.5 rounded-full ${decision ? 'bg-accent' : 'bg-muted-foreground/60'}`}
                      aria-hidden="true"
                    />
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-muted-foreground tabular-nums">{e.when}</span>
                      <span className="text-muted-foreground">· {KIND_LABEL[e.kind]}</span>
                    </div>
                    {decision ? (
                      <button
                        type="button"
                        aria-expanded={!!expanded}
                        onClick={() => setOpenId(expanded ? null : decision.id)}
                        className="bg-card focus-visible:ring-ring mt-1 w-full rounded-xl border p-3 text-left text-sm leading-snug focus-visible:ring-2 focus-visible:outline-none"
                      >
                        <span className="font-medium">{decision.title}</span>
                        <span className="text-muted-foreground block">{paraOGrupo(decision.optionLabel, state.mode === 'grupo')}</span>
                        {expanded && (
                          <span className="mt-2 flex flex-col gap-1 border-t pt-2">
                            <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                              {state.mode === 'grupo' ? 'O que o barco sabia' : 'O que você sabia'}
                            </span>
                            {decision.info.filter(ok).map((i) => (
                              <span key={i}>{i}</span>
                            ))}
                            {decision.consulted && <span>{state.mode === 'grupo' ? 'O barco consultou antes de decidir.' : decision.consultText || 'Você consultou antes de decidir.'}</span>}
                            {mask(decision.effectText ?? '').trim() && (
                              <>
                                <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                                  Efeito observado
                                </span>
                                <span>{mask(decision.effectText ?? '')}</span>
                              </>
                            )}
                          </span>
                        )}
                      </button>
                    ) : (
                      <p className="text-sm leading-snug text-pretty">{mask(e.text)}</p>
                    )}
                    {expanded && decision && refletir && (
                      <button type="button" className="min-h-11 text-sm font-medium underline" onClick={() => refletir(decision.id)}>
                        Refletir em particular sobre este episódio
                      </button>
                    )}
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
