'use client'

import { useGame, useMeuChar } from './store'
import { entradaVisivel, textoVisivel } from '@/lib/engine/visao'
import { paraOGrupo } from '@/lib/engine/texto-grupo'

export function RecentLog({ count = 3, title = 'O que acabou de acontecer' }: { count?: number; title?: string }) {
  const { state } = useGame()
  const meu = useMeuChar()
  const entries = state.diary.filter((e) => entradaVisivel(e, state, meu)).slice(-count).reverse()
  if (!entries.length) return null
  return (
    <section className="bg-secondary rounded-2xl p-4" aria-label={title} aria-live="polite">
      <h2 className="font-heading mb-2 text-base font-semibold">{title}</h2>
      <ul className="flex flex-col gap-2">
        {entries.map((e, i) => (
          <li key={e.id} className={`flex flex-col gap-0.5 text-sm leading-snug ${i === 0 ? '' : 'text-muted-foreground'}`}>
            <span className="text-muted-foreground text-xs tabular-nums">{e.when}</span>
            <span className="text-pretty">{state.mode === 'grupo' ? paraOGrupo(e.kind === 'aviso' ? e.text : textoVisivel(e.text, state, meu), true) : e.text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
