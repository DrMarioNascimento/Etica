import { LENSES } from '@/lib/engine/data'
import type { Reading } from '@/lib/engine/compass'

export interface RadarSeries {
  key: string
  readings: Reading[]
  tone: 'primary' | 'accent'
}

const CX = 160
const CY = 122
const R = 74
const N = LENSES.length
const ANGLES = LENSES.map((_, i) => -90 + (360 / N) * i)
const MIN = 0.12
const PLACEHOLDER = 0.3

function point(i: number, v: number, r = R) {
  const a = (ANGLES[i] * Math.PI) / 180
  return { x: CX + Math.cos(a) * r * v, y: CY + Math.sin(a) * r * v }
}

function radiusFor(value: number | null) {
  return value === null ? PLACEHOLDER : MIN + (1 - MIN) * value
}

const STROKE = { primary: 'var(--primary)', accent: 'var(--accent)' }

export function Radar({ series, labels = false, label }: { series: RadarSeries[]; labels?: boolean; label: string }) {
  const rings = [0.25, 0.5, 0.75, 1]
  return (
    <svg viewBox="0 0 320 252" role="img" aria-label={label} className="mx-auto w-full max-w-[340px]">
      {rings.map((k) => (
        <polygon
          key={k}
          points={ANGLES.map((_, i) => {
            const p = point(i, k)
            return `${p.x},${p.y}`
          }).join(' ')}
          fill="none"
          stroke="var(--border)"
          strokeWidth={1}
        />
      ))}
      {ANGLES.map((_, i) => {
        const p = point(i, 1)
        return <line key={i} x1={CX} y1={CY} x2={p.x} y2={p.y} stroke="var(--border)" strokeWidth={1} />
      })}
      {series.map((sr) => {
        const pts = sr.readings.map((r, i) => point(i, radiusFor(r.value)))
        return (
          <g key={sr.key}>
            <polygon
              points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
              fill={STROKE[sr.tone]}
              fillOpacity={0.18}
              stroke={STROKE[sr.tone]}
              strokeWidth={2}
              strokeLinejoin="round"
            />
            {sr.readings.map((r, i) => (
              <circle
                key={r.axis}
                cx={pts[i].x}
                cy={pts[i].y}
                r={r.value === null ? 4 : 4.5}
                fill={r.value === null ? 'var(--background)' : STROKE[sr.tone]}
                stroke={STROKE[sr.tone]}
                strokeWidth={2}
                strokeDasharray={r.value === null ? '2 2' : undefined}
              />
            ))}
          </g>
        )
      })}
      {labels &&
        LENSES.map((ax, i) => {
          const p = point(i, 1, R + 16)
          const cos = Math.cos((ANGLES[i] * Math.PI) / 180)
          const anchor = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end'
          const sin = Math.sin((ANGLES[i] * Math.PI) / 180)
          return (
            <text
              key={ax.id}
              x={p.x}
              y={p.y + (sin < -0.5 ? -2 : sin > 0.5 ? 10 : 4)}
              textAnchor={anchor}
              className="fill-foreground text-[11px]"
            >
              {ax.label}
            </text>
          )
        })}
    </svg>
  )
}
