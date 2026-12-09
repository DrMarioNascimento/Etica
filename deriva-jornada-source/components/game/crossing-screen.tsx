'use client'

import { LeiturasDoBarco } from "@/components/sala/rodada-painel"

import { Flag, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CHAR_ORDER } from '@/lib/engine/data'
import { fissureInflow, projectRhythm } from '@/lib/engine/sim'
import { isFinalCrossing, stopOf } from '@/lib/engine/rules'
import { Boat } from './boat'
import { Hud } from './hud'
import { RouteStrip } from './route-strip'
import { RecentLog } from './recent-log'
import { FunctionCards } from './function-cards'
import { useAba } from './nav-abas'
import { PainelOutras } from './painel-abas'
import { RouteMap } from './route-map'
import { useGame } from './store'
import { rowHour } from '@/lib/engine/rules'
import { aguardandoRemadas, precisaJanela } from '@/lib/engine/funcoes'

export function CrossingScreen() {
  const { state, dispatch } = useGame()
  const { aba } = useAba()
  const c = state.crossing
  if (!c) return null
  const pct = c.routeLength ? Math.min(100, (c.distance / c.routeLength) * 100) : 0
  const hasRower = CHAR_ORDER.some((id) => (state.crew[id].post === 'remo' || (state.mode === 'grupo' && state.crew[id].post === 'casco')) && !state.crew[id].incapacitated)
  const janela = c.janela ?? null
  const faltam = janela ? aguardandoRemadas(state).filter((id) => !janela.terminou.includes(id)).length : 0
  const usaJanela = precisaJanela(state)
  const nextAdvance = projectRhythm(state, c.rhythm)?.advance ?? null
  const routeName =
    c.route === 'recifes'
      ? 'Rota dos recifes'
      : c.route === 'externa'
        ? 'Rota externa'
        : c.route === 'canal'
          ? 'Canal'
          : c.route === 'aberta'
            ? 'Rota aberta'
            : 'Rota por escolher'

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <Hud
        title={isFinalCrossing(state) ? 'Travessia final' : stopOf(state) === 1 ? 'Primeira travessia' : `Travessia 0${stopOf(state)}`}
        subtitle={`${routeName} · hora ${rowHour(c) + 1}`}
      />
      <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-32">
        {aba !== 'local' ? (
          <PainelOutras aba={aba} />
        ) : (
          <>
        <RouteStrip />
        <LeiturasDoBarco />
        <section className="overflow-hidden rounded-2xl border" aria-label="Progresso da rota">
          <div className="bg-card flex flex-col gap-2 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Distância</span>
              <span className="font-medium tabular-nums">
                {c.distance.toFixed(1).replace('.', ',')} / {c.routeLength || '?'}
              </span>
            </div>
            <div
              className="bg-muted relative mt-8 h-3 rounded-full"
              role="progressbar"
              aria-label="Distância percorrida"
              aria-valuemin={0}
              aria-valuemax={c.routeLength || 1}
              aria-valuenow={c.distance}
            >
              <div
                className="bg-primary/40 h-full rounded-full transition-all duration-700"
                style={{ width: `${pct}%` }}
              />
              <Boat
                className="animate-drift absolute bottom-full mb-0.5 w-10 -translate-x-1/2 transition-all duration-700"
                style={{ left: `${Math.max(6, Math.min(94, pct))}%` }}
              />
              <Flag className="text-foreground absolute right-0 bottom-full mb-1 size-5" aria-hidden="true" />
            </div>
          </div>
        </section>

        {state.mode !== 'grupo' && stopOf(state) === 1 && c.route && <RouteMap />}

        {c.fissure && c.fissureSeen && (
          <div
            role="alert"
            className="border-destructive/50 bg-destructive/10 flex items-start gap-3 rounded-2xl border p-3 text-sm"
          >
            <TriangleAlert className="text-destructive mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <p className="leading-snug">
              Fissura aberta: entram {fissureInflow(state)} pontos de água por hora. Quem cuida do casco veda (usa 1
              madeira) ou esgota (tira até 15 de água), uma coisa por hora.
            </p>
          </div>
        )}

        <FunctionCards />
        {state.mode === 'grupo' && stopOf(state) === 1 && c.route && (
          <details className="bg-card rounded-2xl border px-3 pb-1">
            <summary className="font-heading min-h-11 cursor-pointer py-3 text-sm font-semibold">Mapa da travessia</summary>
            <RouteMap />
          </details>
        )}

        <RecentLog count={2} title="Últimas decisões e eventos" />

        {c.report && (
          <section className="bg-secondary rounded-2xl p-4" aria-label="Relatório da última hora" aria-live="polite">
            <h2 className="font-heading mb-2 text-base font-semibold">
              Hora {c.report.hour}: avanço {c.report.advance.toFixed(1).replace('.', ',')}
            </h2>
            <ul className="text-muted-foreground flex flex-col gap-1 text-sm leading-snug">
              {c.report.lines.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          </section>
        )}
          </>
        )}
      </main>

      <div className="from-background via-background/95 fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t to-transparent pt-6">
        <div className="mx-auto flex w-full max-w-md flex-col gap-1 px-4 pb-5">
          {!hasRower && c.route && (
            <p className="text-destructive text-center text-xs">Ninguém está no remo: o barco ficará à deriva.</p>
          )}
          {janela && (
            <p className="text-muted-foreground text-center text-xs" aria-live="polite">
              Remadas em andamento: {faltam ? `${faltam === 1 ? 'falta 1 pessoa terminar' : `faltam ${faltam} pessoas terminarem`}` : 'todo mundo terminou'}.
            </p>
          )}
          <Button className="h-12 text-base" disabled={!c.route} onClick={() => dispatch({ type: 'ADVANCE' })}>
            {janela
              ? 'Encerrar as remadas e fechar a hora'
              : usaJanela
                ? 'Remar: abrir as remadas'
                : 'Remar 1 hora'}
            {!janela && !usaJanela && state.mode !== 'grupo' && nextAdvance !== null
              ? ` · avanço ${(nextAdvance * 0.85).toFixed(1).replace('.', ',')} a ${(nextAdvance * 1.15).toFixed(1).replace('.', ',')}`
              : ''}
          </Button>
        </div>
      </div>
    </div>
  )
}
