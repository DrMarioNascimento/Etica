import { cn } from '@/lib/utils'
import { CHARS } from '@/lib/engine/data'
import type { CharId } from '@/lib/engine/types'

type Tone = 'energy' | 'water' | 'food' | 'hull' | 'danger'

const TONE: Record<Tone, string> = {
  energy: 'bg-primary',
  water: 'bg-water',
  food: 'bg-accent',
  hull: 'bg-foreground/70',
  danger: 'bg-destructive',
}

export function Meter({
  label,
  value,
  tone,
  compact = false,
}: {
  label: string
  value: number
  tone: Tone
  compact?: boolean
}) {
  const pct = Math.max(0, Math.min(100, value))
  const reading = Math.round(pct)
  return (
    <span className="flex items-center gap-2">
      <span className={cn('text-muted-foreground shrink-0', compact ? 'w-14 text-xs' : 'w-24 text-sm')}>{label}</span>
      <span
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={reading}
        className="bg-muted h-2 min-w-0 flex-1 overflow-hidden rounded-full"
      >
        <span
          className={cn('block h-full rounded-full transition-all duration-500', TONE[tone])}
          style={{ width: `${pct}%` }}
        />
      </span>
      <span aria-hidden="true" className={cn('text-muted-foreground shrink-0 text-right tabular-nums', compact ? 'w-6 text-xs' : 'w-7 text-sm')}>{reading}</span>
    </span>
  )
}

export function Avatar({ id, size = 'md' }: { id: CharId; size?: 'sm' | 'md' | 'lg' }) {
  const dims = size === 'lg' ? 'size-14 text-2xl' : size === 'sm' ? 'size-8 text-sm' : 'size-11 text-lg'
  return (
    <span
      aria-hidden="true"
      className={cn(
        'font-heading flex shrink-0 items-center justify-center rounded-full border border-white/60 bg-[linear-gradient(180deg,#f3ead2,#ddd0ac)] font-semibold text-[#2a2418] shadow-[inset_0_1px_0_#ffffffcc,0_3px_0_#8a7a52,0_5px_8px_#0006]',
        dims,
      )}
    >
      {CHARS[id].name[0]}
    </span>
  )
}
