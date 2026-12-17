'use client'

import { LeituraDaRodada } from "./rodada-painel"
import { quadroRodada, notasDaRodada } from "@/lib/sala/rodada"

import { useEffect, useMemo, useRef, useState } from 'react'
import { Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { linhaVisivel, textoVisivel, verCasco, verEstoque } from '@/lib/engine/visao'
import { paraOGrupo } from '@/lib/engine/texto-grupo'
import { ManualSheet } from '@/components/game/manual-sheet'
import { previewFor } from '@/lib/engine/previews'
import { CHARS, TASKS } from '@/lib/engine/data'
import { OPPORTUNITIES, voteRule } from '@/lib/engine/opportunities'
import { CAPACITY, POSTS, cargoWeight, isFinalCrossing, stopOf, rotuloDaFuncao } from '@/lib/engine/rules'
import { cargoRequests, BASE_REQUEST, FUNCTION_LABEL, stageOf, canAssign } from '@/lib/engine/sim'
import type { Action } from '@/lib/engine/reducer'
import type { CharId, GameState, Post } from '@/lib/engine/types'
import { BoatChart } from '@/components/game/boat-chart'
import { CartaoDaFuncao } from '@/components/game/function-cards'
import { ordemDaCena } from '@/components/game/episode-options'
import { EndingScreen } from '@/components/game/ending-screen'
import { GameIcon, POST_ICON } from '@/components/game/game-icon'
import { OpportunitySheet } from '@/components/game/opportunity-sheet'
import { AbaProvider, NavAbas, useAba } from '@/components/game/nav-abas'
import { PainelBarco, PainelDiario, PainelEstoque, PainelGente } from '@/components/game/painel-abas'
import { Screen } from '@/components/game/game'
import { Avatar, Meter } from '@/components/game/primitives'
import { RecentLog } from '@/components/game/recent-log'
import { RouteStrip } from '@/components/game/route-strip'
import { GameContext, PapelContext, useGame } from '@/components/game/store'
import { atualizarNomesRegistrados } from '@/lib/engine/nomes'
import { enviarAcao, ouvirBarco, ouvirSintese } from '@/lib/sala/transporte'
import type { VisaoBarco } from '@/lib/sala/partida'
import { corDoBarco, porBarco } from '@/lib/sala/lobby'
import { presentes, todosAcharam } from '@/lib/sala/partida'
import { Briefing } from './briefing'
import { Cartao, Icone, Pagina, Topo } from './comum'
import { eleicaoAberta } from '@/lib/sala/partida'
import { rowHour } from '@/lib/engine/rules'
import { AtividadeDaIlha } from './atividades-ilha'
import { PedirAProvisoes, TelaNavegacao, TelaProvisoes, TelaRemoECasco } from './funcoes-mar'

/**
 * Celular de uma pessoa durante a partida. O estado vem do aparelho do professor (que roda o jogo do barco);
 * as ações voltam por ele, que confere a permissão. Quem comanda usa as telas do modo solo; as outras pessoas
 * veem a própria função, votam e registram objeções.
 */
export function Tripulante({ codigo, barco, eu, nomes, bot = false }: { codigo: string; barco: number; eu: string; nomes: string[]; bot?: boolean }) {
  const [visao, setVisao] = useState<VisaoBarco | null>(null)
  const [leu, setLeu] = useState(false)
  const [manualInicial, setManualInicial] = useState(false)
  const [briefing, setBriefing] = useState(false)
  const [jaBriefou, setJaBriefou] = useState(true)

  useEffect(() => {
    let off: (() => void) | undefined
    let ativo = true
    setVisao(null)
    ouvirBarco<VisaoBarco>(codigo, barco, (v) => {
      if (ativo && v) setVisao({ ...v, estado: atualizarNomesRegistrados(v.estado) })
    }).then(f => { if (ativo) off = f; else f() })
    return () => { ativo = false; off?.() }
  }, [codigo, barco, eu])

  const [sintese, definirSintese] = useState<GameState['boatSummary']>()
  const [falha, definirFalha] = useState(false)
  const precisaSintese = !!visao?.versaoSintese && visao.estado.phase === 'ending'
  useEffect(() => {
    definirSintese(undefined)
    definirFalha(false)
    if (!precisaSintese) return
    let ativo = true
    let off: (() => void) | undefined
    const erro = () => { if (ativo) definirFalha(true) }
    ouvirSintese(codigo, barco, eu, s => {
      if (ativo) { definirSintese(s); definirFalha(false) }
    }, erro).then(f => { if (ativo) off = f; else f() }, erro)
    return () => { ativo = false; off?.() }
  }, [codigo, barco, eu, precisaSintese])

  const kBrief = `deriva-papel-${codigo}-${eu}`
  useEffect(() => {
    try {
      setJaBriefou(!!sessionStorage.getItem(kBrief))
    } catch {}
  }, [kBrief])
  const fecharBriefing = () => {
    try {
      sessionStorage.setItem(kBrief, papelAtual || '1')
    } catch {}
    setJaBriefou(true)
    setBriefing(false)
  }

  const meuChar: CharId | null = visao?.quem[eu] ?? null
  const papelAtual = visao && meuChar && visao.estado.phase !== 'captain' ? `${visao.estado.captain === meuChar}:${visao.estado.crew[meuChar].post}` : ''
  useEffect(() => {
    if (!papelAtual) return
    try {
      const guardado = sessionStorage.getItem(kBrief)
      if (guardado && guardado !== papelAtual) setBriefing(true)
    } catch {}
  }, [papelAtual, kBrief])
  const visaoRef = useRef(visao)
  visaoRef.current = visao
  const leuRef = useRef(leu)
  leuRef.current = leu
  // Celular simulado (simulador de aula): toca sozinho, para a partida andar sem gente de verdade.
  useEffect(() => {
    if (!bot) return
    let ultimoEnvio = ''
    const id = setInterval(() => {
      const v = visaoRef.current
      if (!v) return
      const s = v.estado
      const me = v.quem[eu]
      if (s.phase === 'captain' && !leuRef.current) return setLeu(true)
      if (s.phase === 'captain' && !todosAcharam(v)) {
        if (!v.achou?.[eu]) void enviarAcao(codigo, { tipo: 'ACHEI' })
        return
      }
      const el = v.eleicao
      if ((s.phase === 'captain' || eleicaoAberta(v)) && el) {
        if (me && !(eu in el.votos)) void enviarAcao(codigo, { tipo: 'ELEICAO', voto: el.candidatos[Math.floor(Math.random() * el.candidatos.length)] })
        return
      }
      try {
        sessionStorage.setItem(`deriva-papel-${codigo}-${eu}`, '1')
      } catch {}
      setJaBriefou(true)
      const op = s.opportunity
      const mandar = (a: Action) => void enviarAcao(codigo, a as unknown as Record<string, any>)
      if (me && s.mode === 'grupo') {
        const q = quadroRodada(s, me)
        const pendente=q&&notasDaRodada(s).find(n=>n.autor===me&&n.querOutra&&!n.retorno)
        if(q&&pendente) mandar({type:'SONDAR_RODADA',janela:q.janela,opcao:pendente.opcao===0?1:0})
        else if (q && q.janela !== ultimoEnvio) {
          ultimoEnvio = q.janela
          mandar({ type: 'SONDAR_RODADA', janela: q.janela, opcao: Math.random() < .5 ? 0 : 1 })
        } else if (me === s.captain) {
          const notas = notasDaRodada(s).filter(n => !n.retorno && !n.lida && !n.querOutra)
          const n = notas.find(n => n.tarefa && s.phase === 'island' && !op && canAssign(s,n.autor,n.tarefa).ok) ?? notas[0]
          if (n) mandar({ type: n.tarefa && s.phase === 'island' && !op && canAssign(s,n.autor,n.tarefa).ok ? 'ACOLHER_TAREFA' : !n.primeira && Math.random()<.35 ? 'PEDIR_OUTRA_LEITURA' : 'CONSIDERAR_SINAL', janela: n.janela, autor: n.autor })
        }
      }
      if (op && op.vote && !op.vote.winner) {
        if (me && !(op.vote.ballots && me in op.vote.ballots)) mandar({ type: 'CAST_VOTE', choice: op.vote.choices[Math.floor(Math.random() * op.vote.choices.length)].id })
        return
      }
      if (me && s.mode === 'grupo') {
        const m = s.crew[me]
        if (s.phase === 'island' && m?.task && !m.task.terminou && !['rest', 'observe'].includes(m.task.taskId)) mandar({ type: 'TAREFA', who: me, nota: Math.random() < 0.15 ? 0 : Math.random() < 0.3 ? 1 : 0.5 + Math.random() * 0.4, hora: s.hour } as unknown as Action)
        const j = s.crossing?.janela
        if (s.phase === 'crossing' && j && (m?.post === 'remo' || m?.post === 'casco') && !j.terminou.includes(me) && s.crossing?.consertando !== me) {
          mandar({ type: 'REMADAS', who: me, esq: j.meta, dir: j.meta, bomba: j.meta, regEsq: 0.6 + Math.random() * 0.3, regDir: 0.6 + Math.random() * 0.3, fim: true } as unknown as Action)
        }
      }
      if (!me || s.captain !== me) return
      if (op) {
        const def = OPPORTUNITIES[op.id]
        if (op.step === 'choose') {
          const opts = def.options.filter((o) => !o.available || o.available(s))
          const pick = opts[0]
          if (!pick) return
          const exclude = pick.needs?.exclude?.(s) ?? []
          const ordem: CharId[] = ['aru', 'naira', 'kael', 'mirah', 'torin']
          const targets = pick.needs ? ordem.filter((x) => !exclude.includes(x)).slice(0, pick.needs.count) : undefined
          mandar({ type: 'CHOOSE', optionId: pick.id, targets } as Action)
        } else if (op.vote?.winner) mandar({ type: 'RESOLVE_VOTE' })
        return
      }
      if (s.phase === 'island') {
        if (s.hour >= 5) return mandar({ type: 'PREPARE_DEPARTURE' })
        for (const c of Object.keys(s.crew) as CharId[]) if (!s.crew[c].task) mandar({ type: 'ASSIGN', id: c, task: 'wood-near' } as Action)
        mandar({ type: 'ADVANCE', forcar: Math.random() < 0.3 } as Action)
      } else if (s.phase === 'boarding') {
        for (const k of ['water', 'food', 'wood'] as const) mandar({ type: 'SET_LOAD', kind: k, value: k === 'wood' ? 2 : 8 } as Action)
        mandar({ type: 'DEPART' })
      } else if (s.phase === 'summary') mandar({ type: 'CONTINUE' })
      else if (s.phase === 'crossing') {
        if (!s.crossing?.janela) mandar({ type: 'ADVANCE' })
        else if (Math.random() < 0.2) mandar({ type: 'ADVANCE' })
      }
    }, 1500 + Math.floor(Math.random() * 1000))
    return () => clearInterval(id)
  }, [bot, codigo, eu])
  const dispatch = useMemo(() => (a: Action) => void enviarAcao(codigo, a as unknown as Record<string, any>), [codigo])
  const noop = useMemo(() => () => {}, [])

  if (!visao) {
    return (
      <Pagina>
        <Topo rotulo={`Barco ${barco}`} titulo="Conectando ao barco…" />
      </Pagina>
    )
  }
  const recebida = precisaSintese && sintese?.version === visao.versaoSintese ? sintese : undefined
  const s = { ...visao.estado, boatSummary: recebida }
  const capitao = !!meuChar && s.captain === meuChar

  return (
    <GameContext.Provider value={{ state: s, dispatch, saved: null, clearSave: noop }}>
      <PapelContext.Provider value={{ capitao, meu: meuChar }}>
        <ManualSheet open={manualInicial} onClose={() => setManualInicial(false)} sala />
        {s.phase === 'captain' && !leu ? (
          <Historia
            meuChar={meuChar}
            onEntendi={() => {
              setLeu(true)
              setManualInicial(true)
            }}
          />
        ) : s.phase === 'captain' && !todosAcharam(visao) ? (
          <ProcureSeuBarco visao={visao} eu={eu} codigo={codigo} barco={barco} nomes={nomes} />
        ) : s.phase === 'captain' ? (
          <Eleita visao={visao} eu={eu} codigo={codigo} />
        ) : eleicaoAberta(visao) ? (
          <Eleita visao={visao} eu={eu} codigo={codigo} />
        ) : (!jaBriefou || briefing) && s.phase !== 'ending' ? (
          <Briefing meuChar={meuChar} capitao={capitao} onFechar={fecharBriefing} resultado={visao.eleicao?.resultado && visao.eleicao.resultado.vencedor === s.captain ? visao.eleicao.resultado : null} nomes={visao.nomes} quem={visao.quem} />
        ) : s.phase === 'ending' ? (
          <EndingScreen avisoSintese={precisaSintese && !recebida
            ? falha ? 'Não foi possível ler a síntese. Avise o professor e confira a conexão.' : 'Aguardando a síntese do barco. Se demorar, avise o professor.'
            : undefined} />
        ) : capitao ? (
          <>
            <Faixa />
            <AbaProvider>
              <Screen />
              <OpportunitySheet />
            </AbaProvider>
          </>
        ) : (
          <TelaDaFuncao meuChar={meuChar} onPapel={() => setBriefing(true)} visao={visao} />
        )}
      </PapelContext.Provider>
    </GameContext.Provider>
  )
}

/** Aviso fixo no alto: quem a pessoa é e quem comanda. */
function Faixa() {
  const { state } = useGame()
  const cap = state.captain
  return (
    <p className="bg-primary/20 text-center text-xs font-medium" role="status">
      Você comanda o barco. {cap ? `Capitão: ${CHARS[cap].name}.` : ''}
    </p>
  )
}

/** Antes de tudo: a história, o contexto e o papel de cada pessoa. */
function Historia({ meuChar, onEntendi }: { meuChar: CharId | null; onEntendi: () => void }) {
  return (
    <Pagina>
      <Topo rotulo="Jornada entre ilhas" titulo="DERIVA" />
      <Cartao>
        <p className="text-base leading-relaxed text-pretty">
          Nesta atividade você vive o papel de {meuChar ? <b>{CHARS[meuChar].name}</b> : 'quem acompanha'} na tripulação do DERIVA.
        </p>
        <p className="text-sm leading-relaxed text-pretty">
          O último barco se partiu na costa. A tripulação chega à Ilha do Recomeço, com pouca água e pouca comida. O caminho até o continente passa por outras ilhas e por um mar que muda de uma partida para outra.
        </p>
        <p className="text-sm leading-relaxed text-pretty">
          Vocês vão consertar o barco, juntar provisões, escolher quando zarpar e atravessar o mar. Uma pessoa comanda. Cada outra pessoa cuida de uma função e todo mundo vota nas decisões grandes. No fim, o diário e a Bússola mostram como o grupo decidiu.
        </p>
        {meuChar && <p className="text-muted-foreground text-sm leading-snug text-pretty">{CHARS[meuChar].role}. {CHARS[meuChar].bio}</p>}
        <p className="bg-secondary text-muted-foreground rounded-xl p-3 text-xs leading-relaxed text-pretty">
          Esta é uma simulação para aprender e discutir. Se o tema pesar para você, pode só observar ou conversar com quem conduz a atividade. Não há cronômetro: os prazos vêm do mar, da maré e do pôr do sol.
        </p>
        <Button size="lg" className="h-12 text-base" onClick={onEntendi}>
          Entendi
        </Button>
      </Cartao>
    </Pagina>
  )
}

/** "Maria é Haru, João é Ayo…": quem conduz cada personagem. Sem o mapa, só os nomes. */
function quemEQuem(visao: VisaoBarco, nomes: string[]) {
  const n = visao.nomes
  if (!n) return nomes.join(', ')
  return Object.entries(visao.quem)
    .map(([id, c]) => `${n[id] ?? id} é ${CHARS[c].name}`)
    .join(', ')
}

/** Cada barco tem uma cor e um número: a pessoa procura as outras do mesmo barco, senta junto e toca em "Achei minha tripulação". */
function ProcureSeuBarco({ visao, eu, codigo, barco, nomes }: { visao: VisaoBarco; eu: string; codigo: string; barco: number; nomes: string[] }) {
  const cor = corDoBarco(barco)
  const achei = !!visao.achou?.[eu]
  const faltam = presentes(visao).filter((p) => !visao.achou?.[p]).length
  return (
    <Pagina>
      <Topo rotulo="Sua tripulação" titulo={`Barco ${barco} · ${cor.nome}`} />
      <Cartao>
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex size-32 items-center justify-center rounded-full border-4 border-white/30 shadow-[inset_0_2px_0_#ffffff44,0_6px_0_#0007]" style={{ background: cor.hex }} aria-hidden="true">
            <span className="font-heading text-6xl font-bold text-white drop-shadow">{barco}</span>
          </div>
          <Icone nome="bote-carregado" tam={64} />
          <p className="text-sm leading-relaxed text-pretty">
            Procure as pessoas da sua tripulação: a cor é <b>{cor.nome}</b> e o número é <b>{barco}</b>, os mesmos do telão. Sentem-se perto.
          </p>
          <p className="text-muted-foreground text-xs">Sua tripulação: {quemEQuem(visao, nomes)}</p>
        </div>
        {achei ? (
          <p className="bg-secondary rounded-xl p-3 text-center text-sm" role="status">
            Tripulação encontrada. {faltam ? `Falta${faltam > 1 ? 'm' : ''} ${faltam} ${faltam > 1 ? 'pessoas' : 'pessoa'} ${faltam > 1 ? 'tocarem' : 'tocar'} em “Achei minha tripulação”.` : 'A votação vai começar.'}
          </p>
        ) : (
          <Button size="lg" className="h-12 text-base" onClick={() => enviarAcao(codigo, { tipo: 'ACHEI' })}>
            Achei minha tripulação
          </Button>
        )}
      </Cartao>
    </Pagina>
  )
}

function Eleita({ visao, eu, codigo }: { visao: VisaoBarco; eu: string; codigo: string }) {
  const e = visao.eleicao!
  const voto = e.votos[eu]
  const sou = visao.quem[eu]
  const faltam = presentes(visao).filter((p) => !(p in e.votos)).length
  return (
    <Pagina>
      <Topo rotulo={visao.estado.phase === 'captain' ? 'Abertura' : 'Troca de comando'} titulo="Quem comanda a expedição?" />
      <Cartao>
        {sou ? (
          <p className="text-sm leading-relaxed">
            Nesta atividade você vive o papel de <b>{CHARS[sou].name}</b>, {CHARS[sou].role.toLowerCase()}. Escolha quem vai comandar. Você pode votar em si.
          </p>
        ) : (
          <p className="text-sm leading-relaxed">Você acompanha este barco sem personagem. Os votos são das pessoas da tripulação.</p>
        )}
        <p className="text-muted-foreground text-xs leading-snug">
          Cada pessoa tem um voto. A tripulação vê o resultado coletivo. O professor pode consultar os votos individuais. Quem tiver mais votos comanda. Em empate, o sistema sorteia e mostra o resultado para todo mundo. Quem comanda também recebe uma cédula nas votações.
        </p>
      </Cartao>
      <ul className="flex flex-col gap-3">
        {e.candidatos.map((id) => (
          <li key={id}>
            <button
              type="button"
              disabled={!sou || !!voto}
              onClick={() => enviarAcao(codigo, { tipo: 'ELEICAO', voto: id })}
              className={`bg-card flex min-h-16 w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors disabled:opacity-60`}
            >
              <Avatar id={id} size="lg" />
              <span className="flex flex-col gap-0.5">
                <span className="font-heading text-lg font-semibold">{CHARS[id].name}{(() => { const pid = Object.entries(visao.quem).find(([, c]) => c === id)?.[0]; const nm = pid ? visao.nomes?.[pid] : undefined; return nm ? <span className="text-muted-foreground text-sm font-normal"> · {nm}</span> : null })()}</span>
                <span className="text-primary text-xs font-medium">{CHARS[id].role}</span>
                
              </span>
            </button>
          </li>
        ))}
      </ul>
      {voto ? (
        <p className="text-muted-foreground text-center text-sm" role="status">
          Seu voto foi registrado. {faltam ? `Falta${faltam > 1 ? 'm' : ''} ${faltam} ${faltam > 1 ? 'pessoas' : 'pessoa'}.` : ''}
        </p>
      ) : null}
    </Pagina>
  )
}

const faseTexto = (s: GameState) =>
  s.phase === 'island'
    ? `Ponto ${stopOf(s)} de ${s.points ?? 3} · na ilha`
    : s.phase === 'boarding'
      ? 'Carregando o barco'
      : s.phase === 'summary'
        ? 'Resumo da etapa'
        : `${isFinalCrossing(s) ? 'Travessia final' : 'Travessia'} · hora ${(s.crossing ? rowHour(s.crossing) : 0) + 1}`

/** Tela de quem não comanda: a própria função, as ordens que recebeu, a votação aberta e o que acontece no barco. */
function TelaDaFuncao(props: { meuChar: CharId | null; onPapel: () => void; visao?: VisaoBarco | null }) {
  return (
    <AbaProvider>
      <TelaDaFuncaoAbas {...props} />
    </AbaProvider>
  )
}

function TelaDaFuncaoAbas({ meuChar, onPapel, visao }: { meuChar: CharId | null; onPapel: () => void; visao?: VisaoBarco | null }) {
  const { state: s, dispatch } = useGame()
  const { aba } = useAba()
  const eu = meuChar ? s.crew[meuChar] : null
  const post = eu?.post ?? 'comando'
  const ordens = meuChar ? (s.orders ?? []).filter((o) => o.target === meuChar).slice(-3).reverse() : []
  const c = s.crossing
  const [manual, setManual] = useState(false)
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="bg-background/90 sticky top-0 z-30 border-b backdrop-blur">
        <div className="flex items-center gap-3 px-4 pt-2.5 pb-1">
          {meuChar ? <Avatar id={meuChar} /> : <Icone nome="bote-carregado" tam={40} />}
          <div className="min-w-0 flex-1">
            <h1 className="font-heading truncate text-lg leading-tight font-semibold">{meuChar ? CHARS[meuChar].name : 'Você acompanha'}</h1>
            <div className="text-muted-foreground text-xs leading-snug">
              {meuChar && <p className="font-medium">{post === 'comando' ? 'Sem função agora' : rotuloDaFuncao(post, s.mode)}</p>}
              <p className="flex flex-wrap gap-x-2"><span>{faseTexto(s)}</span>{s.captain && <span>Capitão: {CHARS[s.captain].name}</span>}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setManual(true)}
            aria-label="Abrir o manual"
            className="flex size-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[linear-gradient(180deg,#415a77,#33475f)] shadow-[inset_0_1px_0_#ffffff44,0_3px_0_#060e18,0_6px_10px_#0006] transition-all active:translate-y-[2px] active:shadow-[inset_0_2px_4px_#0005,0_1px_0_#060e18]"
          >
            <Info className="size-5" aria-hidden="true" />
          </button>
        </div>
        <NavAbas />
        <ManualSheet open={manual} onClose={() => setManual(false)} sala />
      </header>

      <div className="flex flex-col gap-4 px-4 py-4">
      {aba === 'gente' && <PainelGente />}
      {aba === 'estoque' && (verEstoque(s, meuChar) ? <PainelEstoque /> : <SoDoDono fn="provisoes" titulo="O estoque" visao={visao} />)}
      {aba === 'barco' && (verCasco(s, meuChar) ? <PainelBarco /> : post === 'navegacao' ? <InformacaoDoCargo post={post} visao={visao} /> : <SoDoDono fn="casco" titulo="O casco e a água no barco" visao={visao} />)}
      {aba === 'diario' && <PainelDiario />}
      {s.phase === 'island' && meuChar && <div hidden={aba !== 'local'}><AtividadeDaIlha meu={meuChar} /></div>}
      {aba === 'local' && (
        <>
      <RouteStrip />

      <DecisaoRemota meuChar={meuChar} />
      {meuChar&&<LeituraDaRodada eu={meuChar}/>}

      {s.phase === 'island' && eu?.task && (
        <p className="bg-secondary rounded-2xl p-3 text-sm">Quem comanda te passou: {TASKS[eu.task.taskId].label}. Termina daqui a {eu.task.remaining} {eu.task.remaining === 1 ? 'hora' : 'horas'}. Na ilha, a tarefa também se conversa.</p>
      )}
      {s.phase === 'island' && !eu?.task && <p className="bg-secondary rounded-2xl p-3 text-sm">Você está sem tarefa por enquanto. Use a hora para conversar com a tripulação e acompanhar as decisões.</p>}
      {s.phase === 'boarding' && <p className="bg-secondary rounded-2xl p-3 text-sm">O capitão está decidindo o que levar no barco.</p>}
      {s.phase === 'boarding' && meuChar && <PedidoDeCarga meuChar={meuChar} />}
      {s.phase === 'island' && meuChar && <AbrirVotacaoDoComando meuChar={meuChar} />}

      {s.phase === 'crossing' && c && (
        <>
          {meuChar && post !== 'comando' && (
            <section aria-label="Sua função">
              <h2 className="font-heading mb-2 text-lg font-semibold">Sua função</h2>
              {s.opportunity ? (
                <p className="bg-secondary rounded-xl p-3 text-sm">Primeiro a decisão do barco. Depois você escolhe.</p>
              ) : eu?.incapacitated ? (
                <p className="bg-secondary rounded-xl p-3 text-sm">Você está sem condição de atuar agora. Continue votando e conversando com a tripulação.</p>
              ) : post === 'remo' || post === 'casco' ? (
                <TelaRemoECasco meu={meuChar} />
              ) : post === 'navegacao' ? (
                <TelaNavegacao meu={meuChar} />
              ) : post === 'provisoes' ? (
                <TelaProvisoes meu={meuChar} />
              ) : (
                <CartaoDaFuncao fn={post} />
              )}
            </section>
          )}
          {meuChar && <PedirAProvisoes meu={meuChar} />}
          {meuChar && <AbrirVotacaoDoComando meuChar={meuChar} />}
          {c.report && (
            <section className="bg-secondary rounded-2xl p-4" aria-live="polite">
              <h2 className="font-heading mb-2 text-base font-semibold">
                Hora {c.report.hour}
                {post === 'remo' || post === 'casco' || post === 'navegacao' ? `: avanço ${c.report.advance.toFixed(1).replace('.', ',')}` : ''}
              </h2>
              <ul className="text-muted-foreground flex flex-col gap-1 text-sm leading-snug">
                {c.report.lines.filter((l) => linhaVisivel(l, s, meuChar)).map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {s.phase === 'summary' && s.outcome && (
        <section className="bg-secondary rounded-2xl p-4">
          <h2 className="font-heading text-base font-semibold">{s.outcome.title}</h2>
          <p className="text-muted-foreground mt-1 text-sm leading-snug">{textoVisivel(s.outcome.text, s, meuChar)}</p>
          <p className="mt-2 text-sm">O capitão decide quando seguir.</p>
        </section>
      )}

      {s.phase === 'summary' && !s.outcome && (
        <section className="bg-secondary rounded-2xl p-4">
          <h2 className="font-heading text-base font-semibold">Etapa concluída</h2>
          <p className="text-muted-foreground mt-1 text-sm leading-snug">A tripulação está pronta para a travessia.</p>
          <p className="mt-2 text-sm">O capitão decide quando seguir.</p>
        </section>
      )}

      {ordens.length > 0 && meuChar && (s.phase === 'island' || s.phase === 'crossing') && (
        <section className="bg-card flex flex-col gap-2 rounded-2xl border p-3" aria-label="Ordens que você recebeu">
          <h2 className="font-heading text-base font-semibold">Ordens que você recebeu</h2>
          <p className="text-muted-foreground text-xs leading-snug">A ordem do capitão vale na hora. Quem comanda e quem ocupa a função mexem nos mesmos controles: vale sempre a última escolha. Você pode registrar uma objeção com um toque. Ela só fica no registro.</p>
          <ul className="flex flex-col gap-2">
            {ordens.map((o) => (
              <li key={o.id} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="text-muted-foreground block text-xs tabular-nums">{o.when}</span>
                  {o.text}
                </span>
                {o.objection ? (
                  <span className="text-muted-foreground text-xs">objeção registrada</span>
                ) : (
                  <Button size="sm" variant="outline" className="h-11" onClick={() => dispatch({ type: 'OBJECT', orderId: o.id, who: meuChar })}>
                    Registrar objeção
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <Button variant="outline" className="h-11" onClick={onPapel}>
        Ver meu papel e a história
      </Button>
        </>
      )}
      </div>
    </div>
  )
}

/** Cena aberta no barco: quem não comanda lê o que o capitão lê e vota quando chega a votação. */
function DecisaoRemota({ meuChar }: { meuChar: CharId | null }) {
  const { state: s, dispatch } = useGame()
  const op = s.opportunity
  if (!op) return null
  const def = OPPORTUNITIES[op.id]
  const voto = op.vote?.ballots?.[meuChar ?? '']
  const humanos = s.humans ?? []
  const faltam = humanos.filter((h) => !s.crew[h].incapacitated && !(h in (op.vote?.ballots ?? {}))).length
  return (
    <section className="bg-card flex flex-col gap-3 rounded-2xl border p-4" aria-label="Decisão em andamento" aria-live="polite">
      <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase">Decisão do barco</p>
      <h2 className="font-heading text-xl leading-tight font-semibold text-balance">{def.title}</h2>
      <p className="text-foreground/90 text-sm leading-relaxed text-pretty">{textoVisivel(def.scene(s), s, meuChar)}</p>
      {def.info(s).filter((l) => linhaVisivel(l, s, meuChar)).length > 0 && (
        <ul className="bg-secondary flex flex-col gap-1 rounded-xl p-3 text-sm">
          {def.info(s).filter((l) => linhaVisivel(l, s, meuChar)).map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
      {op.consulted && def.consult && <p className="border-primary/40 border-t pt-3 text-sm text-pretty">{textoVisivel(def.consult.text(s), s, meuChar)}</p>}
      {op.step === 'choose' && (
        <div className="flex flex-col gap-1.5">
          <p className="text-muted-foreground text-sm">A decisão cabe ao comando.</p>
          <ul className="text-muted-foreground flex flex-col gap-1 text-sm">
            {ordemDaCena(def, s)
              .filter((o) => o !== null)
              .map((o) => (
                <li key={o.id} className="bg-secondary/60 flex flex-col gap-0.5 rounded-lg px-2.5 py-1.5">
                  <span className="text-foreground/90">{paraOGrupo(o.label, true)}</span>
                  {previewFor(def.id, o.id, s) && textoVisivel(paraOGrupo(previewFor(def.id, o.id, s) as string, true), s, meuChar) && <span className="text-xs leading-snug">{textoVisivel(paraOGrupo(previewFor(def.id, o.id, s) as string, true), s, meuChar)}</span>}
                </li>
              ))}
          </ul>
        </div>
      )}
      {op.step === 'vote' && op.vote && (
        <div className="flex flex-col gap-3">
          <p className="font-heading text-lg font-semibold">{op.vote.question}</p>
          {!op.vote.winner ? (
            <>
              <p className="text-muted-foreground text-sm leading-snug text-pretty">{voteRule(def, s)} A tripulação vê o resultado coletivo. O professor pode consultar os votos individuais.</p>
              {meuChar && !voto ? (
                <ul className="flex flex-col gap-2">
                  {op.vote.choices.map((ch) => (
                    <li key={ch.id}>
                      <Button variant="outline" className="h-auto min-h-14 w-full justify-start py-2 text-left text-base whitespace-normal" onClick={() => dispatch({ type: 'CAST_VOTE', choice: ch.id })}>
                        <GameIcon name="pergaminho" size={28} className="h-auto w-6" />
                        Votar: {ch.label}
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm" role="status">
                  {voto ? 'Seu voto foi registrado.' : 'Você acompanha sem voto.'} {faltam ? `Falta${faltam > 1 ? 'm' : ''} ${faltam} ${faltam > 1 ? 'pessoas' : 'pessoa'} ${faltam > 1 ? 'votarem' : 'votar'}.` : ''}
                </p>
              )}
            </>
          ) : (
            <>
              <p className="text-sm">
                {op.id === 'c2-quem' ? 'Contagem' : 'Resultado'}: {op.id === 'c2-quem' ? null : <strong>{op.vote.choices.find((x) => x.id === op.vote!.winner)?.label}</strong>} ({op.vote.choices.map((x) => `${x.label} ${op.vote!.tally[x.id] ?? 0}`).join(' x ')}). {op.id === 'c2-quem' ? 'Quem comanda confirma e os dois nomes mais votados passam.' : 'Quem comanda segue o resultado.'}
              </p>
            </>
          )}
        </div>
      )}
    </section>
  )
}

/** Cada função faz o próprio pedido do que levar. A carga final é do capitão. */
function PedidoDeCarga({ meuChar }: { meuChar: CharId }) {
  const { state: s, dispatch } = useGame()
  const r0 = cargoRequests(s).find((x) => x.who === meuChar)
  if (!r0) return null
  const veEstoque = verEstoque(s, meuChar)
  // quem não vê o estoque parte do pedido-base, sem o corte do estoque (que só o comando enxerga)
  const r = veEstoque ? r0 : { ...r0, load: s.requestsSet?.[r0.fn] ?? BASE_REQUEST[r0.fn] }
  const itens = [
    { k: 'water' as const, rotulo: 'Água potável', peso: 1 },
    { k: 'food' as const, rotulo: 'Rações', peso: 1 },
    { k: 'wood' as const, rotulo: 'Madeira', peso: 2 },
  ]
  const teto = (k: 'water' | 'food' | 'wood') => (veEstoque ? s.supplies[k] : 30)
  const mudar = (k: 'water' | 'food' | 'wood', d: number) =>
    dispatch({ type: 'SET_REQUEST', fn: r.fn, load: { ...r.load, [k]: Math.max(0, Math.min(teto(k), r.load[k] + d)) } })
  return (
    <section className="bg-card flex flex-col gap-3 rounded-2xl border p-4" aria-label="Seu pedido de carga">
      <h2 className="font-heading flex items-center gap-2 text-lg font-semibold">
        <GameIcon name="pergaminho" size={36} />
        Seu pedido de carga: {FUNCTION_LABEL[r.fn]}
      </h2>
      <p className="text-muted-foreground text-sm leading-snug text-pretty">
        Peça o que a sua função quer levar. O limite do barco é {CAPACITY} de carga. A carga final é de quem comanda, que pode usar a mediana dos pedidos, cortada em {CAPACITY}.
      </p>
      <ul className="flex flex-col gap-2">
        {itens.map((i) => (
          <li key={i.k} className="bg-secondary flex items-center gap-3 rounded-xl p-3 text-sm">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium">{i.rotulo}</span>
              <span className="text-muted-foreground text-xs">peso {i.peso} cada{veEstoque ? ` · na praia: ${s.supplies[i.k]}` : ''}</span>
            </span>
            <Button variant="outline" size="icon" className="size-11" aria-label={`Menos ${i.rotulo}`} disabled={r.load[i.k] <= 0} onClick={() => mudar(i.k, -1)}>
              −
            </Button>
            <span className="w-7 text-center text-base font-bold tabular-nums">{r.load[i.k]}</span>
            <Button variant="outline" size="icon" className="size-11" aria-label={`Mais ${i.rotulo}`} disabled={r.load[i.k] >= teto(i.k) || cargoWeight({ ...r.load, [i.k]: r.load[i.k] + 1 }) > CAPACITY} onClick={() => mudar(i.k, 1)}>
              +
            </Button>
          </li>
        ))}
      </ul>
      <p className="text-sm tabular-nums">Peso do seu pedido: {cargoWeight(r.load)}</p>
    </section>
  )
}

/** Qualquer pessoa que não comanda pode abrir uma votação sobre o comando, uma vez por trecho. */
function AbrirVotacaoDoComando({ meuChar }: { meuChar: CharId }) {
  const { state: s, dispatch } = useGame()
  const [confirmando, setConfirmando] = useState(false)
  const jaUsou = (s.mutinyOpened ?? []).includes(`${stageOf(s)}:${stopOf(s)}:${meuChar}`)
  if (s.captain === meuChar || s.opportunity || s.captainVotePending || !s.humans?.includes(meuChar) || s.crew[meuChar].incapacitated) return null
  return (
    <details className="bg-card rounded-2xl border p-3" aria-label="Votação sobre o comando">
      <summary className="font-heading min-h-11 cursor-pointer py-2 text-base font-semibold">Votação sobre o comando</summary>
      <div className="flex flex-col gap-2">
      <p className="text-muted-foreground text-xs leading-snug text-pretty">
        Qualquer pessoa, menos quem comanda, pode abrir, uma vez por trecho. Todo mundo vota, inclusive o capitão, e vence a maioria. A votação leva 1 hora do relógio{s.phase === 'crossing' ? ': o barco segue à deriva' : ''}. Se a troca vencer, a tripulação escolhe por voto quem assume.
      </p>
      {jaUsou ? (
        <p className="text-muted-foreground text-sm">Você já abriu uma votação neste trecho.</p>
      ) : confirmando ? (
        <div className="grid grid-cols-2 gap-2">
          <Button className="h-11" onClick={() => { setConfirmando(false); dispatch({ type: 'OPEN_MUTINY' }) }}>
            Abrir agora
          </Button>
          <Button variant="outline" className="h-11" onClick={() => setConfirmando(false)}>
            Voltar
          </Button>
        </div>
      ) : (
        <Button variant="outline" className="h-11" onClick={() => setConfirmando(true)}>
          Abrir votação sobre o comando
        </Button>
      )}
      </div>
    </details>
  )
}

const LEMBRETE: Record<'remo' | 'navegacao' | 'casco' | 'provisoes', string> = {
  remo: 'o avanço do barco',
  navegacao: 'a distância e o caminho',
  casco: 'o casco e a água no barco',
  provisoes: 'o estoque de água, comida e madeira',
}

/** Cada cargo enxerga só o painel da sua função. O resto, a pessoa descobre perguntando para quem cuida dele. */
function InformacaoDoCargo({ post, visao }: { post: Post; visao?: VisaoBarco | null }) {
  const { state: s } = useGame()
  const c = s.crossing
  const f = (n: number) => n.toFixed(1).replace('.', ',')
  const outros = (['remo', 'navegacao', 'casco', 'provisoes'] as const).filter((p) => p !== post)
  const dono = (p: Post) => donoDe(s, p)
  return (
    <>
      {post === 'casco' && (
        c && s.phase === 'crossing' ? (
          <BoatChart place="Travessia" hull={s.hull} water={c.water} cracked={c.fissure && c.fissureSeen} />
        ) : (
          <section className="bg-card flex flex-col gap-1 rounded-2xl border p-3" aria-label="Casco">
            <Meter label="Casco" value={s.hull} tone="energy" />
          </section>
        )
      )}
      {post === 'provisoes' && (
        <section className="bg-card grid grid-cols-3 gap-2 rounded-2xl border p-3 text-center" aria-label="Estoque do barco">
          {([['water', 'Água'], ['food', 'Comida'], ['wood', 'Madeira']] as const).map(([k, nome]) => (
            <div key={k} className="bg-secondary rounded-xl p-2">
              <p className="text-muted-foreground text-xs">{nome}</p>
              <p className="font-heading text-2xl font-bold tabular-nums">{s.supplies[k]}</p>
            </div>
          ))}
        </section>
      )}
      {post === 'navegacao' && c && s.phase === 'crossing' && (
        <section className="bg-card rounded-2xl border p-3 text-center" aria-label="Distância">
          <p className="text-muted-foreground text-xs">Distância percorrida</p>
          <p className="font-heading text-2xl font-bold tabular-nums">
            {f(c.distance)} <span className="text-muted-foreground text-base font-normal">de {c.routeLength || '?'}</span>
          </p>
        </section>
      )}
      {post !== 'comando' && (
        <p className="text-muted-foreground bg-secondary rounded-2xl p-3 text-xs leading-snug">
          Seu painel destaca {LEMBRETE[post as 'remo']}. Para ver mais de outra função, pergunte a quem cuida dela:{' '}
          {outros
            .map((p) => {
              const d = dono(p)
              const pessoa = d ? Object.entries(visao?.quem ?? {}).find(([, c]) => c === d.id)?.[0] : undefined
              const nomeDela = pessoa ? visao?.nomes?.[pessoa] : undefined
              return `${LEMBRETE[p]} (${d && s.humans?.includes(d.id) ? `${CHARS[d.id].name}${nomeDela ? `, ${nomeDela}` : ''}` : 'o jogo cuida: pergunte a quem comanda'})`
            })
            .join('; ')}
          .
        </p>
      )}
    </>
  )
}

function donoDe(s: GameState, p: Post) {
  const pessoas = Object.values(s.crew)
  const postos: Post[] = s.mode === 'grupo' && (p === 'casco' || p === 'remo') ? ['remo', 'casco'] : [p]
  const candidatos = pessoas.filter((x) => postos.includes(x.post))
  return candidatos.find((x) => s.humans?.includes(x.id)) ?? candidatos[0]
}

/** Informação que fica com outra função: mostra com quem falar, sem revelar o número. */
function SoDoDono({ fn, titulo, visao }: { fn: 'provisoes' | 'casco'; titulo: string; visao?: VisaoBarco | null }) {
  const { state: s } = useGame()
  const dono = donoDe(s, fn)
  const humano = !!dono && !!s.humans?.includes(dono.id)
  const pessoa = dono ? Object.entries(visao?.quem ?? {}).find(([, c]) => c === dono.id)?.[0] : undefined
  const nomeDela = pessoa ? visao?.nomes?.[pessoa] : undefined
  return (
    <section className="bg-card flex flex-col items-center gap-3 rounded-2xl border p-6 text-center" aria-label={titulo}>
      <GameIcon name={POST_ICON[fn]} size={64} />
      <p className="font-heading text-lg font-semibold">{titulo} {fn === 'provisoes' ? 'fica' : 'ficam'} com {rotuloDaFuncao(fn, s.mode)}</p>
      <p className="text-muted-foreground text-sm leading-snug">
        {humano && dono ? `Pergunte a ${CHARS[dono.id].name}${nomeDela ? ` (${nomeDela})` : ''}.` : 'Pergunte a quem comanda.'}
      </p>
    </section>
  )
}
