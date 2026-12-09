'use client'

import { useState } from 'react'
import { Info } from 'lucide-react'
import { NavAbas } from './nav-abas'
import { ManualSheet } from './manual-sheet'
import { useGame } from './store'

export function Hud({ title, subtitle }: { title: string; subtitle: string }) {
  const { state } = useGame()
  const [manual, setManual] = useState(false)
  return (
    <header className="bg-background/90 sticky top-0 z-30 border-b backdrop-blur">
      <div className="flex items-center justify-between gap-3 px-4 pt-2.5 pb-1">
        <div className="min-w-0">
          <h1 className={state.mode === 'grupo' ? "font-heading text-lg leading-tight font-semibold [overflow-wrap:anywhere]" : "font-heading truncate text-lg leading-tight font-semibold"}>{title}</h1>
          <p className={state.mode === 'grupo' ? "text-muted-foreground text-xs leading-snug text-pretty" : "text-muted-foreground truncate text-xs"}>{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setManual(true)}
          aria-label="Abrir o manual"
          className="text-foreground focus-visible:ring-ring flex size-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[linear-gradient(180deg,#415a77,#33475f)] shadow-[inset_0_1px_0_#ffffff44,0_3px_0_#060e18,0_6px_10px_#0006] transition-all active:translate-y-[2px] active:shadow-[inset_0_2px_4px_#0005,0_1px_0_#060e18] focus-visible:ring-2 focus-visible:outline-none"
        >
          <Info className="size-5" aria-hidden="true" />
        </button>
      </div>
      <NavAbas />
      <ManualSheet open={manual} onClose={() => setManual(false)} sala={state.mode === 'grupo'} />
    </header>
  )
}
