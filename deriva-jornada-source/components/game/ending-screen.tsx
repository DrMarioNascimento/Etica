'use client'

import { SuaContribuicao, RetornoDoComando } from "@/components/sala/rodada-painel"

import Image from 'next/image'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CHARS, CHAR_ORDER } from '@/lib/engine/data'
import { EndingCompass } from './ending-compass'
import { EndingDiary } from './ending-diary'
import { EndingReflection } from './ending-reflection'
import { RetomadaSolo } from './retomada-solo'
import { RouteMap } from './route-map'
import { Meter } from './primitives'
import { useGame, useMeuChar } from './store'
import { textoVisivel, verBarras } from '@/lib/engine/visao'
import { asset } from '@/lib/asset'

export function EndingScreen() {
  const { state, dispatch, clearSave } = useGame()
  const meu = useMeuChar()
  const outcome = state.outcome
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 pt-4 pb-10">
      <header className="flex flex-col gap-1">
        <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase">Fim da expedição</p>
        <h1 className="font-heading text-3xl font-semibold text-balance">{outcome?.title ?? 'Expedição encerrada'}</h1>
      </header>

      <Tabs defaultValue="desfecho" className="gap-4">
        <TabsList className="grid h-12 w-full grid-cols-4">
          <TabsTrigger value="desfecho" className="min-h-10 text-xs">
            Desfecho
          </TabsTrigger>
          <TabsTrigger value="diario" className="min-h-10 text-xs">
            Diário
          </TabsTrigger>
          <TabsTrigger value="bussola" className="min-h-10 text-xs">
            Bússola
          </TabsTrigger>
          <TabsTrigger value="reflexao" className="min-h-10 text-xs">
            Reflexão
          </TabsTrigger>
        </TabsList>

        <TabsContent value="desfecho" className="flex flex-col gap-4">
          <div className="relative h-40 overflow-hidden rounded-2xl">
            <Image
              src={asset(outcome?.kind === 'interrompida' ? '/images/mar.webp' : '/images/farol.webp')}
              alt=""
              fill
              className="object-cover"
              sizes="(max-width: 448px) 100vw, 448px"
            />
          </div>
          {outcome && <p className="leading-relaxed text-pretty">{textoVisivel(outcome.text, state, meu)}</p>}
          <RouteMap />
          <SuaContribuicao />
          <RetornoDoComando />
          <RetomadaSolo />
          <section className="bg-card flex flex-col gap-3 rounded-2xl border p-4" aria-labelledby="ending-crew-title">
            <h2 id="ending-crew-title" className="font-heading text-lg font-semibold">Condição da tripulação</h2>
            <ul className="flex flex-col gap-3">
              {CHAR_ORDER.map((id) => (
                <li key={id} className="flex flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium">{CHARS[id].name}</span>
                    {state.crew[id].incapacitated && (
                      <span className="text-muted-foreground">Sem condição de atuar</span>
                    )}
                  </div>
                  {verBarras(state, id, meu) && <Meter label="Energia" value={state.crew[id].energy} tone="energy" />}
                </li>
              ))}
            </ul>
          </section>
          {state.mode !== 'grupo' && (
            <Button variant="secondary" className="h-12 text-base" onClick={() => {
                clearSave()
                dispatch({ type: 'RESTART' })
              }}>
              <RotateCcw aria-hidden="true" />
              Jogar de novo
            </Button>
          )}
        </TabsContent>

        <TabsContent value="diario">
          <EndingDiary />
        </TabsContent>
        <TabsContent value="bussola">
          <EndingCompass />
        </TabsContent>
        <TabsContent value="reflexao">
          <EndingReflection />
        </TabsContent>
      </Tabs>
    </main>
  )
}
