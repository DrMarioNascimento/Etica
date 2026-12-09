'use client'

import { CHARS, CHAR_ORDER } from '@/lib/engine/data'
import { Avatar } from './primitives'
import { useGame } from './store'

export function CaptainScreen() {
  const { state, dispatch } = useGame()
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-2">
        <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase">Abertura</p>
        <h1 className="font-heading text-3xl font-semibold text-balance">Quem comanda a expedição?</h1>
        <p className="text-muted-foreground leading-relaxed text-pretty">
          Escolha quem você é na tripulação. Você comanda. As outras quatro pessoas ocupam estações, reagem e votam
          conforme a condição, o histórico e a informação de cada uma. Quem comanda tem uma cédula, como todos.
        </p>
      </div>
      <p className="bg-card text-muted-foreground rounded-2xl border p-4 text-sm leading-relaxed text-pretty">
        Esta é uma simulação para aprender e discutir. Se o tema pesar para você, pode só observar a partida ou conversar
        com quem conduz a atividade. Não há contagem regressiva: os prazos vêm só do mar, da maré e do pôr do sol.
      </p>
      <ul className="flex flex-col gap-3">
        {CHAR_ORDER.map((id) => {
          const c = CHARS[id]
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => dispatch({ type: 'PICK_CAPTAIN', id })}
                className="bg-[linear-gradient(180deg,#2c3e55,#22324a)] hover:border-primary/60 focus-visible:ring-ring flex min-h-16 w-full items-center gap-4 rounded-2xl border border-white/20 p-4 text-left shadow-[inset_0_1px_0_#ffffff2b,0_4px_0_#060e18,0_8px_14px_#0006] transition-all active:translate-y-[3px] active:shadow-[inset_0_2px_4px_#0005,0_1px_0_#060e18] focus-visible:ring-2 focus-visible:outline-none"
              >
                <Avatar id={id} size="lg" />
                <span className="flex flex-col gap-0.5">
                  <span className="font-heading text-lg font-semibold">{c.name}</span>
                  <span className="text-primary text-xs font-medium">{c.role}</span>
                  <span className="text-muted-foreground text-sm leading-snug text-pretty">{c.bio}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
