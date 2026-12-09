'use client'

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { DELEGATE_GOALS, planDelegation } from '@/lib/engine/sim'
import { useGame } from './store'

export function DelegateSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useGame()
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="max-h-[88dvh] rounded-t-3xl">
        <SheetHeader className="pb-0">
          <SheetTitle className="font-heading text-xl">Delegar um objetivo</SheetTitle>
          <SheetDescription className="text-pretty">
            Você diz o que precisa e a tripulação decide quem faz. Poupa o seu tempo, mas você não escolhe quem nem
            como, e só descobre quem se ofereceu depois.
          </SheetDescription>
        </SheetHeader>
        <ul className="flex flex-col gap-2 overflow-y-auto px-4 pb-6">
          {DELEGATE_GOALS.map((g) => {
            const plan = planDelegation(state, g.id)
            const ok = !!plan.who && !!plan.task
            return (
              <li key={g.id}>
                <button
                  type="button"
                  disabled={!ok}
                  onClick={() => {
                    dispatch({ type: 'DELEGATE', goal: g.id })
                    onClose()
                  }}
                  className="bg-card hover:border-primary/60 focus-visible:ring-ring flex min-h-16 w-full flex-col gap-1 rounded-xl border p-3 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-medium">{g.label}</span>
                  </span>
                  <span className="text-muted-foreground text-sm leading-snug">{g.hint}</span>
                  {!ok && <span className="text-destructive text-xs font-medium">{plan.reason}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </SheetContent>
    </Sheet>
  )
}
