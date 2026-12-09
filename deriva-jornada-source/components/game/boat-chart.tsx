import { GameIcon } from './game-icon'
import { marola } from './ondas'
import { Boat } from './boat'

interface BoatChartProps {
  place: string
  hull: number
  water: number
  cracked: boolean
}

function Compass() {
  return <GameIcon name="bussola" size={56} className="h-auto w-12 drop-shadow-[0_6px_8px_rgba(0,0,0,0.5)]" />
}

export function BoatChart({ place, hull, water, cracked }: BoatChartProps) {
  const sink = Math.min(1, water / 100)
  return (
    <section
      aria-label="Visão do barco"
      className="border-border bg-card relative isolate h-64 overflow-hidden rounded-2xl border"
    >
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
        aria-hidden="true"
      />
      <div className="bg-primary/15 absolute top-1/2 left-1/2 size-56 -translate-x-1/2 -translate-y-1/2 rounded-full" aria-hidden="true" />
      <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
        <g fill="none" stroke="var(--primary)" strokeLinecap="round" strokeWidth={1.6}>
          <path d={marola(-6, 196, 44, 5, 10)} strokeOpacity={0.3} />
          <path d={marola(-28, 214, 52, 6, 9)} strokeOpacity={0.24} />
          <path d={marola(-10, 232, 60, 7, 8)} strokeOpacity={0.2} />
          <path d={marola(150, 52, 30, 3.4, 9)} strokeOpacity={0.2} />
          <path d={marola(-16, 66, 26, 3, 6)} strokeOpacity={0.16} />
        </g>
      </svg>

      <Boat
        className="absolute top-1/2 left-1/2 w-60 -translate-x-1/2 -translate-y-[55%] animate-drift"
        sink={sink}
        cracked={cracked}
        label={`Barco com casco em ${hull} de 100 e ${water} de água embarcada${cracked ? ', com fissura aberta' : ''}.`}
      />

      <p className="text-muted-foreground absolute top-3 left-4 text-xs font-medium tracking-[0.18em] uppercase">
        {place}
      </p>
      <p className="text-accent absolute bottom-3 left-4 text-xs font-medium tracking-[0.18em] uppercase">
        Casco de madeira · {hull}
      </p>
      <div className="absolute right-3 bottom-3">
        <Compass />
      </div>
    </section>
  )
}
