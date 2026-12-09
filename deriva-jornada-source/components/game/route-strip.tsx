'use client'

import { ISLANDS, isFinalCrossing, pointsOf, stopOf } from '@/lib/engine/rules'
import { GameIcon } from './game-icon'
import type { IconName } from './game-icon'
import { useGame, useMeuChar } from './store'
import { verAvanco } from '@/lib/engine/visao'

/** Faixa do trajeto inteiro: Recomeço, as ilhas do meio e o continente, com o barco onde a tripulação está. */
export function RouteStrip() {
  const { state } = useGame()
  const n = pointsOf(state)
  const stop = stopOf(state)
  const ilhas = state.route ?? []
  // As ilhas do meio só aparecem quando a tripulação chega perto: a visitada, a atual e o próximo destino.
  const pontos = [
    { nome: 'Recomeço', icon: 'cabana-ilha' as IconName },
    ...ilhas.slice(0, n - 2).map((id, i) => (i + 2 <= stop + 1 ? { nome: ISLANDS[id].short, icon: ISLANDS[id].icon as IconName } : { nome: '?', icon: 'ilhota' as IconName })),
    { nome: 'Continente', icon: 'ilhota' as IconName },
  ]
  const c = state.crossing
  const andando = state.phase === 'crossing' && !!c
  const meu = useMeuChar()
  const frac = andando && verAvanco(state, meu) && c!.routeLength ? Math.min(1, c!.distance / c!.routeLength) : 0
  const pos = ((stop - 1 + frac) / (n - 1)) * 100
  const aria = `Trajeto: ${pontos.map((p) => (p.nome === '?' ? 'ilha ainda desconhecida' : p.nome)).join(', ')}. ${andando ? `Em travessia${isFinalCrossing(state) ? ' final' : ''}.` : `Parada ${stop} de ${n}.`}`

  return (
    <div className="bg-card relative rounded-2xl border px-3 pt-3 pb-3" role="img" aria-label={aria}>
      <ol className="flex justify-between">
        {pontos.map((p, i) => (
          <li key={i} className={`flex w-14 flex-col items-center gap-0.5 text-center ${i + 1 <= stop && !(andando && i + 1 === stop && false) ? '' : 'opacity-60'}`}>
            <span className={`text-[10px] leading-tight ${i + 1 === stop && !andando ? 'text-foreground font-semibold' : 'text-muted-foreground'}`}>{p.nome}</span>
            <GameIcon name={p.icon} size={30} />
          </li>
        ))}
      </ol>
      <div className="relative mx-7 mt-8 h-1">
        <div className="bg-border absolute inset-x-0 top-0 h-1 rounded-full" />
        <div className="bg-primary absolute top-0 left-0 h-1 rounded-full transition-all duration-700" style={{ width: `${pos}%` }} />
        <div className="absolute -top-[26px] -translate-x-1/2 transition-all duration-700" style={{ left: `${pos}%` }}>
          <GameIcon name="barco-vela" size={28} />
        </div>
      </div>
    </div>
  )
}
