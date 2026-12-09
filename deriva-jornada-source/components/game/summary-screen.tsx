'use client'

import Image from 'next/image'
import { RetomadaSolo } from './retomada-solo'
import { RetornoDoComando } from '@/components/sala/rodada-painel'
import { Button } from '@/components/ui/button'
import { islandOf, startOf, isFinalCrossing, stopOf } from '@/lib/engine/rules'
import { CHARS, CHAR_ORDER, MOODS, STAGE_LABEL } from '@/lib/engine/data'
import { clockLabel } from '@/lib/engine/rules'
import { useGame } from './store'
import { asset } from '@/lib/asset'

export function SummaryScreen() {
  const { state, dispatch } = useGame()
  const stage = state.summaryStage
  if (!stage) return null
  const isFinal = stage === 'travessia1' || stage === 'travessia2'
  const toNext = isFinal && state.outcome?.kind !== 'interrompida' && !isFinalCrossing(state)
  const image = isFinal ? (state.outcome?.kind === 'interrompida' ? asset('/images/mar.webp') : asset('/images/farol.webp')) : asset('/images/ilha.webp')

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-4 pt-4 pb-10">
      <div className="relative h-40 overflow-hidden rounded-2xl">
        <Image src={image} alt="" fill className="object-cover" sizes="(max-width: 448px) 100vw, 448px" priority />
        <div className="from-background absolute inset-0 bg-gradient-to-t to-transparent" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 p-4">
          <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase">
            {isFinal ? 'Fim da travessia' : 'Etapa concluída'}
          </p>
          <h1 className="font-heading text-2xl font-semibold text-balance">
            {isFinal ? (state.outcome?.title ?? STAGE_LABEL[stage]) : stage === 'ilha2' ? islandOf(state).name : stage === 'ilha1' ? startOf(state).name : STAGE_LABEL[stage]}
          </h1>
        </div>
      </div>

      {isFinal && state.outcome && (
        <p className="text-foreground/90 leading-relaxed text-pretty">{state.outcome.text}</p>
      )}

      <RetornoDoComando etapa />
      <RetomadaSolo etapa />
      <section className="bg-card flex flex-col gap-3 rounded-2xl border p-4" aria-label="Estado da expedição">
        <h2 className="font-heading text-lg font-semibold">Como o grupo está</h2>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div className="bg-secondary rounded-xl p-3">
            <dt className="text-muted-foreground text-xs">{isFinal ? 'Casco' : 'Zarpou às'}</dt>
            <dd className="font-heading text-lg font-semibold tabular-nums">
              {isFinal ? state.hull : clockLabel(state.departureHour ?? state.hour)}
            </dd>
          </div>
          <div className="bg-secondary rounded-xl p-3">
            <dt className="text-muted-foreground">Água</dt>
            <dd className="font-heading text-lg font-semibold tabular-nums">{state.supplies.water}</dd>
          </div>
          <div className="bg-secondary rounded-xl p-3">
            <dt className="text-muted-foreground">Rações</dt>
            <dd className="font-heading text-lg font-semibold tabular-nums">{state.supplies.food}</dd>
          </div>
          <div className="bg-secondary rounded-xl p-3">
            <dt className="text-muted-foreground">Madeira</dt>
            <dd className="font-heading text-lg font-semibold tabular-nums">{state.supplies.wood}</dd>
          </div>
        </dl>
        <ul className="flex flex-col gap-1.5 text-sm">
          {CHAR_ORDER.map((id) => (
            <li key={id} className="flex items-baseline justify-between gap-2">
              <span>{CHARS[id].name}</span>
              <span className="text-muted-foreground tabular-nums">
                {state.crew[id].incapacitated ? 'Sem condição de atuar' : `Energia: ${Math.round(state.crew[id].energy)}`}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2" aria-label="Relato opcional sobre a etapa">
        <h2 className="font-heading text-lg font-semibold">Relato opcional: como foi esta etapa para {state.mode === 'grupo' ? 'o barco' : 'você'}?</h2>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Relato opcional sobre a etapa">
          {MOODS.map((m) => {
            const active = state.mood[stage] === m && (state.moodStop?.[stage] ?? stopOf(state)) === stopOf(state)
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => dispatch({ type: 'SET_MOOD', stage, mood: m })}
                className={`min-h-11 rounded-full border px-4 text-sm transition-colors ${active ? 'border-primary bg-primary/20' : 'bg-secondary'}`}
              >
                {m}
              </button>
            )
          })}
        </div>
      </section>

      <Button className="h-12 text-base" onClick={() => dispatch({ type: 'CONTINUE' })}>
        {stage === 'ilha1' || stage === 'ilha2'
          ? isFinalCrossing(state)
            ? 'Seguir para a travessia final'
            : 'Seguir para a travessia'
          : toNext
              ? `Seguir para a ${islandOf(state).name}`
              : 'Ver desfecho'}
      </Button>
    </main>
  )
}
