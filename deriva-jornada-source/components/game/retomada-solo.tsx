'use client'

import { momentosDoSolo } from '@/lib/engine/retomada-solo'
import { useGame } from './store'

export function RetomadaSolo({ etapa = false }: { etapa?: boolean }) {
  const { state } = useGame()
  const momentos = momentosDoSolo(state, etapa)
  if (!momentos.length) return null
  return (
    <details className="bg-card rounded-2xl border p-4">
      <summary className="min-h-11 cursor-pointer py-2 font-heading font-semibold">
        {etapa ? 'Uma decisão desta etapa' : 'Decisões e consequências da jornada'}
      </summary>
      <ol className="space-y-3">
        {momentos.map(({ parada, etapa, decisao: d }) => (
          <li key={d.id} className="bg-secondary space-y-2 rounded-xl p-3 text-sm leading-relaxed">
            <header>
              <p className="text-muted-foreground text-xs">{parada > 0 ? `Etapa ${parada} · ` : ''}{etapa.startsWith('ilha') ? 'Na ilha' : 'No mar'} · {d.when}</p>
              <h3 className="font-medium">{d.title}</h3>
            </header>
            <dl className="space-y-2">
              {d.consulted && d.consultText && <div>
                <dt className="font-medium">O que você ouviu ou consultou</dt>
                <dd>{d.consultText}</dd>
              </div>}
              <div><dt className="font-medium">O que você decidiu</dt><dd>{d.optionLabel}</dd></div>
              <div><dt className="font-medium">O que aconteceu</dt><dd>{d.effectText}</dd></div>
            </dl>
          </li>
        ))}
      </ol>
    </details>
  )
}
