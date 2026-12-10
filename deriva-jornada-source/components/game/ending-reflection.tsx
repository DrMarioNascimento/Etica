'use client'

import { useState } from 'react'
import { useGame } from './store'
import { paraOGrupo } from '@/lib/engine/texto-grupo'

export function EndingReflection() {
  const { state, dispatch } = useGame()
  if (!state.decisions.length) {
    return <p className="text-muted-foreground text-sm">Nenhuma decisão registrada nesta partida.</p>
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
        Escolha um episódio do Diário. O que pesou {state.mode === 'grupo' ? 'para o grupo' : 'para você'} naquela decisão? Cite um registro para sustentar sua leitura e diga o que ele não esclarece. Você pode complementar a Bússola ou discordar dela. O registro é opcional.
      </p>
      <ul className="flex flex-col gap-3">
        {state.decisions.map((d) => (
          <li key={d.id} className="bg-card flex flex-col gap-2 rounded-2xl border p-4">
            <h3 className="font-heading text-base font-semibold">{d.title}</h3>
            <p className="text-muted-foreground text-sm leading-snug">{paraOGrupo(d.optionLabel, state.mode === 'grupo')}</p>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm">O que pesou {state.mode === 'grupo' ? 'para o grupo' : 'para você'} nessa decisão?</span>
              <CampoReflexao
                valor={state.reflections[d.id] ?? ''}
                grupo={state.mode === 'grupo'}
                onSalvar={(text) => dispatch({ type: 'SET_REFLECTION', decisionId: d.id, text })}
              />
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** No grupo o texto vive no próprio celular enquanto a pessoa escreve e só vai ao barco ao sair do campo. */
function CampoReflexao({ valor, grupo, onSalvar }: { valor: string; grupo: boolean; onSalvar: (t: string) => void }) {
  const [local, setLocal] = useState<string | null>(null)
  return (
    <textarea
      value={grupo && local !== null ? local : valor}
      onChange={(e) => (grupo ? setLocal(e.target.value) : onSalvar(e.target.value))}
      onBlur={() => {
        if (grupo && local !== null) {
          onSalvar(local)
          setLocal(null)
        }
      }}
      rows={3}
      className="bg-secondary focus-visible:ring-ring w-full resize-none rounded-xl border p-3 text-base focus-visible:ring-2 focus-visible:outline-none"
    />
  )
}
