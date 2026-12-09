'use client'

import { Luneta } from './luneta'
import { Button } from '@/components/ui/button'
import { CHARS, CHAR_ORDER } from '@/lib/engine/data'
import { CURRENT_LABEL, POSTS, isFinalCrossing, TECHNIQUES, stormForecast, currentAt, energyBand, tensionBand } from '@/lib/engine/rules'
import { effectiveCurrent, etaRange, functionHolder, projectRhythm, resolved } from '@/lib/engine/sim'
import type { CascoAction, CharId, DeliveryTiming, NavFocus, Post, Stance, Technique } from '@/lib/engine/types'
import { GameIcon, POST_ICON } from './game-icon'
import { Avatar, Meter } from './primitives'
import { RhythmPanel } from './rhythm-panel'
import { useGame, useSouCapitao } from './store'
import { ehHumano } from '@/lib/engine/funcoes'
import { entradaVisivel } from '@/lib/engine/visao'
import { rowHour } from '@/lib/engine/rules'

const WORKERS: Exclude<Post, 'comando'>[] = ['remo', 'navegacao', 'casco', 'provisoes']

export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
  cols = 2,
  auto,
  onAuto,
}: {
  label: string
  value: T
  options: { id: T; label: string; hint?: string; disabled?: boolean }[]
  onChange: (v: T) => void
  cols?: 2 | 3
  auto?: boolean
  onAuto?: () => void
}) {
  const autoTxt = useAutoTxt()
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-muted-foreground text-xs font-medium">{label}</span>
      <div role="radiogroup" aria-label={label} className={`grid gap-2 ${cols === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            disabled={o.disabled}
            onClick={() => onChange(o.id)}
            className={`flex min-h-14 flex-col justify-center gap-0.5 rounded-xl border p-2.5 text-left text-sm transition-colors disabled:opacity-45 ${value === o.id ? 'border-primary bg-primary/15' : 'bg-secondary'}`}
          >
            <span className="font-medium">{o.label}</span>
            {o.hint && <span className="text-muted-foreground text-xs leading-snug">{o.hint}</span>}
          </button>
        ))}
      </div>
      {onAuto &&
        (auto ? (
          <p className="text-muted-foreground text-xs leading-snug">{autoTxt.frase}</p>
        ) : (
          <Button variant="ghost" className="h-11 justify-start px-2 text-sm" onClick={onAuto}>
            {autoTxt.botao}
          </Button>
        ))}
    </div>
  )
}

function PersonSelect({
  label,
  value,
  options,
  onChange,
  emptyLabel,
}: {
  label: string
  value: CharId | null
  options: CharId[]
  onChange: (id: CharId | null) => void
  emptyLabel?: string
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-muted-foreground text-xs font-medium">{label}</span>
      <select
        value={value ?? ''}
        onChange={(e) => onChange((e.target.value || null) as CharId | null)}
        className="bg-secondary focus-visible:ring-ring h-12 rounded-xl border px-3 text-base focus-visible:ring-2 focus-visible:outline-none"
      >
        {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
        {options.map((id) => (
          <option key={id} value={id}>
            {CHARS[id].name}
          </option>
        ))}
      </select>
    </label>
  )
}

function Shell({ fn, children }: { fn: Post; children: React.ReactNode }) {
  const { state, dispatch } = useGame()
  const holder = CHAR_ORDER.map((id) => state.crew[id]).find((x) => x.post === fn)
  const workers = CHAR_ORDER.filter((id) => id !== state.captain && !state.crew[id].incapacitated)
  const capitao = useSouCapitao()
  return (
    <li className="bg-card flex flex-col gap-3 rounded-2xl border p-3">
      <div className="flex items-center gap-3">
        <GameIcon name={POST_ICON[fn]} size={40} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="font-heading text-base font-semibold">{POSTS[fn].label}</h3>
          <p className="text-muted-foreground text-xs leading-snug">{POSTS[fn].hint}</p>
        </div>
      </div>
      {fn !== 'comando' && capitao && (
        <PersonSelect
          label="Quem ocupa a função"
          value={holder?.id ?? null}
          options={workers}
          onChange={(id) => id && dispatch({ type: 'SET_POST', id, post: fn })}
        />
      )}
      {holder && <PersonStatus id={holder.id} />}
      {children}
    </li>
  )
}

export function PersonStatus({ id }: { id: CharId }) {
  const { state, dispatch } = useGame()
  const capitao = useSouCapitao()
  const m = state.crew[id]
  const band = energyBand(m.energy)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <Avatar id={id} size="sm" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-medium">{CHARS[id].name}</span>
          <span className="text-muted-foreground text-xs">
            {m.incapacitated
              ? 'Sem condição de atuar'
              : tensionBand(m.tension).factor < 1
                ? `${band.label} · ${tensionBand(m.tension).label.toLowerCase()}`
                : band.label}
          </span>
        </div>
        {capitao && !(state.mode === 'grupo' && state.phase === 'crossing') && <div className="flex gap-1">
          <Button
            variant="secondary"
            size="icon"
            className="size-11"
            disabled={state.supplies.water < 1 || m.incapacitated}
            onClick={() => dispatch({ type: 'SUPPLY', id, kind: 'water' })}
          >
            <GameIcon name="cantil" size={22} />
            <span className="sr-only">Dar água a {CHARS[id].name}</span>
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className="size-11"
            disabled={state.supplies.food < 1 || m.incapacitated}
            onClick={() => dispatch({ type: 'SUPPLY', id, kind: 'food' })}
          >
            <GameIcon name="coco" size={22} />
            <span className="sr-only">Dar ração a {CHARS[id].name}</span>
          </Button>
        </div>}
      </div>
      <div className="flex flex-col gap-1">
        <Meter label="Energia" value={m.energy} tone="energy" />
        <Meter label="Hidratação" value={m.hydration} tone="water" />
        <Meter label="Alimentação" value={m.food} tone="food" />
        <Meter label="Tensão" value={m.tension} tone="danger" />
      </div>
    </div>
  )
}

/** Comando no mar, em modo tripulação: manda segurar o estoque e pede água ou ração a Provisões como qualquer pessoa. */
function ComandoDoMar() {
  const { state, dispatch } = useGame()
  const c = state.crossing!
  const cap = state.captain
  const guarda = functionHolder(state, 'provisoes')
  const ultimo = (t: 'agua' | 'racao') => c.pedidos?.find((p) => p.de === cap && p.tipo === t && (p.estado === 'aberto' || p.hora === `h${c.hourIdx + 1}`))
  const aberto = (t: 'agua' | 'racao') => !!ultimo(t)
  const rotulo = (t: 'agua' | 'racao', pedir: string) => {
    const p = ultimo(t)
    return !p ? pedir : p.estado === 'aberto' ? 'Pedido feito' : p.estado === 'dado' ? 'Atendido' : 'Não atendido'
  }
  const semRacao = !!cap && state.crew[cap].incapacitated
  return (
    <div className="bg-secondary flex flex-col gap-2 rounded-xl p-3">
      <p className="text-sm font-medium">Estoque e pedidos</p>
      <Button variant={c.segurar ? 'default' : 'outline'} className="h-11" disabled={!guarda} aria-pressed={!!c.segurar} onClick={() => dispatch({ type: 'SEGURAR', ativo: !c.segurar })}>
        {c.segurar ? 'Estoque seguro nesta hora (toque para soltar)' : 'Mandar Provisões segurar o estoque'}
      </Button>
      {!guarda && <p className="text-muted-foreground text-xs">Ninguém cuida do estoque agora.</p>}
      {cap && cap !== guarda?.id && (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" className="h-11" disabled={aberto('agua') || !guarda} onClick={() => dispatch({ type: 'PEDIR', who: cap, tipo: 'agua' })}>
            {rotulo('agua', 'Pedir água')}
          </Button>
          <Button variant="secondary" className="h-11" disabled={aberto('racao') || !guarda || semRacao} onClick={() => dispatch({ type: 'PEDIR', who: cap, tipo: 'racao' })}>
            {rotulo('racao', 'Pedir ração')}
          </Button>
        </div>
      )}
    </div>
  )
}

function CommandCard() {
  const { state, dispatch } = useGame()
  const rower = functionHolder(state, 'remo')
  const avisosDaNavegacao = state.diary.filter((e) => e.kind === 'aviso' && entradaVisivel(e, state, state.captain)).slice(-3)
  const swaps =
    rower && rower.energy < 40
      ? CHAR_ORDER.filter((id) => id !== state.captain && id !== rower.id && !state.crew[id].incapacitated)
      : []
  const cap = state.captain
  const recent = (state.orders ?? []).slice(-4).reverse()
  return (
    <li className="bg-card flex flex-col gap-3 rounded-2xl border p-3">
      <div className="flex items-center gap-3">
        <GameIcon name={POST_ICON.comando} size={40} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="font-heading text-base font-semibold">Capitão</h3>
          <p className="text-muted-foreground text-xs leading-snug">{POSTS.comando.hint}</p>
        </div>
      </div>
      {cap && <PersonStatus id={cap} />}
      {state.mode === 'grupo' && state.crossing && <ComandoDoMar />}
      <div className="bg-secondary flex flex-col gap-2 rounded-xl p-3" aria-live="polite">
        <p className="text-sm font-medium">Avisos</p>
        {rower && swaps.length && !(state.mode === 'grupo' && ehHumano(state, rower.id)) ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm leading-snug">
              {CHARS[rower.id].name} avisa que está com energia {Math.round(rower.energy)} no Remo. Sua ordem de troca
              vale na hora, e as duas pessoas perdem meia hora de rendimento.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {swaps.map((id) => (
                <Button
                  key={id}
                  variant="outline"
                  className="h-11"
                  onClick={() => dispatch({ type: 'SET_POST', id: rower.id, post: state.crew[id].post })}
                >
                  Trocar com {CHARS[id].name}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
        {state.mode === 'grupo' && avisosDaNavegacao.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {avisosDaNavegacao.map((e) => (
              <li key={e.id} className="text-sm leading-snug">{e.when}: {e.text}</li>
            ))}
          </ul>
        )}
        {!(rower && swaps.length && !(state.mode === 'grupo' && ehHumano(state, rower.id))) && avisosDaNavegacao.length === 0 && <p className="text-muted-foreground text-sm">Nenhum aviso agora.</p>}
      </div>
      <div className="bg-secondary flex flex-col gap-2 rounded-xl p-3">
        <p className="text-sm font-medium">Suas últimas ordens</p>
        {recent.length ? (
          <ul className="flex flex-col gap-1.5 text-sm leading-snug">
            {recent.map((o) => (
              <li key={o.id}>
                <span className="text-muted-foreground tabular-nums">{o.when}: </span>
                {o.text}
                {o.objection && (
                  <span className="text-accent block text-xs">
                    Objeção de {CHARS[o.objection.who].name} ({o.objection.context}). Só registro.
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">Nenhuma ordem ainda.</p>
        )}
      </div>
    </li>
  )
}

function RemoCard() {
  const { state, dispatch } = useGame()
  const c = state.crossing!
  const k = resolved(state)
  const nav = functionHolder(state, 'navegacao')
  const reading = c.route ? effectiveCurrent(state, rowHour(c) + 1).cur : 'nenhuma'
  const known = nav && k.navFocus === 'carta'
  return (
    <Shell fn="remo">
      <div className="bg-secondary rounded-xl p-3 text-sm leading-snug">
        <span className="text-muted-foreground">Correnteza desta hora: </span>
        {known ? <strong>{CURRENT_LABEL[reading]}</strong> : <span>sem leitura da Navegação (carta fechada)</span>}
      </div>
      <RhythmPanel />
      <Choice<Technique>
        label="Técnica de remada"
        auto={k.auto.technique}
        onAuto={() => dispatch({ type: 'SET_FN', patch: { technique: null } })}
        value={k.technique}
        onChange={(v) => dispatch({ type: 'SET_FN', patch: { technique: v } })}
        options={(Object.keys(TECHNIQUES) as Technique[]).map((t) => ({
          id: t,
          label: TECHNIQUES[t].label,
          hint: TECHNIQUES[t].hint,
        }))}
      />
      <Choice<Stance>
        label="Diante da correnteza"
        auto={k.auto.stance}
        onAuto={() => dispatch({ type: 'SET_FN', patch: { stance: null } })}
        value={k.stance}
        onChange={(v) => dispatch({ type: 'SET_FN', patch: { stance: v } })}
        options={[
          { id: 'seguir', label: 'Remar com ela', hint: 'Ganha ou perde conforme o sentido' },
          { id: 'contornar', label: 'Contornar', hint: 'Avanço neutro, gasta 25% mais energia' },
        ]}
      />
    </Shell>
  )
}

export function NavCard() {
  const { state, dispatch } = useGame()
  const c = state.crossing!
  const k = resolved(state)
  const proj = projectRhythm(state, c.rhythm)
  const range = etaRange(state, proj?.hoursLeft ?? null)
  const next = rowHour(c) + 1
  const upcoming = [next, next + 1].map((h) => ({ h, cur: currentAt(c.route, h) })).filter((x) => x.cur !== 'nenhuma')
  const hint =
    c.route === 'recifes'
      ? 'A carta marca recifes possíveis perto da hora 2.'
      : c.route === 'externa'
        ? 'A carta marca mar grosso nas horas 3 e 4.'
        : c.route === 'canal'
          ? 'A carta marca uma corrente forte na hora 3.'
          : c.route === 'aberta'
            ? 'A carta marca ondas grandes a partir da hora 4.'
            : 'Sem rota escolhida.'
  return (
    <Shell fn="navegacao">
      <Choice<NavFocus>
        label="Para onde a atenção vai nesta hora"
        auto={k.auto.navFocus}
        onAuto={() => dispatch({ type: 'SET_FN', patch: { navFocus: null } })}
        value={k.navFocus}
        onChange={(v) => dispatch({ type: 'SET_FN', patch: { navFocus: v } })}
        options={[
          { id: 'carta', label: 'Carta', hint: 'Correnteza e rota. A luneta fica sem olhar.' },
          { id: 'luneta', label: 'Luneta', hint: 'Fissuras, ondas e recifes. A carta fica sem olhar.' },
        ]}
      />
      <div className="bg-secondary flex flex-col gap-1.5 rounded-xl p-3 text-sm leading-snug" aria-live="polite">
        {k.navFocus === 'carta' ? (
          <>
            <p>{hint}</p>
            {(c.route === 'canal' || c.route === 'aberta') && isFinalCrossing(state) && !state.seenOpportunities.includes('t6-tempestade') && (
              <p>{stormForecast(state)}</p>
            )}
            <p>
              Correnteza nas próximas horas:{' '}
              {upcoming.length
                ? upcoming.map((x) => `hora ${x.h} ${CURRENT_LABEL[x.cur]}`).join(', ')
                : 'sem correnteza marcada'}
              .
            </p>
            <p>
              Chegada estimada: {range ? `${range.from} a ${range.to} h` : 'sem estimativa'}
              {range && range.to - range.from > 2 ? ' (intervalo largo: pouca energia na tripulação ou sem leitura)' : ''}.
            </p>
          </>
        ) : (
          <>
            <Luneta route={c.route} hourNo={rowHour(c) + 1} fissureSeen={!!(c.fissure && c.fissureSeen)} />
            <p>
              Pela luneta: {c.fissure && c.fissureSeen ? 'a fissura está à vista.' : 'nenhuma fissura à vista.'} Ondas e
              recifes à frente são vistos aqui. Correnteza e estimativa de chegada ficam fechadas.
            </p>
          </>
        )}
      </div>
    </Shell>
  )
}

function CascoCard() {
  const { state, dispatch } = useGame()
  const c = state.crossing!
  const k = resolved(state)
  const wood = state.supplies.wood
  return (
    <Shell fn="casco">
      <div className="bg-secondary rounded-xl p-3 text-sm leading-snug" aria-live="polite">
        <p>
          Casco: {state.hull}. Água no barco: {c.water}.{' '}
          {c.fissure && c.fissureSeen
            ? `Fissura aberta: entram ${(c.route === 'recifes' ? 12 : 6) + Math.max(0, Math.round((70 - state.hull) / 10))} por hora.`
            : 'Nenhuma fissura à vista.'}{' '}
        </p>
      </div>
      <Choice<CascoAction>
        label="O que fazer nesta hora (uma coisa por vez)"
        auto={k.auto.cascoAction}
        onAuto={() => dispatch({ type: 'SET_FN', patch: { cascoAction: null } })}
        value={k.cascoAction}
        onChange={(v) => dispatch({ type: 'SET_FN', patch: { cascoAction: v } })}
        cols={3}
        options={[
          { id: 'esgotar', label: 'Esgotar', hint: 'Tira até 15 de água' },
          { id: 'vedar', label: 'Vedar', hint: '1 madeira', disabled: wood < 1 },
          { id: 'reforcar', label: 'Reforçar', hint: '2 madeiras, casco +6', disabled: wood < 2 },
        ]}
      />
    </Shell>
  )
}

export function ProvisionsCard() {
  const autoTxt = useAutoTxt()
  const { state, dispatch } = useGame()
  const c = state.crossing!
  const k = resolved(state)
  const people = CHAR_ORDER.filter((id) => !state.crew[id].incapacitated)
  const holder = functionHolder(state, 'provisoes')
  const water = people.filter((id) => k.quota[id]?.water).length
  const food = people.filter((id) => k.quota[id]?.food).length
  const segurando = !!c.segurar
  const over = !segurando && (water > state.supplies.water || food > state.supplies.food)
  return (
    <Shell fn="provisoes">
      <div className="bg-secondary flex flex-col gap-2 rounded-xl p-3" aria-live="polite">
        <dl className="flex flex-col gap-1 text-sm leading-snug tabular-nums">
          <div>
            <dt className="font-medium">Estoque</dt>
            <dd>Água: {state.supplies.water} · Rações: {state.supplies.food}</dd>
          </div>
          <div>
            <dt className="font-medium">Cota desta hora</dt>
            <dd>{segurando ? 'Estoque seguro: nada sai nesta hora' : `Água: ${water} · Rações: ${food}`}</dd>
          </div>
          <div>
            <dt className="font-medium">Saldo depois</dt>
            <dd>Água: {segurando ? state.supplies.water : Math.max(0, state.supplies.water - water)} · Rações: {segurando ? state.supplies.food : Math.max(0, state.supplies.food - food)}</dd>
          </div>
        </dl>
        {over && <p className="text-destructive text-sm">A cota passa do estoque: o que faltar fica sem entrega.</p>}
        {k.auto.quota ? (
          <p className="text-muted-foreground text-xs leading-snug">{autoTxt.cota}</p>
        ) : (
          <Button
            variant="ghost"
            className="h-11 justify-start px-2 text-sm"
            onClick={() => dispatch({ type: 'SET_FN', patch: { quota: null } })}
          >
            {autoTxt.botao}
          </Button>
        )}
      </div>
      <ul className="flex flex-col gap-2" aria-label="Cota por pessoa">
        {people.map((id) => {
          const m = state.crew[id]
          const q = k.quota[id] ?? { water: false, food: false }
          return (
            <li key={id} className="bg-secondary flex items-center gap-3 rounded-xl p-2.5">
              <Avatar id={id} size="sm" />
              <span className="flex min-w-0 flex-1 flex-col text-sm">
                <span className="font-medium">{CHARS[id].name}</span>
                <span className="text-muted-foreground text-xs tabular-nums">
                  Energia: {Math.round(m.energy)} · Hidratação: {Math.round(m.hydration)} · Alimentação: {Math.round(m.food)}
                </span>
              </span>
              <button
                type="button"
                aria-pressed={q.water}
                aria-label={`Água para ${CHARS[id].name}`}
                onClick={() => dispatch({ type: 'SET_QUOTA', id, kind: 'water', on: !q.water })}
                className={`flex size-11 items-center justify-center rounded-xl border ${q.water ? 'border-primary bg-primary/20' : 'bg-card'}`}
              >
                <GameIcon name="cantil" size={26} />
              </button>
              <button
                type="button"
                aria-pressed={q.food}
                aria-label={`Ração para ${CHARS[id].name}`}
                onClick={() => dispatch({ type: 'SET_QUOTA', id, kind: 'food', on: !q.food })}
                className={`flex size-11 items-center justify-center rounded-xl border ${q.food ? 'border-primary bg-primary/20' : 'bg-card'}`}
              >
                <GameIcon name="coco" size={26} />
              </button>
            </li>
          )
        })}
      </ul>
      <Choice<DeliveryTiming>
        label="Hora da entrega"
        auto={k.auto.timing}
        onAuto={() => dispatch({ type: 'SET_FN', patch: { timing: null } })}
        value={k.timing}
        cols={3}
        onChange={(v) => dispatch({ type: 'SET_FN', patch: { timing: v } })}
        options={[
          { id: 'antes', label: 'Antes', hint: 'Antes do esforço' },
          { id: 'durante', label: 'Durante', hint: 'No meio' },
          { id: 'depois', label: 'Depois', hint: 'Após o esforço' },
        ]}
      />
      <PersonSelect
        label="Quem repousa nesta hora (a função fica descoberta)"
        value={k.restId}
        options={people.filter((id) => id !== holder?.id && state.crew[id].post !== 'comando')}
        emptyLabel="Ninguém"
        onChange={(id) => dispatch({ type: 'SET_FN', patch: { restId: id } })}
      />
      <PersonSelect
        label="Conversar com"
        value={k.talkId}
        options={people.filter((id) => id !== holder?.id)}
        emptyLabel="Ninguém"
        onChange={(id) => dispatch({ type: 'SET_FN', patch: { talkId: id } })}
      />
    </Shell>
  )
}

export function FunctionCards() {
  const { state } = useGame()
  if (!state.crossing) return null
  if (state.mode === 'grupo') return (
    <section aria-label="Funções da tripulação" className="space-y-2">
      <h2 className="font-heading text-lg font-semibold">Funções</h2>
      <ul><CommandCard /></ul>
      <details className="bg-card rounded-2xl border px-3 pb-1">
        <summary className="font-heading min-h-11 cursor-pointer py-3 text-sm font-semibold">Controles dos outros postos</summary>
        <ul className="mb-2 flex flex-col gap-3">
          <RemoCard />
          <NavCard />
          <CascoCard />
          <ProvisionsCard />
        </ul>
      </details>
    </section>
  )
  return (
    <section aria-label="Funções da tripulação">
      <h2 className="font-heading mb-2 text-lg font-semibold">Funções</h2>
      <ul className="flex flex-col gap-3">
        <CommandCard />
        <RemoCard />
        <NavCard />
        <CascoCard />
        <ProvisionsCard />
      </ul>
    </section>
  )
}

/** Cartão da função de uma pessoa real (modo tripulação): só o que ela decide. */
export function CartaoDaFuncao({ fn }: { fn: Post }) {
  const { state } = useGame()
  if (!state.crossing) return null
  return (
    <ul className="flex flex-col gap-3">
      {fn === 'remo' && <RemoCard />}
      {fn === 'navegacao' && <NavCard />}
      {fn === 'casco' && <CascoCard />}
      {fn === 'provisoes' && <ProvisionsCard />}
    </ul>
  )
}

export { WORKERS }

/** Textos do "deixar o jogo decidir": quem comanda fala de si; quem tem função, do jogo. */
export function useAutoTxt() {
  const cap = useSouCapitao()
  const { state } = useGame()
  const prov = Object.values(state.crew).find((x) => x.post === 'provisoes')
  const provReal = state.mode === 'grupo' && !!prov && !!state.humans?.includes(prov.id)
  const base = autoTxtBase(cap)
  return provReal ? { ...base, cota: 'Sem escolha, a cota fica igual para todas as pessoas.' } : base
}

function autoTxtBase(cap: boolean) {
  return cap
    ? { botao: 'Deixar a pessoa decidir', frase: 'A pessoa decide pela condição do momento.', cota: 'A pessoa decide a cota pela condição de cada pessoa.' }
    : { botao: 'Deixar o jogo decidir', frase: 'Sem escolha sua, o jogo decide pela condição do momento.', cota: 'Sem escolha sua, o jogo decide a cota pela condição de cada pessoa.' }
}
