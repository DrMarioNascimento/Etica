'use client'

import { useEffect, useRef, useState } from 'react'
import { SuaContribuicao, RetornoDoComando } from '@/components/sala/rodada-painel'

import Image from 'next/image'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CHARS, CHAR_ORDER } from '@/lib/engine/data'
import { pointsOf, stopOf } from '@/lib/engine/rules'
import { EndingCompass } from './ending-compass'
import { EndingDiary } from './ending-diary'
import { EndingReflection, AntesDaBussola, useCaderno, SinteseDoBarco } from './ending-reflection'
import { RetomadaSolo } from './retomada-solo'
import { RouteMap } from './route-map'
import { Meter } from './primitives'
import { useGame, useMeuChar } from './store'
import { textoVisivel, verBarras } from '@/lib/engine/visao'
import { asset } from '@/lib/asset'

export function EndingScreen({ avisoSintese }: { avisoSintese?: string } = {}) {
  const { state, dispatch, clearSave } = useGame()
  const meu = useMeuChar()
  const outcome = state.outcome
  const caderno = useCaderno()
  const abrirEvidencia = (alvo: 'diario' | 'reflexao' | 'bussola') => {
    setAba(alvo)
    document.getElementById('ending-tab-' + alvo)?.focus()
  }
  const [aba, setAba] = useState('desfecho')
  const titleRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => { titleRef.current?.focus() }, [])
  // stop é o ponto de partida do trecho encerrado, mesmo quando o barco já chegou.
  const trechosPlanejados = pointsOf(state) - 1
  const trechosConcluidos = outcome
    ? Math.min(trechosPlanejados, Math.max(0, stopOf(state) - (outcome.kind === 'interrompida' ? 1 : 0)))
    : null
  const resultado = outcome?.kind === 'interrompida'
    ? 'Travessia interrompida'
    : outcome?.kind === 'perdas'
      ? 'Chegada com desgaste registrado'
      : outcome?.kind === 'chegada'
        ? 'Chegada registrada'
        : 'Desfecho sem registro'
  const motivo = outcome ? textoVisivel(outcome.text, state, meu).trim() : ''
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 pt-4 pb-10">
      <header className="flex flex-col gap-1">
        <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase">Balanço da jornada</p>
        <h1 ref={titleRef} tabIndex={-1} className="font-heading text-3xl font-semibold text-balance">
          {outcome?.title ?? 'Expedição encerrada'}
        </h1>
      </header>

      <Tabs value={aba} onValueChange={setAba} className="gap-4">
        <TabsList className="grid h-12 w-full grid-cols-4">
          <TabsTrigger value="desfecho" className="min-h-11 text-xs">
            Desfecho
          </TabsTrigger>
          <TabsTrigger id="ending-tab-diario" value="diario" className="min-h-11 text-xs">
            Diário
          </TabsTrigger>
          <TabsTrigger id="ending-tab-reflexao" value="reflexao" className="min-h-11 text-xs">
            Reflexão
          </TabsTrigger>
          <TabsTrigger id="ending-tab-bussola" value="bussola" className="min-h-11 text-xs">
            Bússola
          </TabsTrigger>
        </TabsList>

        <TabsContent value="desfecho" className="flex flex-col gap-4">
          <section aria-label="Resultado da jornada" className="bg-card flex flex-col gap-3 rounded-2xl border p-4">
            <dl className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Meta do percurso</dt>
                <dd className="font-semibold">Chegar ao continente</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Resultado registrado</dt>
                <dd className="font-semibold">{resultado}</dd>
              </div>
            </dl>
            {trechosConcluidos !== null && (
              <div className="flex flex-col gap-1.5">
                <p className="font-medium">{trechosConcluidos} de {trechosPlanejados} trechos concluídos</p>
                <div aria-hidden="true" className="flex gap-2">
                  {Array.from({ length: trechosPlanejados }, (_, i) => (
                    <span key={i} className={`h-2 flex-1 rounded-full border ${i < trechosConcluidos ? 'border-accent bg-accent' : 'border-border bg-secondary'}`} />
                  ))}
                </div>
              </div>
            )}
            {motivo
              ? <p className="leading-relaxed text-pretty">{motivo}</p>
              : <p className="text-muted-foreground">Não há detalhes adicionais disponíveis nesta leitura.</p>}
          </section>
          <div className="relative h-40 overflow-hidden rounded-2xl">
            <Image
              src={asset(outcome?.kind === 'interrompida' ? '/images/mar.webp' : '/images/farol.webp')}
              alt=""
              fill
              className="object-cover"
              sizes="(max-width: 448px) 100vw, 448px"
            />
          </div>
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
          <section className="bg-card flex flex-col gap-2 rounded-2xl border p-4" aria-labelledby="ending-reflect-title">
            <h2 id="ending-reflect-title" className="font-heading text-lg font-semibold">Para pensar em particular</h2>
            <p className="leading-relaxed text-pretty">
              O que pesou para você? Volte ao Diário ou reflita em silêncio. Não é preciso responder à turma.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" className="min-h-11" onClick={() => abrirEvidencia('diario')}>Abrir Diário</Button>
              <Button variant="secondary" className="min-h-11" onClick={() => abrirEvidencia('reflexao')}>Reflexão pessoal</Button>
            </div>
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
          <EndingDiary refletir={(id) => { caderno.selecionar(id); abrirEvidencia('reflexao') }} />
        </TabsContent>
        <TabsContent value="bussola">
          {caderno.aberta ? <><SinteseDoBarco aviso={avisoSintese} /><EndingCompass /></> : <AntesDaBussola caderno={caderno} navegar={abrirEvidencia} />}
        </TabsContent>
        <TabsContent value="reflexao">
          <EndingReflection caderno={caderno} navegar={abrirEvidencia} />
        </TabsContent>
      </Tabs>
    </main>
  )
}
