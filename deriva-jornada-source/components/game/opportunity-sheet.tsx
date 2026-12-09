'use client'

import { LeiturasDoBarco } from "@/components/sala/rodada-painel"

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { CHARS } from '@/lib/engine/data'
import { OPPORTUNITIES, voteRule } from '@/lib/engine/opportunities'
import { previewFor } from '@/lib/engine/previews'
import { GameIcon, OPP_ICON } from './game-icon'
import { TargetPicker } from './target-picker'
import { Avatar } from './primitives'
import { ResumoCompacto } from './painel-abas'
import { useGame } from './store'
import { linhaVisivel } from '@/lib/engine/visao'

export function OpportunitySheet() {
  const { state, dispatch } = useGame()
  const [pendingKey, setPendingKey] = useState<string | null>(null)
  const [espiar, setEspiar] = useState(false)
  const op = state.opportunity
  const def = op ? OPPORTUNITIES[op.id] : null
  const pending =
    op && pendingKey?.startsWith(`${op.id}:`) ? def?.options.find((o) => `${op.id}:${o.id}` === pendingKey) : undefined

  return (
    <Sheet open={!!op} onOpenChange={() => undefined}>
      <SheetContent side="bottom" showCloseButton={false} className="max-h-[92dvh] rounded-t-3xl">
        {op && def && (
          <div className="flex max-h-[92dvh] flex-col gap-4 overflow-y-auto p-5 pb-8">
            <SheetHeader className="p-0">
              {OPP_ICON[op.id] && <GameIcon name={OPP_ICON[op.id]} size={72} className="mx-auto" />}
              <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase">Decisão</p>
              <SheetTitle className="font-heading text-2xl leading-tight font-semibold text-balance">
                {def.title}
              </SheetTitle>
              <SheetDescription className="text-foreground/90 pt-1 text-base leading-relaxed text-pretty">
                {def.scene(state)}
              </SheetDescription>
            </SheetHeader>

            <LeiturasDoBarco />
            {op.step === 'choose' && (
              <>
                <Button variant="ghost" className="h-11 justify-start border border-white/15" aria-expanded={espiar} onClick={() => setEspiar((v) => !v)}>
                  <GameIcon name="fn-capitao" size={28} className="shrink-0" />
                  {espiar ? 'Fechar a situação' : 'Espiar tripulação e estoque'}
                </Button>
                {espiar && <ResumoCompacto />}
                <div className="bg-secondary rounded-xl p-3">
                  <p className="text-muted-foreground mb-1.5 text-xs font-medium tracking-wide uppercase">
                    O que você sabe agora
                  </p>
                  <ul className="flex flex-col gap-1 text-sm">
                    {def.info(state).map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  {op.consulted && def.consult && (
                    <p className="border-primary/40 mt-3 border-t pt-3 text-sm text-pretty">
                      {op.consultText ?? def.consult.text(state)}
                    </p>
                  )}
                </div>

                {def.consult && !op.consulted && (
                  <Button
                    variant="outline"
                    className="h-auto min-h-12 justify-start py-2.5 text-left whitespace-normal"
                    onClick={() => dispatch({ type: 'CONSULT' })}
                  >
                    <GameIcon name="consulta" size={28} className="shrink-0" />
                    <span className="min-w-0 flex-1 text-pretty">{def.consult.label}</span>
                  </Button>
                )}

                {pending?.needs ? (
                  <TargetPicker
                    state={state}
                    prompt={pending.needs.prompt}
                    count={pending.needs.count}
                    exclude={pending.needs.exclude?.(state) ?? []}
                    onBack={() => setPendingKey(null)}
                    onConfirm={(targets) => {
                      setPendingKey(null)
                      dispatch({
                        type: 'CHOOSE',
                        optionId: pending.id,
                        targets,
                      })
                    }}
                  />
                ) : (
                  <ul className="flex flex-col gap-2">
                    {def.options
                      .filter((o) => !o.available || o.available(state))
                      .map((o) => {
                        const preview = previewFor(def.id, o.id, state)
                        return (
                          <li key={o.id}>
                            <button
                              type="button"
                              onClick={() =>
                                o.needs
                                  ? setPendingKey(`${op.id}:${o.id}`)
                                  : dispatch({ type: 'CHOOSE', optionId: o.id })
                              }
                              className="bg-card hover:border-primary/60 focus-visible:ring-ring flex min-h-14 w-full flex-col gap-1.5 rounded-xl border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none"
                            >
                              <span className="flex items-center gap-3 text-base leading-snug text-pretty">
                                {o.voteOption && <GameIcon name="pergaminho" size={32} />}
                                {o.label}
                              </span>
                              {preview && (
                                <span className="text-muted-foreground border-border border-t pt-1.5 text-sm leading-snug text-pretty">
                                  {preview}
                                </span>
                              )}
                            </button>
                          </li>
                        )
                      })}
                  </ul>
                )}
              </>
            )}

            {op.step === 'vote' && op.vote && (
              <div className="flex flex-col gap-4">
                <p className="font-heading text-lg font-semibold">{op.vote.question}</p>
                {!op.vote.winner ? (
                  <>
                    <p className="text-muted-foreground text-sm leading-snug text-pretty">{voteRule(def, state)}</p>
                    {state.mode === 'grupo' && state.captain && op.vote.ballots && state.captain in op.vote.ballots ? (
                      <p className="bg-secondary rounded-xl p-3 text-sm" role="status">
                        Seu voto foi registrado. O jogo espera as outras pessoas votarem.
                      </p>
                    ) : (
                    <ul className="flex flex-col gap-2">
                      {op.vote.choices.map((c) => (
                        <li key={c.id}>
                          <Button
                            variant="outline"
                            className="h-auto min-h-14 w-full justify-start py-2 text-left text-base whitespace-normal"
                            onClick={() => dispatch({ type: 'CAST_VOTE', choice: c.id })}
                          >
                            <GameIcon name="pergaminho" size={28} className="h-auto w-6" />
                            Votar: {c.label}
                          </Button>
                        </li>
                      ))}
                    </ul>
                    )}
                  </>
                ) : (
                  <>
                    <ul className="flex flex-col gap-2">
                      {op.vote.lines.map((l) => (
                        <li key={l.who} className="bg-card flex items-center gap-3 rounded-xl border p-2.5">
                          <Avatar id={l.who} size="sm" />
                          <span className="flex min-w-0 flex-col text-sm">
                            <span className="font-medium">
                              {CHARS[l.who].name}: {op.vote!.choices.find((c) => c.id === l.choice)?.label}
                            </span>
                            {state.mode !== 'grupo' || linhaVisivel(l.reason, state, null) ? <span className="text-muted-foreground text-xs">{l.reason}</span> : null}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-sm">
                      {op.id === 'c2-quem' ? 'Contagem' : 'Resultado'}:{' '}
                      {op.id === 'c2-quem' ? null : <strong>{op.vote.choices.find((c) => c.id === op.vote!.winner)?.label}</strong>} (
                      {op.vote.choices.map((c) => `${c.label} ${op.vote!.tally[c.id] ?? 0}`).join(' x ')}
                      ). {op.id === 'c2-quem' ? 'Os dois mais votados passam à votação final.' : ''}
                    </p>
                    <Button className="h-12 text-base" onClick={() => dispatch({ type: 'RESOLVE_VOTE' })}>
                      Seguir o resultado
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
