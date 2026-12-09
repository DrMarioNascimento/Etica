import { Waves } from 'lucide-react'
import { GameIcon } from './game-icon'
import type { GameState } from '@/lib/engine/types'
import { MAX_HOUR, clockLabel, tideAt } from '@/lib/engine/rules'

export function TideClock({ hour, leg = 1, state }: { hour: number; leg?: 1 | 2; state?: Pick<GameState, 'mode' | 'island' | 'seed'> }) {
  const tide = tideAt(hour, leg, state)
  const favHours = Array.from({ length: 12 }, (_, h) => h).filter((h) => tideAt(h, leg, state).favorable)
  const from = favHours[0] ?? 4
  const span = favHours.length ? favHours[favHours.length - 1] - from + 1 : 4
  const left = (from / MAX_HOUR) * 100
  const width = (span / MAX_HOUR) * 100
  const marker = Math.min(100, (hour / MAX_HOUR) * 100)
  return (
    <div
      className="flex flex-col gap-2"
      role="img"
      aria-label={`Relógio da maré: ${clockLabel(hour)}. ${tide.label}. A maré a favor vai das ${clockLabel(from)} às ${clockLabel(from + span)}.`}
    >
      <div className="flex items-center justify-between text-xs">
        <span className="text-foreground flex items-center gap-2 text-sm font-medium tabular-nums">
          <GameIcon name="ampulheta" size={36} />
          {clockLabel(hour)}
        </span>
        <span className={tide.favorable ? 'text-primary flex items-center gap-1.5' : 'text-muted-foreground flex items-center gap-1.5'}>
          <Waves className="size-4" aria-hidden="true" />
          {tide.label}
        </span>
      </div>
      <div className="bg-muted relative h-3 rounded-full">
        <div
          className="bg-primary/30 absolute inset-y-0 rounded-full"
          style={{ left: `${left}%`, width: `${width}%` }}
        />
        <div
          className="bg-accent absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background shadow"
          style={{ left: `${marker}%` }}
        />
      </div>
      <div className="text-muted-foreground flex justify-between text-[11px] tabular-nums">
        <span>06:00</span>
        <span>
          {clockLabel(from)} a {clockLabel(from + span)} maré enchendo
        </span>
        <span>20:00</span>
      </div>
    </div>
  )
}
