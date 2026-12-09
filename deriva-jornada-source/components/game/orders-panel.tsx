'use client'

import { CHARS } from '@/lib/engine/data'
import { linhaVisivel } from '@/lib/engine/visao'
import { useGame, useMeuChar } from './store'

/** Material de discussão. Objeções e votos nunca entram em pontuação, desgaste ou classificação das equipes. */
export function OrdersPanel() {
  const { state } = useGame()
  const meu = useMeuChar()
  const orders = state.orders ?? []
  const objections = orders.filter((o) => o.objection)
  return (
    <section className="bg-card flex flex-col gap-3 rounded-2xl border p-4" aria-labelledby="compass-orders-title">
      <h3 id="compass-orders-title" className="font-heading text-lg font-semibold">Ordens e objeções</h3>
      <p className="text-muted-foreground text-sm leading-relaxed text-pretty">
        Material para conversar em grupo. Uma objeção é o registro de que uma pessoa discordou de uma ordem. Não muda
        pontos nem desgaste e não entra em nenhuma classificação.
      </p>
      <p className="text-base">
        <strong className="font-heading text-2xl tabular-nums">{objections.length}</strong> {objections.length === 1 ? 'objeção' : 'objeções'} em{' '}
        <strong className="tabular-nums">{orders.length}</strong> {orders.length === 1 ? 'ordem dada' : 'ordens dadas'}.
      </p>
      {objections.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {objections.map((o) => (
            <li key={o.id} className="bg-secondary rounded-xl p-3 text-sm leading-snug">
              <p className="text-muted-foreground tabular-nums">{o.when}</p>
              <p>Ordem: {o.text}.</p>
              <p>
                {CHARS[o.objection!.who].name} registrou objeção{linhaVisivel(o.objection!.context, state, meu) ? ` (${o.objection!.context})` : ''}.
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">Nenhuma objeção registrada nesta partida.</p>
      )}
      <p className="text-muted-foreground text-xs leading-relaxed text-pretty">
        Para discutir: o que a pessoa que ordenou sabia naquele momento? O que a pessoa que objetou sabia? Havia outra
        forma de dividir o esforço?
      </p>
    </section>
  )
}
