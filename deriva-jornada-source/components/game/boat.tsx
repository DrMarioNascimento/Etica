import { cn } from '@/lib/utils'
import { GameIcon } from './game-icon'

interface BoatProps {
  className?: string
  /** 0 a 1: quanto o casco já afundou pela água embarcada. */
  sink?: number
  /** Mostra a rachadura quando há fissura aberta. */
  cracked?: boolean
  label?: string
  style?: React.CSSProperties
}

/** Barco em 3D (mesmo padrão dos demais ícones); a fissura aparece como selo sobre o casco. */
export function Boat({ className, sink = 0, cracked = false, label, style }: BoatProps) {
  return (
    <span
      style={style}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn('relative inline-block', className)}
    >
      <span
        className="block"
        style={{ transform: `translateY(${sink * 14}px)`, transition: 'transform 700ms ease' }}
      >
        <GameIcon name="bote-remos" size={320} className="h-auto w-full drop-shadow-[0_12px_14px_rgba(0,0,0,0.5)]" />
        {cracked && (
          <GameIcon name="ev-fissura" size={96} className="absolute right-[8%] bottom-[8%] h-auto w-[34%]" />
        )}
      </span>
    </span>
  )
}
