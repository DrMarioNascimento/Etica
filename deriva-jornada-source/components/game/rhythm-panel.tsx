'use client'

import { pl } from '@/lib/engine/plural'
import { Button } from '@/components/ui/button'
import { CHARS } from '@/lib/engine/data'
import { RHYTHMS, energyBand } from '@/lib/engine/rules'
import { etaRange, projectRhythm, resolved, type RhythmProjection } from '@/lib/engine/sim'
import type { GameState, Rhythm } from '@/lib/engine/types'
import { useGame, useSouCapitao } from './store'
import { useAutoTxt } from './function-cards'

const KEYS = Object.keys(RHYTHMS) as Rhythm[]

function hoursText(p: RhythmProjection, state: GameState) {
  const range = etaRange(state, p.hoursLeft)
  return range ? `${range.from} a ${range.to} h` : 'mais de 14 h'
}

export function RhythmPanel() {
  const autoTxt = useAutoTxt()
  const { state, dispatch } = useGame()
  const capitao = useSouCapitao()
  const c = state.crossing
  if (!c) return null

  const executed = resolved(state)
  const simples = state.mode === 'grupo' && !capitao
  const projections = KEYS.map((r) => ({ r, p: projectRhythm(state, r) }))
  const ready = projections.every((x) => x.p)
  const rowerId = projections.find((x) => x.p)?.p?.rowerId
  const name = rowerId ? CHARS[rowerId].name : ''

  const withP = projections.filter((x): x is { r: Rhythm; p: RhythmProjection } => !!x.p)
  const fastest = withP.length
    ? withP.reduce((a, b) => ((b.p.hoursLeft ?? 99) < (a.p.hoursLeft ?? 99) ? b : a)).r
    : null
  const gentlest = withP.length ? withP.reduce((a, b) => (b.p.energyAtEnd > a.p.energyAtEnd ? b : a)).r : null
  const fastestHours = fastest ? withP.find((x) => x.r === fastest)!.p.hoursLeft : null
  const allSameHours = withP.every((x) => x.p.hoursLeft === withP[0].p.hoursLeft)

  const selected = withP.find((x) => x.r === executed.rhythm)
  const baseline = withP.find((x) => x.r === (executed.rhythm === 'tranquilo' ? 'intenso' : 'tranquilo'))

  return (
    <section className="bg-card flex flex-col gap-3 rounded-2xl border p-4" aria-label="Ritmo do remo">
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-lg font-semibold">Ritmo do remo</h2>
        <p className="text-muted-foreground text-sm leading-snug">
          Remar mais forte adianta a chegada, mas cansa quem rema, e cansaço reduz o avanço das próximas horas.
        </p>
      </div>

      {simples ? (
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Ritmo do remo">
          {KEYS.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={executed.rhythm === r}
              onClick={() => dispatch({ type: 'SET_RHYTHM', rhythm: r })}
              className={`flex min-h-16 flex-col gap-1 rounded-xl border p-3 text-left ${executed.rhythm === r ? 'border-primary bg-primary/15' : 'bg-secondary'}`}
            >
              <span className="font-medium">{RHYTHMS[r].label}</span>
              <span className="text-muted-foreground text-sm">Gasta {RHYTHMS[r].energy} de energia e {RHYTHMS[r].hydration} de água por hora.</span>
            </button>
          ))}
        </div>
      ) : !ready ? (
        <p className="bg-secondary text-muted-foreground rounded-xl p-3 text-sm leading-snug">
          {c.route
            ? 'Ninguém ocupa a função Remo. Designe uma pessoa para ver a previsão de cada ritmo.'
            : 'Quando a rota for escolhida, a previsão de cada ritmo aparece aqui.'}
        </p>
      ) : (
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="Ritmo do remo">
          {projections.map(({ r, p }) => {
            const def = RHYTHMS[r]
            const active = executed.rhythm === r
            const rower = state.crew[rowerId!]
            const band = energyBand(p!.energyAtEnd).label
            return (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => dispatch({ type: 'SET_RHYTHM', rhythm: r })}
                className={`flex min-h-20 flex-col gap-1.5 rounded-xl border p-3 text-left transition-colors ${active ? 'border-primary bg-primary/15' : 'bg-secondary'}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{def.label}</span>
                  </span>
                  <span className="font-heading text-lg font-semibold tabular-nums">{hoursText(p!, state)}</span>
                </span>
                <span className="text-muted-foreground text-sm leading-snug">
                  Esta hora: avanço {p!.advance.toFixed(1).replace('.', ',')}. {name}: energia {Math.round(rower.energy)} para{' '}
                  {Math.round(p!.energyAfterHour)}. Chega com {Math.round(p!.energyAtEnd)} ({band.toLowerCase()}).
                </span>
              </button>
            )
          })}
        </div>
      )}

      {!simples && selected && baseline && (
        <div className="bg-secondary flex flex-col gap-1.5 rounded-xl p-3 text-sm leading-snug" aria-live="polite">
          <p className="font-medium">No ritmo {RHYTHMS[executed.rhythm].label.toLowerCase()}:</p>
          <p>
            {name} gasta {RHYTHMS[executed.rhythm].energy} de energia e {RHYTHMS[executed.rhythm].hydration} de água por
            hora.
          </p>
          {executed.rhythm === 'tranquilo' ? (
            <p>
              Leva {Math.max(0, (selected.p.hoursLeft ?? 14) - (baseline.p.hoursLeft ?? 14))} h a mais que o intenso,{' '}
              {energiaFrase(Math.round(selected.p.energyAtEnd - baseline.p.energyAtEnd), name, 'chega', 1)}
            </p>
          ) : (
            <p>
              Chega {Math.max(0, (baseline.p.hoursLeft ?? 14) - (selected.p.hoursLeft ?? 14))} h antes que o tranquilo,{' '}
              {energiaFrase(Math.round(selected.p.energyAtEnd - baseline.p.energyAtEnd), name, 'termina', -1)}
            </p>
          )}
          {selected.p.energyAtEnd < 40 && (
            <p className="text-muted-foreground">
              {selected.p.energyAtEnd < 20
                ? 'Com energia abaixo de 20, só tarefas leves são possíveis.'
                : 'Com energia abaixo de 40, o rendimento cai e o avanço diminui nas últimas horas.'}
            </p>
          )}
          {fastestHours !== null && selected.p.hoursLeft !== null && selected.p.hoursLeft > fastestHours && (
            <p className="text-muted-foreground">
              Mais horas no mar também gastam água e ração de todo mundo: cada hora custa 2 de água e 1 de ração a cada
              pessoa.
            </p>
          )}
        </div>
      )}
      {executed.auto.rhythm ? (
        <p className="text-muted-foreground text-xs leading-snug">{autoTxt.frase.replace('decide', 'decide o ritmo')}</p>
      ) : (
        <Button
          variant="ghost"
          className="h-11 justify-start px-2 text-sm"
          onClick={() => dispatch({ type: 'SET_FN', patch: { rhythmOrdered: false } })}
        >
          {autoTxt.botao}
        </Button>
      )}
    </section>
  )
}

/** Diferença de energia no fim da travessia contra o outro ritmo, com o sentido certo para o sinal. */
function energiaFrase(d: number, name: string, verbo: string, contraste: 1 | -1) {
  if (d === 0) return `e ${name} ${verbo} com a mesma energia.`
  const conj = d * contraste > 0 ? 'mas' : 'e'
  return `${conj} ${name} ${verbo} com ${pl(Math.abs(d), 'ponto de energia', 'pontos de energia')} a ${d > 0 ? 'mais' : 'menos'}.`
}
