'use client'

import { Clock } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { CHARS, TASKS, TASK_ORDER } from '@/lib/engine/data'
import { canAssign } from '@/lib/engine/sim'
import type { CharId } from '@/lib/engine/types'
import { GameIcon, TASK_ICON } from './game-icon'
import { useGame } from './store'

export function TaskSheet({ who, onClose }: { who: CharId | null; onClose: () => void }) {
  const { state, dispatch } = useGame()
  return (
    <Sheet open={who !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" className="max-h-[88dvh] rounded-t-3xl">
        {who && (
          <>
            <SheetHeader className="pb-0">
              <SheetTitle className="font-heading text-xl">Tarefa para {CHARS[who].name}</SheetTitle>
              <SheetDescription>As tarefas correm em paralelo no relógio da ilha.</SheetDescription>
            </SheetHeader>
            <ul className="flex flex-col gap-2 overflow-y-auto px-4 pb-6">
              {TASK_ORDER.map((tid) => {
                const def = TASKS[tid]
                const check = canAssign(state, who, tid)
                return (
                  <li key={tid}>
                    <button
                      type="button"
                      disabled={!check.ok}
                      onClick={() => {
                        dispatch({ type: 'ASSIGN', id: who, task: tid })
                        onClose()
                      }}
                      className="bg-card hover:border-primary/60 focus-visible:ring-ring flex min-h-16 w-full flex-col gap-1 rounded-xl border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-45"
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-3 font-medium">
                          <GameIcon name={TASK_ICON[tid]} size={44} />
                          {def.label}
                        </span>
                        <span className="text-muted-foreground flex items-center gap-1 text-xs tabular-nums">
                          <Clock className="size-3.5" aria-hidden="true" />
                          {def.hours} h
                        </span>
                      </span>
                      <span className="text-muted-foreground text-sm leading-snug">{def.desc}</span>
                      <span className="text-muted-foreground text-xs">
                        {def.station}
                        {def.energy < 0 ? ` · energia ${def.energy}` : ` · energia +${def.energy}`}
                        {def.hydration ? ` · água -${def.hydration}` : ''}
                      </span>
                      {!check.ok && <span className="text-destructive text-xs font-medium">{check.reason}</span>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
