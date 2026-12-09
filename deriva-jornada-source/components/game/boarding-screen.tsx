'use client'

import { LeiturasDoBarco } from '@/components/sala/rodada-painel'

import { Minus, Plus, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CAPACITY, cargoMultiplier, cargoWeight, clockLabel, routeLengths, tideAt } from '@/lib/engine/rules'
import { FUNCTION_LABEL, cargoRequests, medianLoad } from '@/lib/engine/sim'
import { nameOf } from '@/lib/engine/sim'
import type { Supplies } from '@/lib/engine/types'
import { Hud } from './hud'
import { useAba } from './nav-abas'
import { PainelOutras } from './painel-abas'
import { GameIcon } from './game-icon'
import { useGame } from './store'

const ROWS: {
  kind: keyof Supplies
  label: string
  weight: number
  icon: React.ReactNode
}[] = [
  {
    kind: 'water',
    label: 'Água',
    weight: 1,
    icon: <GameIcon name="cantil" size={36} />,
  },
  {
    kind: 'food',
    label: 'Rações',
    weight: 1,
    icon: <GameIcon name="coco" size={36} />,
  },
  {
    kind: 'wood',
    label: 'Madeira',
    weight: 2,
    icon: <GameIcon name="madeira" size={36} />,
  },
]

export function BoardingScreen() {
  const { state, dispatch } = useGame()
  const { aba } = useAba()
  const weight = cargoWeight(state.load)
  const mult = cargoMultiplier(weight)
  const blocked = mult === null
  const requests = cargoRequests(state)
  const tide = tideAt(state.hour, state.leg, state)
  const speed = (3 / (mult ?? 1.25)) * tide.factor
  const eta = (len: number) => Math.ceil(len / speed)
  const rl = routeLengths(state)
  const [rotA, lenA, rotB, lenB] = state.leg === 2 ? ['Canal', rl.canal, 'Rota aberta', rl.aberta] : ['Recifes', rl.recifes, 'Externa', rl.externa]
  const pct = Math.min(100, (weight / 40) * 100)
  const tone = weight <= 20 ? 'bg-primary' : weight <= 25 ? 'bg-accent' : 'bg-destructive'

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <Hud title="Conferência de carga" subtitle={`${clockLabel(state.hour)} · ${tide.label}`} />
      <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-40">
        {aba !== 'local' ? (
          <PainelOutras aba={aba} />
        ) : (
          <>
        <section className="bg-card flex flex-col gap-3 rounded-2xl border p-4" aria-label="Peso da carga">
          <div className="flex items-end justify-between">
            <h2 className="font-heading flex items-center gap-3 text-lg font-semibold">
              <GameIcon name="bote-carregado" size={56} />
              Carga do barco
            </h2>
            <p className="text-sm tabular-nums">
              <strong className="font-heading text-2xl">{weight}</strong>
              <span className="text-muted-foreground"> / {CAPACITY}</span>
            </p>
          </div>
          <div
            className="bg-muted relative h-3 overflow-hidden rounded-full"
            role="progressbar"
            aria-label="Peso da carga"
            aria-valuemin={0}
            aria-valuemax={CAPACITY}
            aria-valuenow={weight}
          >
            <div className={`h-full rounded-full transition-all ${tone}`} style={{ width: `${pct}%` }} />
            <span className="bg-background absolute inset-y-0 w-0.5" style={{ left: `${(20 / 40) * 100}%` }} />
            <span className="bg-background absolute inset-y-0 w-0.5" style={{ left: `${(25 / 40) * 100}%` }} />
            <span className="bg-background absolute inset-y-0 w-0.5" style={{ left: `${(30 / 40) * 100}%` }} />
          </div>
          <p className={`text-sm leading-snug ${blocked ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
            {blocked
              ? 'Acima de 30 o embarque é bloqueado. Deixe algo na praia.'
              : weight <= 20
                ? 'Até 20: o barco mantém a velocidade base.'
                : weight <= 25
                  ? 'De 21 a 25: o barco fica 10% mais lento.'
                  : 'De 26 a 30: o barco fica 25% mais lento.'}
          </p>
        </section>

        <LeiturasDoBarco />
        <section className="bg-card flex flex-col gap-3 rounded-2xl border p-4" aria-label="Pedidos da tripulação">
          <h2 className="font-heading flex items-center gap-3 text-lg font-semibold">
            <GameIcon name="pergaminho" size={44} />
            Pedidos da tripulação
          </h2>
          <p className="text-muted-foreground text-sm leading-snug text-pretty">
            Cada pessoa pediu o que quer levar. A carga final é sua. Você pode usar a mediana dos pedidos, cortada
            em {CAPACITY}.
          </p>
          <ul className="flex flex-col gap-2">
            {requests.map((r) => (
              <li key={r.fn} className="bg-secondary flex items-center justify-between gap-3 rounded-xl p-3 text-sm">
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">
                    {nameOf(r.who)} · {FUNCTION_LABEL[r.fn]}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    Água potável: {r.load.water} · Rações: {r.load.food} · Madeira: {r.load.wood} · Peso:{' '}
                    {cargoWeight(r.load)}
                  </span>
                </span>
                <Button
                  variant="outline"
                  className="h-11 shrink-0"
                  onClick={() => dispatch({ type: 'SET_LOAD_ALL', load: r.load })}
                >
                  Usar
                </Button>
              </li>
            ))}
          </ul>
          <Button
            variant="outline"
            className="h-11"
            onClick={() => dispatch({ type: 'SET_LOAD_ALL', load: medianLoad(state) })}
          >
            Usar a mediana dos pedidos
          </Button>
        </section>

        <ul className="flex flex-col gap-2">
          {ROWS.map((r) => (
            <li key={r.kind} className="bg-card flex items-center gap-3 rounded-2xl border p-3">
              <span className="text-primary" aria-hidden="true">
                {r.icon}
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="font-medium">{r.label}</span>
                <span className="text-muted-foreground text-xs">
                  peso {r.weight} cada · na praia: {state.supplies[r.kind]}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="secondary"
                  size="icon"
                  className="size-11"
                  disabled={state.load[r.kind] <= 0}
                  onClick={() =>
                    dispatch({
                      type: 'SET_LOAD',
                      kind: r.kind,
                      value: state.load[r.kind] - 1,
                    })
                  }
                >
                  <Minus aria-hidden="true" />
                  <span className="sr-only">Levar menos {r.label}</span>
                </Button>
                <span className="w-8 text-center text-lg font-semibold tabular-nums" aria-live="polite">
                  {state.load[r.kind]}
                </span>
                <Button
                  variant="secondary"
                  size="icon"
                  className="size-11"
                  disabled={state.load[r.kind] >= state.supplies[r.kind]}
                  onClick={() =>
                    dispatch({
                      type: 'SET_LOAD',
                      kind: r.kind,
                      value: state.load[r.kind] + 1,
                    })
                  }
                >
                  <Plus aria-hidden="true" />
                  <span className="sr-only">Levar mais {r.label}</span>
                </Button>
              </div>
            </li>
          ))}
        </ul>

        <section className="bg-card flex flex-col gap-2 rounded-2xl border p-4" aria-label="Previsão">
          <h2 className="font-heading text-lg font-semibold">Previsão</h2>
          <p className="text-muted-foreground text-sm leading-snug">
            Estimativas com remo constante e quem rema com energia alta. Intervalos, não promessas.
          </p>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div className="bg-secondary rounded-xl p-3">
              <dt className="text-muted-foreground text-xs">{rotA} ({lenA} un.)</dt>
              <dd className="font-heading text-lg font-semibold">
                {eta(lenA) - 1} a {eta(lenA) + 1} h
              </dd>
            </div>
            <div className="bg-secondary rounded-xl p-3">
              <dt className="text-muted-foreground text-xs">{rotB} ({lenB} un.)</dt>
              <dd className="font-heading text-lg font-semibold">
                {eta(lenB) - 1} a {eta(lenB) + 1} h
              </dd>
            </div>
          </dl>
          <p className="text-muted-foreground text-xs">
            Casco {state.hull}. Tarefas em curso já foram interrompidas e a tripulação voltou ao barco.
          </p>
        </section>
          </>
        )}
      </main>

      <div className="from-background via-background/95 fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t to-transparent pt-6">
        <div className="mx-auto flex w-full max-w-md flex-col gap-2 px-4 pb-5">
          <Button className="h-12 text-base" disabled={blocked} onClick={() => dispatch({ type: 'DEPART' })}>
            <GameIcon name="ancora" size={28} className="h-6 w-auto" />
            Zarpar às {clockLabel(state.hour)}
          </Button>
          <Button variant="secondary" className="h-12 text-base" onClick={() => dispatch({ type: 'BACK_TO_ISLAND' })}>
            <Undo2 aria-hidden="true" />
            Voltar à ilha
          </Button>
        </div>
      </div>
    </div>
  )
}
