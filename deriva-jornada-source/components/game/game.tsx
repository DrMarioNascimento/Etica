'use client'

import { useEffect } from 'react'
import { BoardingScreen } from './boarding-screen'
import { CaptainScreen } from './captain-screen'
import { CrossingScreen } from './crossing-screen'
import { EndingScreen } from './ending-screen'
import { IntroScreen } from './intro-screen'
import { IslandScreen } from './island-screen'
import { OpportunitySheet } from './opportunity-sheet'
import { GameProvider, useGame } from './store'
import { AbaProvider } from './nav-abas'
import { SummaryScreen } from './summary-screen'

export function Screen() {
  const { state } = useGame()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [state.phase])
  switch (state.phase) {
    case 'intro':
      return <IntroScreen />
    case 'captain':
      return <CaptainScreen />
    case 'island':
      return <IslandScreen />
    case 'boarding':
      return <BoardingScreen />
    case 'summary':
      return <SummaryScreen />
    case 'crossing':
      return <CrossingScreen />
    case 'ending':
      return <EndingScreen />
  }
}

export function Game() {
  return (
    <GameProvider>
      <AbaProvider>
        <Screen />
        <OpportunitySheet />
      </AbaProvider>
    </GameProvider>
  )
}
