'use client'

import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CHARS, CHAR_ORDER } from '@/lib/engine/data'
import type { CharId, GameState } from '@/lib/engine/types'
import { Avatar, Meter } from './primitives'

export function TargetPicker({
  state,
  prompt,
  count,
  exclude,
  onConfirm,
  onBack,
}: {
  state: GameState
  prompt: string
  count: number
  exclude: CharId[]
  onConfirm: (targets: CharId[]) => void
  onBack: () => void
}) {
  const [picked, setPicked] = useState<CharId[]>([])
  const candidates = CHAR_ORDER.filter((id) => !exclude.includes(id) && !state.crew[id].incapacitated)

  const toggle = (id: CharId) =>
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < count ? [...prev, id] : prev))

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-heading text-lg font-semibold">{prompt}</p>
        <span className="text-muted-foreground text-sm tabular-nums">
          {picked.length} de {count}
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {candidates.map((id) => {
          const c = state.crew[id]
          const active = picked.includes(id)
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => toggle(id)}
                className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${active ? 'border-primary bg-primary/15' : 'bg-card hover:border-primary/60'}`}
              >
                <Avatar id={id} size="sm" />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-medium">{CHARS[id].name}</span>
                  <Meter label="Energia" value={c.energy} tone="energy" />
                  <Meter label="Hidratação" value={c.hydration} tone="water" />
                  <Meter label="Alimentação" value={c.food} tone="food" />
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="flex gap-2">
        <Button variant="outline" className="h-12" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          Voltar
        </Button>
        <Button className="h-12 flex-1 text-base" disabled={picked.length !== count} onClick={() => onConfirm(picked)}>
          Confirmar
        </Button>
      </div>
    </div>
  )
}
