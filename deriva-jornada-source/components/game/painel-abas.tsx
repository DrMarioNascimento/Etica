'use client'

import { fissureInflow } from '@/lib/engine/sim'
import { Meter, Avatar } from './primitives'
import { GameIcon } from './game-icon'
import { IslandCrewCard } from './island-crew-card'
import { BoatChart } from './boat-chart'
import { RecentLog } from './recent-log'
import { useGame, useMeuChar } from './store'
import { verBarras, verCasco, verEstoque } from '@/lib/engine/visao'
import { CHARS, CHAR_ORDER } from '@/lib/engine/data'
import { CAPACITY, POSTS, cargoWeight, energyBand, formatSupplies, rotuloDaFuncao } from '@/lib/engine/rules'
import type { CharId } from '@/lib/engine/types'
import type { Aba } from './nav-abas'

const CARTA3D =
  'rounded-2xl border border-white/20 bg-[linear-gradient(180deg,#2c3e55,#22324a)] shadow-[inset_0_1px_0_#ffffff2b,0_4px_0_#060e18,0_8px_14px_#0006]'

function emAtencao(c: { incapacitated: boolean; energy: number; hydration: number; food: number; tension: number }) {
  return c.incapacitated || c.energy < 25 || c.hydration < 25 || c.food < 25 || c.tension > 75
}

function CartaGente({ id }: { id: CharId }) {
  const { state } = useGame()
  const meu = useMeuChar()
  const ver = verBarras(state, id, meu)
  const c = state.crew[id]
  const def = CHARS[id]
  const band = energyBand(c.energy)
  const atencao = false && ver && emAtencao(c)
  const funcao = c.post && c.post !== 'comando' ? rotuloDaFuncao(c.post, state.mode) : null
  return (
    <li className={`${CARTA3D} flex flex-col gap-2.5 p-3.5 ${atencao ? 'border-destructive/70' : ''}`}>
      <div className="flex items-center gap-3">
        <Avatar id={id} />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="font-heading text-base font-semibold">{def.name}</h3>
            {state.captain === id && <span className="bg-accent text-accent-foreground rounded-full px-2 py-0.5 text-[11px] font-semibold">Comanda</span>}
            {funcao && <span className="bg-secondary rounded-full px-2 py-0.5 text-[11px] font-medium">{funcao}</span>}
            {atencao && <span className="bg-destructive/20 text-destructive rounded-full px-2 py-0.5 text-[11px] font-semibold">Atenção</span>}
          </div>
          <p className="text-muted-foreground text-xs">{!ver ? def.role : c.incapacitated ? 'Sem condição de atuar' : `${def.role} · ${band.label}`}</p>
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
    </li>
  )
}

export function PainelGente({ onPick, topo }: { onPick?: (id: CharId) => void; topo?: React.ReactNode }) {
  return (
    <section aria-label="Tripulação" className="flex flex-col gap-3">
      {topo}
      {onPick && (
        <p className="text-muted-foreground text-sm leading-snug">
          Os botões +20 dão uma porção de água ou uma ração (recupera até 20 pontos, gasta 1 do estoque).
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {CHAR_ORDER.map((id) => (onPick ? <IslandCrewCard key={id} id={id} onPick={onPick} /> : <CartaGente key={id} id={id} />))}
      </ul>
    </section>
  )
}

function Tile({ icone, valor, nome, baixo }: { icone: 'cantil' | 'coco' | 'madeira'; valor: number; nome: string; baixo: boolean }) {
  return (
    <div className={`${CARTA3D} flex flex-col items-center gap-1 px-2 py-4 ${baixo ? 'border-destructive/70' : ''}`} role="group" aria-label={`${nome}: ${valor}`}>
      <GameIcon name={icone} size={56} className="h-14 w-14" />
      <span className="font-heading text-3xl font-semibold tabular-nums">{valor}</span>
      <span className="text-muted-foreground text-sm">{nome}</span>
    </div>
  )
}

export function PainelEstoque() {
  const { state } = useGame()
  const s = state.supplies
  return (
    <section aria-label="Estoque" className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-3">
        <Tile icone="cantil" valor={s.water} nome="Água" baixo={s.water <= 0} />
        <Tile icone="coco" valor={s.food} nome="Rações" baixo={s.food <= 0} />
        <Tile icone="madeira" valor={s.wood} nome="Madeira" baixo={false} />
      </div>
      <p className="text-muted-foreground text-sm leading-snug">Água e rações recuperam a hidratação e a alimentação da tripulação. A madeira serve para o abrigo, a fogueira e para vedar o casco.</p>
    </section>
  )
}

export function PainelBarco() {
  const { state } = useGame()
  const c = state.crossing
  const noMar = state.phase === 'crossing' && !!c
  const meuBarco = useMeuChar()
  const comCarga = (state.phase === 'boarding' || noMar) && verEstoque(state, meuBarco)
  const peso = cargoWeight(state.load)
  return (
    <section aria-label="Barco" className="flex flex-col gap-3">
      <BoatChart place="Seu barco" hull={state.hull} water={noMar ? c!.water : 0} cracked={noMar && c!.fissure && c!.fissureSeen} />
      <div className={`${CARTA3D} flex flex-col gap-2 p-4`}>
        <Meter label="Casco" value={state.hull} tone="hull" />
        {noMar && <Meter label="Água no barco" value={c!.water} tone={c!.water >= 60 ? 'danger' : 'water'} />}
      </div>
      {noMar && c!.fissure && c!.fissureSeen && (
        <p role="alert" className="border-destructive/50 bg-destructive/10 rounded-2xl border p-3 text-sm leading-snug">
          Fissura aberta: entram {fissureInflow(state)} pontos de água por hora. Quem cuida do casco veda (usa 1 madeira) ou esgota (tira até 15 de água), uma coisa por hora.
        </p>
      )}
      {comCarga && (
        <div className={`${CARTA3D} flex flex-col gap-1 p-4 text-sm`}>
          <h3 className="font-heading text-base font-semibold">Carga no barco</h3>
          <p>{formatSupplies(state.load, { omitZero: true }) || 'Sem carga'}</p>
          <p className="text-muted-foreground">Peso {peso} de {CAPACITY}</p>
        </div>
      )}
    </section>
  )
}

export function PainelDiario() {
  return (
    <section aria-label="Diário" className="flex flex-col gap-3">
      <RecentLog count={80} title="Diário da viagem" />
    </section>
  )
}

/** Resumo compacto de pessoas e estoque, para espiar durante uma decisão. */
export function ResumoCompacto() {
  const { state } = useGame()
  const meu = useMeuChar()
  const s = state.supplies
  return (
    <div className="bg-secondary flex flex-col gap-2 rounded-xl p-3" aria-label="Situação do barco">
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium tabular-nums">
        {verEstoque(state, meu) && (
          <>
            <span>Água {s.water}</span>
            <span>Rações {s.food}</span>
            <span>Madeira {s.wood}</span>
          </>
        )}
        {verCasco(state, meu) && <span>Casco {Math.round(state.hull)}</span>}
        {verCasco(state, meu) && state.crossing && state.phase === 'crossing' && <span>Água no barco {Math.round(state.crossing.water)}</span>}
      </p>
      <ul className="flex flex-col gap-2">
        {CHAR_ORDER.filter((id) => verBarras(state, id, meu)).map((id) => {
          const c = state.crew[id]
          return (
            <li key={id} className="flex flex-col gap-1">
              <p className="text-sm font-medium">
                {CHARS[id].name}
                {c.incapacitated && <span className="text-destructive text-xs font-normal"> · sem condição de atuar</span>}
              </p>
              <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                <Meter compact label="Energia" value={c.energy} tone="energy" />
                <Meter compact label="Hidrat." value={c.hydration} tone="water" />
                <Meter compact label="Aliment." value={c.food} tone="food" />
                <Meter compact label="Tensão" value={c.tension} tone="danger" />
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Conteúdo das abas que não são a primeira. */
export function PainelOutras({ aba, onPick, topo }: { aba: Exclude<Aba, 'local'>; onPick?: (id: CharId) => void; topo?: React.ReactNode }) {
  if (aba === 'gente') return <PainelGente onPick={onPick} topo={topo} />
  if (aba === 'estoque') return <PainelEstoque />
  if (aba === 'barco') return <PainelBarco />
  return <PainelDiario />
}
