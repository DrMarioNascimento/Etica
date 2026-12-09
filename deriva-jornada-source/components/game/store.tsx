'use client'

import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react'
import { reducer, type Action } from '@/lib/engine/reducer'
import { newGame } from '@/lib/engine/sim'
import { atualizarNomesRegistrados } from '@/lib/engine/nomes'
import type { CharId, GameState } from '@/lib/engine/types'

const SAVE_KEY = 'deriva:partida:v2'

export interface GameContextValue {
  state: GameState
  dispatch: Dispatch<Action>
  saved: GameState | null
  clearSave: () => void
}

export const GameContext = createContext<GameContextValue | null>(null)

/** Quem está olhando a tela. No solo e no aparelho do capitão é o capitão: vê e usa os controles de comando. */
export const PapelContext = createContext<{ capitao: boolean; meu?: CharId | null }>({ capitao: true })
export const useSouCapitao = () => useContext(PapelContext).capitao
/** Personagem de quem olha a tela (só na tripulação). */
export const useMeuChar = () => useContext(PapelContext).meu

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, newGame)
  const [saved, setSaved] = useState<GameState | null>(null)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as GameState
      if (parsed?.phase && parsed.phase !== 'intro') setSaved(atualizarNomesRegistrados(parsed))
    } catch {
      window.localStorage.removeItem(SAVE_KEY)
    }
  }, [])

  useEffect(() => {
    if (state.phase === 'intro') return
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(state))
    } catch {
      // sem espaço ou armazenamento bloqueado: a partida segue sem salvar
    }
  }, [state])

  const clearSave = () => {
    window.localStorage.removeItem(SAVE_KEY)
    setSaved(null)
  }

  return <GameContext.Provider value={{ state, dispatch, saved, clearSave }}>{children}</GameContext.Provider>
}

export function useGame() {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame precisa estar dentro de GameProvider')
  return ctx
}
