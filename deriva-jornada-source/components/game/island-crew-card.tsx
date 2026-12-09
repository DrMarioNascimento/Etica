'use client'

import { Hammer, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CHARS, TASKS } from '@/lib/engine/data'
import { energyBand, tensionBand } from '@/lib/engine/rules'
import type { CharId } from '@/lib/engine/types'
import { Avatar, Meter } from './primitives'
import { GameIcon, TASK_ICON } from './game-icon'
import { useGame, useMeuChar } from './store'
import { verBarras } from '@/lib/engine/visao'

export function IslandCrewCard({ id, onPick }: { id: CharId; onPick: (id: CharId) => void }) {
  const { state, dispatch } = useGame()
  const c = state.crew[id]
  const def = CHARS[id]
  const meu = useMeuChar()
  const ver = verBarras(state, id, meu)
  const band = energyBand(c.energy)
  const tb = tensionBand(c.tension)
  const task = c.task ? TASKS[c.task.taskId] : null
  const elapsed = c.task ? c.task.total - c.task.remaining : 0

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-white/20 bg-[linear-gradient(180deg,#2c3e55,#22324a)] p-4 shadow-[inset_0_1px_0_#ffffff2b,0_4px_0_#060e18,0_8px_14px_#0006]">
      <div className="flex items-center gap-3">
        <Avatar id={id} />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2">
            <h3 className="font-heading truncate text-base font-semibold">{def.name}</h3>
            {state.captain === id && (
              <span className="bg-accent text-accent-foreground rounded-full px-2 py-0.5 text-[11px] font-semibold">
                Comanda
              </span>
            )}
          </div>
          <p className="text-muted-foreground text-xs">
            {!ver
              ? def.role
              : c.incapacitated
              ? 'Sem condição de atuar'
              : `${def.role} · ${band.label}${tb.factor < 1 ? ` · ${tb.label.toLowerCase()}` : ''}`}
            {c.heavyCount > 0 && ` · pesadas: ${c.heavyCount}`}
          </p>
        </div>
      </div>

      {ver && (
        <div className="flex flex-col gap-1.5">
          <Meter label="Energia" value={c.energy} tone="energy" />
          <Meter label="Hidratação" value={c.hydration} tone="water" />
          <Meter label="Alimentação" value={c.food} tone="food" />
          <Meter label="Tensão" value={c.tension} tone="danger" />
        </div>
      )}

      {task && c.task && (
        <div className="bg-secondary flex flex-col gap-2 rounded-xl p-3">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="flex items-center gap-2 font-medium">
              <GameIcon name={TASK_ICON[task.id]} size={32} />
              {task.label}
            </span>
            <span className="text-muted-foreground text-xs tabular-nums">faltam {c.task.remaining} h</span>
          </div>
          <p className="text-muted-foreground text-xs leading-snug">
            Ao terminar: energia {task.energy > 0 ? '+' : ''}
            {task.energy}
            {task.hydration ? `, água -${task.hydration}` : ''}. Chamar de volta perde o progresso
            {c.task.reservedWood ? ' e devolve a madeira reservada' : ''}.
          </p>
          <div
            role="progressbar"
            aria-label={`Progresso de ${task.label}`}
            aria-valuemin={0}
            aria-valuemax={c.task.total}
            aria-valuenow={elapsed}
            className="bg-background h-2 overflow-hidden rounded-full"
          >
            <div
              className="bg-primary h-full rounded-full transition-all"
              style={{ width: `${(elapsed / c.task.total) * 100}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {c.task ? (
          <Button variant="outline" className="h-11 w-full" onClick={() => dispatch({ type: 'CANCEL', id })}>
            <Undo2 aria-hidden="true" />
            Chamar de volta
          </Button>
        ) : (
          <Button className="h-11 w-full" disabled={c.incapacitated} onClick={() => onPick(id)}>
            <Hammer aria-hidden="true" />
            Dar tarefa
          </Button>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            className="h-11"
            disabled={state.supplies.water < 1 || c.incapacitated}
            onClick={() => dispatch({ type: 'SUPPLY', id, kind: 'water' })}
          >
            <GameIcon name="cantil" size={24} />
            Água +20
            <span className="sr-only">: dar uma porção de água a {def.name}, +20 de hidratação</span>
          </Button>
          <Button
            variant="secondary"
            className="h-11"
            disabled={state.supplies.food < 1 || c.incapacitated}
            onClick={() => dispatch({ type: 'SUPPLY', id, kind: 'food' })}
          >
            <GameIcon name="coco" size={24} />
            Ração +20
            <span className="sr-only">: dar uma ração a {def.name}, +20 de comida</span>
          </Button>
        </div>
      </div>
    </li>
  )
}
