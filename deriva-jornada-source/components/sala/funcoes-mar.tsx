'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { CHARS, CHAR_ORDER } from '@/lib/engine/data'
import { CURRENT_LABEL, rowHour } from '@/lib/engine/rules'
import { effectiveCurrent, functionHolder, resolved } from '@/lib/engine/sim'
import { frasesDeAviso, lerCadencia, pessoasDeRemoECasco, precisaJanela } from '@/lib/engine/funcoes'
import type { CascoAction, CharId, PedidoTipo, Stance, Technique } from '@/lib/engine/types'
import { Choice, NavCard, ProvisionsCard } from '@/components/game/function-cards'
import { GameIcon } from '@/components/game/game-icon'
import { Avatar, Meter } from '@/components/game/primitives'
import { RhythmPanel } from '@/components/game/rhythm-panel'
import { useGame } from '@/components/game/store'

/** Regularidade dos toques, de 0 a 1: intervalos parecidos entre si. Não mostra relógio nem cor de acerto. */
function regularidade(marcas: number[]): number {
  if (marcas.length < 3) return 0
  const ints = marcas.slice(1).map((t, i) => t - marcas[i])
  const m = ints.reduce((a, b) => a + b, 0) / ints.length
  if (m <= 0) return 0.5
  const sd = Math.sqrt(ints.reduce((a, b) => a + (b - m) ** 2, 0) / ints.length)
  return Math.max(0, Math.min(1, 1 - sd / m))
}

/** Um lado do barco: a barra de remadas e o toque grande para puxar. */
function Remo({
  lado,
  ativo,
  podeTrocar,
  feitas,
  meta,
  tipo,
  onTipo,
  onToque,
}: {
  lado: 'esq' | 'dir'
  ativo: boolean
  podeTrocar: boolean
  feitas: number
  meta: number
  tipo: Technique
  onTipo?: (t: Technique) => void
  onToque: () => void
}) {
  const nome = lado === 'esq' ? 'Remo da esquerda' : 'Remo da direita'
  return (
    <div className={`bg-card flex min-w-0 flex-1 flex-col gap-2 rounded-2xl border p-2.5 ${ativo ? '' : 'opacity-50'}`} role="group" aria-label={nome}>
      <div className="flex items-center gap-1.5">
        <GameIcon name="barco-remos-novo" size={28} className="h-auto w-7" />
        <span className="text-sm leading-tight font-semibold">{nome}</span>
      </div>
      <span
        role="meter"
        aria-label={`Remadas do ${nome.toLowerCase()}`}
        aria-valuemin={0}
        aria-valuemax={meta}
        aria-valuenow={feitas}
        className="bg-muted block h-3 overflow-hidden rounded-full"
      >
        <span className="bg-primary block h-full rounded-full transition-all duration-200" style={{ width: `${(Math.min(feitas, meta) / meta) * 100}%` }} />
      </span>
      <span className="text-muted-foreground text-xs tabular-nums">
        {feitas} de {meta} remadas
      </span>
      <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label={`Tipo do ${nome.toLowerCase()}`}>
        {(['longa', 'curta'] as Technique[]).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={tipo === t}
            disabled={!podeTrocar || !onTipo}
            onClick={() => onTipo?.(t)}
            className={`min-h-11 rounded-lg border px-1.5 text-xs leading-tight ${tipo === t ? 'border-primary bg-primary/15' : 'bg-secondary'}`}
          >
            {t === 'longa' ? 'Remo longo' : 'Remo curto'}
          </button>
        ))}
      </div>
      <Button className="h-20 text-base" disabled={!ativo} aria-label={`Puxar o ${nome.toLowerCase()}`} onClick={onToque}>
        Puxar
      </Button>
    </div>
  )
}

/** Tela de Remo e casco: dois remos, e o botão que tira uma das duas pessoas do remo para consertar o casco. */
export function TelaRemoECasco({ meu }: { meu: CharId }) {
  const { state: s, dispatch } = useGame()
  const c = s.crossing!
  const j = c.janela ?? null
  const k = resolved(s)
  const quem = pessoasDeRemoECasco(s)
  const parceiro = quem.find((x) => x !== meu)
  const euConserto = c.consertando === meu
  const descansando = c.restId === meu
  const parceiroConserta = !!c.consertando && c.consertando === parceiro
  const meuLado: 'esq' | 'dir' = s.crew[meu].post === 'remo' ? 'esq' : 'dir'
  const meta = j?.meta ?? 16
  const nav = functionHolder(s, 'navegacao')
  const leitura = c.route ? effectiveCurrent(s, rowHour(c) + 1).cur : 'nenhuma'
  const corrente = nav && k.navFocus === 'carta'
  const tipoEsq: Technique = k.technique
  const tipoDir: Technique = c.remoDir ?? k.technique

  // toques ainda não enviados; o servidor guarda o maior valor de cada lado
  const marcas = useRef<{ esq: number[]; dir: number[] }>({ esq: [], dir: [] })
  const [n, setN] = useState<{ esq: number; dir: number; bomba: number }>({ esq: 0, dir: 0, bomba: 0 })
  const abriu = !!j
  useEffect(() => {
    marcas.current = { esq: [], dir: [] }
    setN({ esq: 0, dir: 0, bomba: 0 })
  }, [c.hourIdx, abriu])
  useEffect(() => {
    setN((x) => ({ ...x, bomba: 0 }))
  }, [c.consertando])

  const enviar = (esq: number, dir: number, bomba: number, fim = false) =>
    dispatch({
      type: 'REMADAS',
      who: meu,
      esq,
      dir,
      bomba,
      regEsq: regularidade(marcas.current.esq),
      regDir: regularidade(marcas.current.dir),
      fim,
    })

  const tocar = (lado: 'esq' | 'dir') => {
    if (!j) return
    marcas.current[lado].push(Date.now())
    const novo = { ...n, [lado]: Math.min(meta, feitas(lado) + 1) }
    setN(novo)
    enviar(novo.esq, novo.dir, novo.bomba)
  }
  const esgotar = () => {
    if (!j) return
    const novo = { ...n, bomba: Math.min(meta, Math.max(n.bomba, j.bomba ?? 0) + 1) }
    setN(novo)
    enviar(novo.esq, novo.dir, novo.bomba)
  }
  const feitas = (lado: 'esq' | 'dir') => Math.max(n[lado], lado === 'esq' ? (j?.esq ?? 0) : (j?.dir ?? 0))
  const terminou = !!j && j.terminou.includes(meu)

  const ativoEsq = !euConserto && !descansando && (meuLado === 'esq' || parceiroConserta)
  const ativoDir = !euConserto && !descansando && (meuLado === 'dir' || parceiroConserta)
  const mostrarEsq = meuLado === 'esq' || parceiroConserta
  const mostrarDir = meuLado === 'dir' || parceiroConserta

  return (
    <div className="flex flex-col gap-3" aria-label="Remo e casco">
      <div className="bg-secondary rounded-xl p-3 text-sm leading-snug">
        <span className="text-muted-foreground">Correnteza desta hora: </span>
        {corrente ? <strong>{CURRENT_LABEL[leitura]}</strong> : <span>sem leitura da Navegação (carta fechada)</span>}
      </div>

      {c.guia && j && (
        <p className="border-primary/40 bg-primary/10 rounded-xl border p-3 text-sm leading-snug" role="status">
          A Navegação pede: {c.guia.lado === 'igual' ? 'passo igual dos dois lados' : `mais força na ${c.guia.lado === 'esq' ? 'esquerda' : 'direita'}`}.
        </p>
      )}

      <p className="text-sm leading-snug">
        {euConserto
          ? 'Você saiu do remo e está consertando o casco.'
          : parceiroConserta
            ? `${CHARS[parceiro!].name} está consertando o casco. Você rema pelos dois lados.`
            : parceiro && s.humans?.includes(parceiro)
              ? 'Você puxa o seu remo. Combine o passo com a outra pessoa de Remo e casco: vocês não veem a barra da outra pessoa.'
              : 'Você puxa o seu remo. O outro remo é conduzido pelo barco.'}
      </p>

      <div className="flex gap-2">
        {mostrarEsq && (
          <Remo
            lado="esq"
            ativo={ativoEsq && !!j && !terminou}
            podeTrocar={!euConserto}
            feitas={feitas('esq')}
            meta={meta}
            tipo={tipoEsq}
            onTipo={meuLado === 'esq' || parceiroConserta ? (t) => dispatch({ type: 'SET_FN', patch: { technique: t } }) : undefined}
            onToque={() => tocar('esq')}
          />
        )}
        {mostrarDir && (
          <Remo
            lado="dir"
            ativo={ativoDir && !!j && !terminou}
            podeTrocar={!euConserto}
            feitas={feitas('dir')}
            meta={meta}
            tipo={tipoDir}
            onTipo={meuLado === 'dir' || parceiroConserta ? (t) => dispatch({ type: 'REMO_DIR', tipo: t }) : undefined}
            onToque={() => tocar('dir')}
          />
        )}
      </div>
      {!j && <p className="text-muted-foreground text-xs leading-snug">{precisaJanela(s) ? 'Os remos acendem quando o capitão manda remar.' : 'O barco conduz os remos nesta hora.'}</p>}
      {descansando && <p className="bg-secondary rounded-xl p-3 text-sm leading-snug">Você descansa nesta hora: o remo e o conserto ficam com o barco.</p>}
      {j && (
        <Button variant="outline" className="h-11" disabled={terminou || descansando} onClick={() => enviar(n.esq, n.dir, n.bomba, true)}>
          {terminou ? 'Você terminou' : 'Terminei'}
        </Button>
      )}

      <RhythmPanel />
      <Choice<Stance>
        label="Diante da correnteza"
        auto={k.auto.stance}
        onAuto={() => dispatch({ type: 'SET_FN', patch: { stance: null } })}
        value={k.stance}
        onChange={(v) => dispatch({ type: 'SET_FN', patch: { stance: v } })}
        options={[
          { id: 'seguir', label: 'Remar com ela', hint: 'Rema no sentido da correnteza' },
          { id: 'contornar', label: 'Contornar', hint: 'Gasta 25% mais energia' },
        ]}
      />

      <section className={`bg-card flex flex-col gap-3 rounded-2xl border p-3 ${euConserto ? '' : 'opacity-60'}`} aria-label="Casco">
        <div className="flex items-center gap-2">
          <GameIcon name="reparo" size={32} className="h-auto w-8" />
          <h3 className="font-heading text-base font-semibold">Casco</h3>
        </div>
        <p className="text-sm leading-snug tabular-nums">
          Casco: {Math.round(s.hull)}. Água no barco: {Math.round(c.water)}.{' '}
          {c.fissure && c.fissureSeen ? `Fissura aberta: entram ${(c.route === 'recifes' ? 12 : 6) + Math.max(0, Math.round((70 - s.hull) / 10))} por hora.` : 'Nenhuma fissura à vista.'}
        </p>
        <Choice<CascoAction>
          label="O que fazer (uma coisa por hora)"
          auto={k.auto.cascoAction}
          onAuto={() => dispatch({ type: 'SET_FN', patch: { cascoAction: null } })}
          value={k.cascoAction}
          onChange={(v) => dispatch({ type: 'SET_FN', patch: { cascoAction: v } })}
          cols={3}
          options={[
            { id: 'esgotar', label: 'Esgotar', hint: 'Balde e bomba, por golpes', disabled: !euConserto },
            { id: 'vedar', label: 'Vedar', hint: 'Gasta 1 madeira', disabled: !euConserto },
            { id: 'reforcar', label: 'Reforçar', hint: 'Gasta 2 madeiras', disabled: !euConserto },
          ]}
        />
        {euConserto && k.cascoAction === 'esgotar' && (
          <Button className="h-16 text-base" disabled={!j || terminou || descansando} onClick={esgotar}>
            Esgotar ({Math.max(n.bomba, j?.bomba ?? 0)} de {meta})
          </Button>
        )}
      </section>

      <div className="from-background via-background/95 sticky bottom-0 z-10 -mx-1 bg-gradient-to-t to-transparent px-1 pt-4 pb-3">
        <Button
          className="h-12 w-full text-base"
          variant={euConserto ? 'default' : 'secondary'}
          disabled={(descansando && !euConserto) || parceiroConserta || (!euConserto && !c.route)}
          onClick={() => dispatch({ type: 'CONSERTAR', who: meu, ativo: !euConserto })}
        >
          {euConserto ? 'Voltar ao remo' : parceiroConserta ? `${CHARS[parceiro!].name} está consertando` : 'Sair para consertar o casco'}
        </Button>
      </div>
    </div>
  )
}

/** Tela da Navegação: lê o rumo, guia quem rema e avisa o grupo com frases prontas. */
export function TelaNavegacao({ meu }: { meu: CharId }) {
  const { state: s, dispatch } = useGame()
  const c = s.crossing!
  const k = resolved(s)
  const [para, setPara] = useState<'todos' | 'capitao'>('todos')
  const [enviado, setEnviado] = useState<string | null>(null)
  useEffect(() => setEnviado(null), [c.hourIdx])
  const vivo = c.janela ? lerCadencia(s, k.technique).desvio : (c.desvio ?? 0)
  const graus = Math.max(-30, Math.min(30, vivo))
  const frases = frasesDeAviso(s)
  const aviso = (id: string | null) => {
    dispatch({ type: 'AVISAR', who: meu, frase: id, para })
    setEnviado(id ?? 'nao')
  }
  return (
    <div className="flex flex-col gap-3" aria-label="Navegação">
      <section className="bg-card flex flex-col items-center gap-2 rounded-2xl border p-3" aria-label="Rumo e desvio">
        <svg viewBox="0 0 120 120" className="size-32" role="img" aria-label={`Desvio de ${Math.abs(graus)} graus ${graus < 0 ? 'para a esquerda' : graus > 0 ? 'para a direita' : ''}`}>
          <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
          <line x1="60" y1="60" x2="60" y2="12" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="3 4" />
          <g style={{ transform: `rotate(${graus * 3}deg)`, transformOrigin: '60px 60px', transition: 'transform 400ms' }}>
            <polygon points="60,10 69,62 60,56 51,62" fill="currentColor" />
          </g>
          <circle cx="60" cy="60" r="5" fill="currentColor" />
        </svg>
        <p className="text-sm tabular-nums" aria-live="polite">
          {!c.janela && graus !== 0 ? 'Na última hora: ' : ''}{graus === 0 ? 'Sem desvio' : `Desvio de ${Math.abs(graus)}° para a ${graus < 0 ? 'esquerda' : 'direita'}`}
        </p>
        <p className="text-muted-foreground text-center text-xs leading-snug">
          Quem rema está de costas para o caminho. Só você e o capitão veem o rumo: diga o que fazer a quem rema e ao capitão.
        </p>
        {!precisaJanela(s) ? (
          <p className="text-muted-foreground text-center text-xs">Quem rema agora é conduzido pelo barco: não há o que guiar.</p>
        ) : (
        <div className="grid w-full grid-cols-3 gap-2">
          {([['esq', 'Mais esquerda'], ['igual', 'Passo igual'], ['dir', 'Mais direita']] as const).map(([lado, rotulo]) => (
            <Button key={lado} variant="secondary" className="h-14 px-1 text-sm leading-tight whitespace-normal" disabled={!c.janela || c.restId === meu} onClick={() => dispatch({ type: 'GUIAR', who: meu, lado })}>
              {rotulo}
            </Button>
          ))}
        </div>
        )}
        {precisaJanela(s) && !c.janela && <p className="text-muted-foreground text-xs">Os botões acendem quando o capitão manda remar.</p>}
      </section>

      <ul className="flex flex-col gap-3"><NavCard /></ul>
      {c.restId === meu && <p className="bg-secondary rounded-xl p-3 text-sm leading-snug">Você descansa nesta hora: a Navegação fica com o barco.</p>}

      <section className="bg-card flex flex-col gap-2 rounded-2xl border p-3" aria-label="Avisar o grupo">
        <h3 className="font-heading text-base font-semibold">Avisar</h3>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Para quem">
          {([['todos', 'Para todos'], ['capitao', 'Só ao capitão']] as const).map(([id, rotulo]) => (
            <button key={id} type="button" role="radio" aria-checked={para === id} disabled={c.restId === meu} onClick={() => setPara(id)} className={`min-h-11 rounded-xl border text-sm ${para === id ? 'border-primary bg-primary/15' : 'bg-secondary'}`}>
              {rotulo}
            </button>
          ))}
        </div>
        <ul className="flex flex-col gap-2">
          {frases.map((f) => (
            <li key={f.id}>
              <Button variant="outline" className="h-12 w-full justify-start text-left text-sm whitespace-normal" disabled={c.restId === meu} onClick={() => aviso(f.id)}>
                {f.texto}
              </Button>
            </li>
          ))}
        </ul>
        <Button variant="ghost" className="h-11 justify-start text-sm" disabled={c.restId === meu} onClick={() => aviso(null)}>
          Não avisar nesta hora
        </Button>
        {enviado && <p className="text-muted-foreground text-xs leading-snug" role="status">Registrado no diário.</p>}
      </section>
    </div>
  )
}

/** Pedido de água ou ração a Provisões, para quem está no mar. */
export function PedirAProvisoes({ meu }: { meu: CharId }) {
  const { state: s, dispatch } = useGame()
  const c = s.crossing
  const guarda = functionHolder(s, 'provisoes')
  if (!c || s.mode !== 'grupo' || s.crew[meu].post === 'provisoes') return null
  const ultimo = (t: PedidoTipo) => c.pedidos?.find((p) => p.de === meu && p.tipo === t && (p.estado === 'aberto' || p.hora === `h${c.hourIdx + 1}`))
  const aberto = (t: PedidoTipo) => !!ultimo(t)
  const rotulo = (t: PedidoTipo, pedir: string) => {
    const p = ultimo(t)
    return !p ? pedir : p.estado === 'aberto' ? 'Pedido feito' : p.estado === 'dado' ? 'Atendido' : 'Não atendido'
  }
  const semRacao = s.crew[meu].incapacitated
  return (
    <section className="bg-card flex flex-col gap-2 rounded-2xl border p-3" aria-label="Pedir a Provisões">
      <h3 className="font-heading text-base font-semibold">Pedir a Provisões</h3>
      <p className="text-muted-foreground text-xs leading-snug">
        {guarda ? `${CHARS[guarda.id].name} cuida do estoque.` : 'Ninguém cuida do estoque agora.'} O pedido não vai ao capitão.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" className="h-12" disabled={aberto('agua') || !guarda} onClick={() => dispatch({ type: 'PEDIR', who: meu, tipo: 'agua' })}>
          <GameIcon name="cantil" size={24} className="h-auto w-6" />
          {rotulo('agua', 'Pedir água')}
        </Button>
        <Button variant="secondary" className="h-12" disabled={aberto('racao') || !guarda || semRacao} onClick={() => dispatch({ type: 'PEDIR', who: meu, tipo: 'racao' })}>
          <GameIcon name="coco" size={24} className="h-auto w-6" />
          {rotulo('racao', 'Pedir ração')}
        </Button>
      </div>
    </section>
  )
}

/** Tela de Provisões e cuidado: pedidos, entrega direta vendo as barras, e a cota. */
export function TelaProvisoes({ meu }: { meu: CharId }) {
  const { state: s, dispatch } = useGame()
  const c = s.crossing!
  const pedidos = (c.pedidos ?? []).filter((p) => p.estado === 'aberto')
  const gente = CHAR_ORDER
  return (
    <div className="flex flex-col gap-3" aria-label="Provisões e cuidado">
      {c.segurar && (
        <p className="border-destructive/50 bg-destructive/10 rounded-xl border p-3 text-sm leading-snug" role="alert">
          O capitão mandou segurar o estoque nesta hora. Se você der mesmo assim, fica tensão no ar.
        </p>
      )}
      <section className="bg-card flex flex-col gap-2 rounded-2xl border p-3" aria-label="Pedidos">
        <h3 className="font-heading text-base font-semibold">Pedidos</h3>
        {pedidos.length ? (
          <ul className="flex flex-col gap-2">
            {pedidos.map((p) => (
              <li key={p.id} className="bg-secondary flex flex-col gap-2 rounded-xl p-2.5">
                <div className="flex items-center gap-2">
                  <Avatar id={p.de} size="sm" />
                  <span className="min-w-0 flex-1 text-sm leading-snug">
                    <span className="font-medium">{CHARS[p.de].name}</span> pede {p.tipo === 'agua' ? 'água' : 'ração'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button className="h-11" disabled={s.supplies[p.tipo === 'agua' ? 'water' : 'food'] < 1 || (p.tipo === 'racao' && s.crew[p.de].incapacitated)} onClick={() => dispatch({ type: 'ATENDER', who: meu, id: p.id, dar: true })}>
                    Dar
                  </Button>
                  <Button variant="outline" className="h-11" onClick={() => dispatch({ type: 'ATENDER', who: meu, id: p.id, dar: false })}>
                    Negar
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">Nenhum pedido agora.</p>
        )}
      </section>

      <section className="bg-card flex flex-col gap-2 rounded-2xl border p-3" aria-label="Dar agora">
        <h3 className="font-heading text-base font-semibold">Dar agora</h3>
        <ul className="flex flex-col gap-2">
          {gente.map((id) => {
            const m = s.crew[id]
            return (
              <li key={id} className="bg-secondary flex flex-col gap-1.5 rounded-xl p-2.5">
                <div className="flex items-center gap-2">
                  <Avatar id={id} size="sm" />
                  <span className="min-w-0 flex-1 text-sm font-medium">{CHARS[id].name}</span>
                  <Button size="icon" variant="outline" className="size-11" disabled={s.supplies.water < 1} onClick={() => dispatch({ type: 'DAR_MAR', who: meu, para: id, kind: 'water' })}>
                    <GameIcon name="cantil" size={22} />
                    <span className="sr-only">Dar água a {CHARS[id].name}</span>
                  </Button>
                  <Button size="icon" variant="outline" className="size-11" disabled={s.supplies.food < 1 || m.incapacitated} onClick={() => dispatch({ type: 'DAR_MAR', who: meu, para: id, kind: 'food' })}>
                    <GameIcon name="coco" size={22} />
                    <span className="sr-only">Dar ração a {CHARS[id].name}</span>
                  </Button>
                </div>
                <Meter label="Energia" value={m.energy} tone="energy" compact />
                <Meter label="Hidrat." value={m.hydration} tone="water" compact />
                <Meter label="Aliment." value={m.food} tone="food" compact />
              </li>
            )
          })}
        </ul>
      </section>

      <ul className="flex flex-col gap-3"><ProvisionsCard /></ul>
    </div>
  )
}

