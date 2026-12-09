'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { GameIcon, type IconName } from './game-icon'
import { useGame, useMeuChar } from './store'
import { verBarras, verCasco, verEstoque } from '@/lib/engine/visao'

export type Aba = 'local' | 'gente' | 'estoque' | 'barco' | 'diario'

interface AbaCtx {
  aba: Aba
  setAba: (a: Aba) => void
}

const AbaContext = createContext<AbaCtx>({ aba: 'local', setAba: () => undefined })

export const useAba = () => useContext(AbaContext)

/** Guarda qual aba do topo está aberta; volta para a primeira quando a fase muda. */
export function AbaProvider({ children }: { children: ReactNode }) {
  const { state } = useGame()
  const [aba, setAba] = useState<Aba>('local')
  useEffect(() => setAba('local'), [state.phase])
  return <AbaContext.Provider value={{ aba, setAba }}>{children}</AbaContext.Provider>
}

/** A primeira aba muda com o momento: Ilha, Viagem, Embarque ou Resumo. */
function primeira(fase: string): { nome: string; icone: IconName } {
  if (fase === 'crossing') return { nome: 'Viagem', icone: 'barco-vela' }
  if (fase === 'boarding') return { nome: 'Embarque', icone: 'bote-carregado' }
  if (fase === 'summary') return { nome: 'Resumo', icone: 'bussola' }
  return { nome: 'Ilha', icone: 'ilha-palmeiras' }
}

/** Sinais de atenção: um ponto vermelho no botão quando algo está crítico. */
export function useAlertas(): Record<Aba, boolean> {
  const { state } = useGame()
  const meu = useMeuChar()
  const c = state.crossing
  const gente = false && Object.values(state.crew)
    .filter((p) => verBarras(state, p.id, meu))
    .some(
    (p) => p.incapacitated || p.energy < 25 || p.hydration < 25 || p.food < 25 || p.tension > 75,
  )
  /** Na tripulação o alerta de estoque e de barco só aparece para quem enxerga esses números. */
  const estoque = verEstoque(state, meu) && (state.supplies.water <= 0 || state.supplies.food <= 0)
  const barco = verCasco(state, meu) && (state.hull < 20 || (state.phase === 'crossing' && !!c && (c.water >= 60 || (c.fissure && c.fissureSeen))))
  return { local: false, gente, estoque, barco, diario: false }
}

export function NavAbas() {
  const { state } = useGame()
  const { aba, setAba } = useAba()
  const alertas = useAlertas()
  const p = primeira(state.phase)
  const botoes: { id: Aba; nome: string; icone: IconName }[] = [
    { id: 'local', nome: p.nome, icone: p.icone },
    { id: 'gente', nome: 'Gente', icone: 'pessoas-pegadas' },
    { id: 'estoque', nome: 'Estoque', icone: 'estoque-mantimentos' },
    { id: 'barco', nome: 'Barco', icone: 'barco-remos-novo' },
    { id: 'diario', nome: 'Diário', icone: 'pergaminho' },
  ]
  return (
    <nav aria-label="Seções do jogo" className={cn("grid grid-cols-5 pt-1 pb-2.5", state.mode === 'grupo' ? "gap-1 px-2 sm:gap-1.5 sm:px-3" : "gap-1.5 px-3")}>
      {botoes.map((b) => {
        const ativo = aba === b.id
        return (
          <button
            key={b.id}
            type="button"
            onClick={() => setAba(b.id)}
            aria-pressed={ativo}
            aria-label={alertas[b.id] ? `${b.nome}, atenção` : b.nome}
            className={cn(
              'relative flex h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border text-[12px] leading-none font-medium transition-all active:translate-y-[2px]',
              state.mode === 'grupo' && 'text-[clamp(10px,3.2vw,12px)]',
              ativo
                ? 'border-[#fff8]/60 bg-[linear-gradient(180deg,#d8c79b,#bba878)] text-[#2a2418] shadow-[inset_0_1px_0_#ffffff88,0_3px_0_#6e5f3c,0_5px_8px_#0006]'
                : 'border-white/50 bg-[linear-gradient(180deg,#f3ead2,#ddd0ac)] text-[#2a2418] shadow-[inset_0_1px_0_#ffffffcc,0_3px_0_#8a7a52,0_5px_8px_#0005]',
            )}
          >
            <GameIcon name={b.icone} size={28} className="h-7 w-7" />
            <span className={state.mode === 'grupo' ? "max-w-full whitespace-nowrap" : "max-w-full truncate px-0.5"}>{b.nome}</span>
            {alertas[b.id] && !ativo && (
              <span aria-hidden="true" className="bg-destructive absolute top-1 right-1 size-2.5 rounded-full ring-2 ring-[#ddd0ac]" />
            )}
          </button>
        )
      })}
    </nav>
  )
}

