'use client'

import { LeiturasDoBarco } from "@/components/sala/rodada-painel"

import type { IconName } from './game-icon'
import { islandOf, startOf, stopOf, pointsOf, coordsDoPonto } from '@/lib/engine/rules'
import { useState } from 'react'
import { FastForward, Users } from 'lucide-react'
import { GameIcon } from './game-icon'
import { Button } from '@/components/ui/button'
import { CHAR_ORDER } from '@/lib/engine/data'
import { MAX_HOUR } from '@/lib/engine/rules'
import type { CharId } from '@/lib/engine/types'
import { DelegateSheet } from './delegate-sheet'
import { RouteStrip } from './route-strip'
import { Hud } from './hud'
import { useAba } from './nav-abas'
import { PainelOutras } from './painel-abas'
import { IslandCrewCard } from './island-crew-card'
import { RecentLog } from './recent-log'
import { StageBanner } from './stage-banner'
import { useGame } from './store'
import { TaskSheet } from './task-sheet'
import { TideClock } from './tide-clock'
import { asset } from '@/lib/asset'
import { ehHumano, tarefasPendentes } from '@/lib/engine/funcoes'
import { AtividadeDaIlha } from '@/components/sala/atividades-ilha'

export function IslandScreen() {
  const { state, dispatch } = useGame()
  const [picking, setPicking] = useState<CharId | null>(null)
  const [delegating, setDelegating] = useState(false)
  const { aba } = useAba()
  const faltam = tarefasPendentes(state).length

  const active = CHAR_ORDER.map((id) => state.crew[id].task).filter(Boolean)
  const comHumano = state.mode === 'grupo' && CHAR_ORDER.some((id) => state.crew[id].task && ehHumano(state, id))
  const step = comHumano ? 1 : active.length ? Math.min(...active.map((t) => t!.remaining)) : 1
  const hours = Math.max(1, Math.min(step, MAX_HOUR - state.hour))
  const hint = comHumano ? 'a próxima rodada' : active.length ? 'até a próxima tarefa terminar' : 'sem tarefas em curso'

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <Hud title="DERIVA" subtitle={`Ponto ${stopOf(state)} de ${pointsOf(state)} · casco ${state.hull}`} />
      <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-48">
        {aba !== 'local' ? (
          <PainelOutras aba={aba} onPick={setPicking} topo={
            <Button variant="outline" className="h-12 justify-start text-base" onClick={() => setDelegating(true)}>
          <Users aria-hidden="true" />
          Delegar um objetivo à tripulação
        </Button>
          } />
        ) : (
          <>
        <RouteStrip />
        <StageBanner
          status="Terra à vista"
          wind="Ventos de sudeste"
          eyebrow={`Sua parada atual · Ponto ${stopOf(state)} de ${pointsOf(state)}`}
          title={state.leg === 1 ? startOf(state).name : islandOf(state).name}
          subtitle={
            state.leg === 1
              ? startOf(state).summary
              : islandOf(state).summary
          }
          tags={state.leg === 1 ? ['Em terra firme', 'Hora de reconstruir'] : islandOf(state).noRest ? ['Em terra firme', 'Sem repouso sem abrigo'] : ['Em terra firme', 'Maré curta']}
          coordinates={state.leg === 1 ? startOf(state).coordinates : coordsDoPonto(stopOf(state))}
          image={state.leg === 1 ? undefined : asset('/images/abertura-ilha.webp')}
          imageAlt={
            state.leg === 1
              ? undefined
              : 'Mar escuro ao entardecer, com uma ilha de palmeiras em primeiro plano'
          }
          imagePosition={state.leg === 1 ? undefined : 'object-[50%_88%]'}
          emblem={state.leg === 1 ? undefined : (islandOf(state).icon as IconName)}
        />
        <section className="bg-card rounded-2xl border p-4" aria-label="Relógio da maré">
          <TideClock hour={state.hour} leg={state.leg} state={state} />
          <ul className="mt-3 flex flex-wrap gap-2 text-xs" aria-label="Construções">
            <li
              className={`rounded-full border px-3 py-1.5 ${state.structures.shelter ? 'border-primary bg-primary/15' : 'text-muted-foreground'}`}
            >
              Abrigo: {state.structures.shelter ? 'pronto, repouso +18' : 'não construído'}
            </li>
            <li
              className={`rounded-full border px-3 py-1.5 ${state.structures.fire ? 'border-accent bg-accent/15' : 'text-muted-foreground'}`}
            >
              Fogueira: {state.structures.fire ? 'acesa, fome pela metade' : 'apagada'}
            </li>
          </ul>
        </section>
        <LeiturasDoBarco />
        <RecentLog />
          </>
        )}
        {state.mode === 'grupo' && state.captain && state.crew[state.captain]?.task && <div hidden={aba !== 'local'}><AtividadeDaIlha meu={state.captain} /></div>}
      </main>

      <div className="from-background via-background/95 fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t to-transparent pt-6">
        <div className="mx-auto flex w-full max-w-md flex-col gap-2 px-4 pb-5">
          {faltam > 0 && (
            <p className="text-muted-foreground text-center text-xs" aria-live="polite">
              Esperando {faltam} {faltam === 1 ? 'pessoa terminar' : 'pessoas terminarem'} a atividade.
            </p>
          )}
          <Button className="h-auto min-h-12 flex-col gap-0 py-2 text-base whitespace-normal" variant={faltam > 0 ? 'outline' : 'default'} onClick={() => dispatch({ type: 'ADVANCE', forcar: faltam > 0 } as never)}>
            <span className="flex items-center gap-2">
              <FastForward aria-hidden="true" />
              {faltam > 0 ? 'Passar sem esperar ' : 'Passar '}{hours} h
            </span>
            <span className={`text-xs font-normal ${faltam > 0 ? 'text-muted-foreground' : 'text-primary-foreground/70'}`}>({faltam > 0 ? 'sobe a tensão do grupo' : hint})</span>
          </Button>
          <Button
            variant="secondary"
            className="h-12 text-base"
            onClick={() => dispatch({ type: 'PREPARE_DEPARTURE' })}
          >
            <GameIcon name="preparar-partida" size={40} className="h-auto w-10" />
            Preparar partida
          </Button>
        </div>
      </div>

      <TaskSheet who={picking} onClose={() => setPicking(null)} />
      <DelegateSheet open={delegating} onClose={() => setDelegating(false)} />
    </div>
  )
}
