'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { BASE } from '@/lib/asset'
import { abrirSala, conectar, retomarSala, etapaBarco, type Anfitriao, type Banco } from '@/lib/sala/transporte'
import {
  entrar,
  expulsar,
  MINUTOS_POR_PONTOS,
  mover,
  tirarDaPartida,
  liberarVolta,
  type ModoSala,
  voltarParaPartida,
  novaSala,
  podeComecar,
  porBarco,
  semBarco,
  sortear,
  TAM_MIN,
  type Lobby,
} from '@/lib/sala/lobby'
import { BotaoProfessor, Cartao, Icone, Pagina, Qr, Topo, urlEntrada, urlTelao } from './comum'
import { Resultados } from './resultados'
import { Telao } from './telao'
import { atualizarNomesRegistrados } from '@/lib/engine/nomes'
import { abrirEleicao, aplicarAcao, barcoDaPessoa, iniciarPartida, ler, repetirVotacao, sincronizar, visaoDe, type Partida } from '@/lib/sala/partida'

const CH = 'deriva-prof-sala'

export function Professor() {
  const [fase, setFase] = useState<'login' | 'preparar' | 'abrindo' | 'painel'>('login')
  const banco = useRef<Banco | null>(null)
  const [bancoPronto, setBancoPronto] = useState(false)
  const [guardada, setGuardada] = useState<string | null>(null)
  const [copia, setCopia] = useState<'ok' | 'manual' | null>(null)
  const [erro, setErro] = useState('')
  const [lobby, setLobby] = useState<Lobby | null>(null)
  const lobbyRef = useRef<Lobby | null>(null)
  const sala = useRef<Anfitriao | null>(null)
  const [aba, setAba] = useState<'sala' | 'resultados'>('sala')
  const partida = useRef<Partida | null>(null)
  const [versao, setVersao] = useState(0)
  const [modoEscolhido, setModoEscolhido] = useState<ModoSala>('ambos')
  const [telaoVisto, setTelaoVisto] = useState(0)
  const [agora, setAgora] = useState(Date.now())
  const vistos = useRef<Record<string, number>>({})
  const [painelAberto, setPainelAberto] = useState(false)
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 5000)
    return () => clearInterval(t)
  }, [])
  const telaoOnline = agora - telaoVisto < 30000

  // A foto é lida pelo transporte antes de cada confirmação, inclusive quando
  // o React ainda não desenhou a tela. Os barcos são persistidos separadamente.
  const capturar = useCallback(() => {
    const l = lobbyRef.current!
    const barcos: Partida['barcos'] = partida.current?.barcos || {}
    const visoes = Object.fromEntries(Object.entries(barcos).map(([n, b]) => [n, visaoDe(b)]))
    const andamento = l.fase === 'jogo' ? Object.entries(barcos).map(([n, b]) => {
      const x = ler(b, Number(n))
      return { barco: x.barco, fase: x.fase, ponto: x.ponto, pontos: x.pontos, desfecho: x.desfecho }
    }) : undefined
    return { privado: l, publico: andamento ? { ...l, andamento } : l, liberada: !!l.liberada && l.fase !== 'encerrada', barcos, visoes }
  }, [])

  const guardarPartida = useCallback(() => {
    sala.current?.publicar()
  }, [])

  /** Uma ação chegou de um celular: o cérebro (este aparelho) confere a permissão, aplica e publica o barco. */
  const aoAcao = useCallback(
    (acao: Record<string, any>, idJogo: string, etapa?: string) => {
      const l = lobbyRef.current
      const p = partida.current
      if (!l || !p || l.fase !== 'jogo' || l.pausada) return false
      const barco = barcoDaPessoa(l, idJogo)
      if (!barco || !p.barcos[barco]) return false
      if (etapa && etapa !== etapaBarco(barco, p.barcos[barco])) return false
      const r = aplicarAcao(p, barco, idJogo, acao)
      if (!r.ok) return false
      guardarPartida()
      setVersao((v) => v + 1)
      return true
    },
    [guardarPartida],
  )

  const comecar = () => {
    const l = lobbyRef.current
    if (!l || l.fase !== 'sala' || !podeComecar(l).ok) return
    partida.current = iniciarPartida(l)
    guardarPartida()
    mudar((x) => ({ ...x, fase: 'jogo' }))
  }

  const tirarPessoa = (id: string) => {
    const p = lobbyRef.current?.participantes.find(x => x.id === id)
    if (!p || !window.confirm(`Expulsar ${p.nome} da sala? A pessoa só volta quando você liberar a volta.`)) return
    mudar((l) => (l.fase === 'jogo' ? tirarDaPartida(l, id) : expulsar(l, id)))
  }
  const voltarPessoa = (id: string) => mudar((l) => voltarParaPartida(l, id))
  const refazerEleicao = (n: number) => {
    if (!partida.current) return
    abrirEleicao(partida.current, n)
    guardarPartida()
    setVersao((v) => v + 1)
  }
  const repetir = (n: number) => {
    if (!partida.current) return
    repetirVotacao(partida.current, n)
    guardarPartida()
    setVersao((v) => v + 1)
  }

  const aplicar = useCallback((l: Lobby) => {
    lobbyRef.current = l
    setLobby(l)
    // alguém foi tirado da partida, voltou ou mudou de barco: o jogo acerta quem é pessoa real
    if (l.fase === 'jogo' && partida.current) {
      const mudados = sincronizar(partida.current, l)
      if (mudados.length) {
        guardarPartida()
        setVersao((v) => v + 1)
      }
    }
    guardarPartida()
    try { localStorage.setItem(CH + ':' + l.codigo, JSON.stringify(l)) } catch {}
  }, [guardarPartida])

  const aoEntrar = useCallback(
    (nome: string, uid: string, reassumir: boolean, atual?: string, emoji?: string) => {
      const r = entrar(lobbyRef.current!, nome, reassumir, atual, emoji, uid)
      if (r.ok && r.id) vistos.current[r.id] = Date.now()
      if (r.ok && r.lobby !== lobbyRef.current) aplicar(r.lobby)
      return { ok: r.ok, id: r.id, erro: r.erro, cod: r.cod }
    },
    [aplicar],
  )

  const aoPing = useCallback((id: string) => { vistos.current[id] = Date.now() }, [])

  const abrir = useCallback(async (retomar: boolean, codigo?: string) => {
    setErro('')
    setFase('abrindo')
    try {
      const guardado = retomar ? codigo || sessionStorage.getItem(CH) || localStorage.getItem(CH) : null
      partida.current = null
      let s: Anfitriao | null = null
      if (guardado) {
        try {
          const salvo = localStorage.getItem(CH + ':' + guardado)
          lobbyRef.current = salvo ? { ...novaSala(guardado), ...JSON.parse(salvo) } : novaSala(guardado)
          s = await retomarSala(guardado, aoEntrar, aoAcao, aoPing)
          try {
            const salva = localStorage.getItem('deriva-partida:' + guardado)
            if (salva && lobbyRef.current?.fase === 'jogo') {
              const p = JSON.parse(salva) as Partida
              for (const b of Object.values(p.barcos)) b.estado = atualizarNomesRegistrados(b.estado)
              partida.current = p
            }
          } catch {}
        } catch {
          s = null
        }
      }
      if (retomar && !s) {
        setGuardada(null)
        throw new Error('Não foi possível retomar a sala guardada. Crie uma nova quando quiser.')
      }
      if (!s) {
        lobbyRef.current = novaSala('')
        s = await abrirSala('deriva-tripulacao', aoEntrar, aoAcao, modoEscolhido !== 'ambos', aoPing)
        lobbyRef.current = { ...novaSala(s.codigo), modo: modoEscolhido, liberada: modoEscolhido !== 'ambos' }
      }
      sala.current = s
      let remoto = false
      await s.iniciar(capturar, (l: Lobby, barcos) => {
        remoto = true
        lobbyRef.current = l
        partida.current = Object.keys(barcos).length ? { barcos } : null
      }, (texto, fim) => {
        setErro(texto)
        if (fim) { sala.current = null; setFase('preparar') }
      })
      if (guardado && !remoto && (!localStorage.getItem(CH + ':' + guardado) || (lobbyRef.current?.fase === 'jogo' && !partida.current))) {
        throw new Error('Esta sala antiga ainda depende da cópia no navegador de origem.')
      }
      s.ouvirTelao((d) => { if (d) setTelaoVisto(Date.now()) })
      try {
        localStorage.setItem(CH, s.codigo)
        sessionStorage.setItem(CH, s.codigo)
      } catch {}
      aplicar(lobbyRef.current!)
      setFase('painel')
    } catch (e) {
      sala.current?.cancelar()
      sala.current = null
      setErro((e as Error).message || 'Não consegui abrir a sala.')
      setFase('preparar')
    }
  }, [aoEntrar, aoAcao, aoPing, aplicar, capturar, modoEscolhido])

  const preparar = () => {
    try {
      const cod = sessionStorage.getItem(CH) || localStorage.getItem(CH)
      const salvo = cod && localStorage.getItem(CH + ':' + cod)
      setGuardada(cod && (!salvo || JSON.parse(salvo).fase !== 'encerrada') ? cod : null)
    } catch { setGuardada(null) }
    setFase('preparar')
  }

  const login = () => {
    setErro('')
    const b = banco.current
    if (!b) return
    b.entrarGoogleNoToque()
      .then(async (u) => {
        if (!(await b.ehMestre(u.email))) {
          await b.sair()
          setErro('Esta conta não está na lista de professores autorizados.')
          return
        }
        preparar()
      })
      .catch((e) => setErro(e?.code === 'auth/popup-closed-by-user' ? 'A janela do Google foi fechada.' : 'Não consegui entrar. Tente de novo.'))
  }

  useEffect(() => {
    let vivo = true
    conectar().then(async (b) => {
      if (!vivo) return
      banco.current = b
      const u = await b.usuario()
      if (u && await b.ehMestre(u.email) && vivo) preparar()
    }).catch(() => {
      if (vivo) setErro('Não foi possível conectar à sala. Recarregue para tentar de novo.')
    }).finally(() => { if (vivo && banco.current) setBancoPronto(true) })
    return () => { vivo = false }
  }, [])

  const mudar = (f: (l: Lobby) => Lobby) => aplicar(f(lobbyRef.current!))

  if (fase !== 'painel' || !lobby) {
    return (
      <Pagina>
        <Topo rotulo="Modo tripulação · professor" titulo="DERIVA" />
        <Cartao escuro>
          <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase">Conduzir</p>
          <h2 className="font-heading text-xl font-bold">{fase === 'login' ? 'Entrar como professor' : 'Organizar a sala'}</h2>
          <p className="text-muted-foreground text-sm">
            {fase === 'login' ? 'Entre com uma conta Google autorizada. A turma entra pelo código ou pelo QR, sem cadastro.' : 'Crie a sala para receber o QR e preparar a tripulação. A partida só começa quando você decidir.'}
          </p>
          {fase === 'abrindo' && <p role="status" className="text-sm">Abrindo a sala…</p>}
          {fase === 'login' && bancoPronto && <BotaoProfessor onClick={login}>Entrar com Google</BotaoProfessor>}
          {fase === 'login' && !bancoPronto && !erro && <p role="status" className="text-sm">Conectando…</p>}
          {fase === 'preparar' && <>
            <div role="radiogroup" aria-label="Como você vai conduzir" className="flex flex-col gap-2">
              <p className="text-sm font-medium">Como você vai conduzir?</p>
              {([['ambos', '📱🖥️', 'Celular + telão', 'Você comanda pelo celular e a turma vê o telão. A entrada só libera depois que o telão conectar.'], ['celular', '📱', 'Só celular', 'Sem telão. A entrada abre na hora, com QR e código no celular.'], ['telao', '🖥️', 'Só telão', 'O telão é o seu painel: comande pelo PC ou pela TV da sala.']] as const).map(([m, ic, t, d]) => (
                <button key={m} type="button" role="radio" aria-checked={modoEscolhido === m} onClick={() => setModoEscolhido(m)} className={`flex items-start gap-3 rounded-xl border p-3 text-left shadow-[inset_0_1px_0_#ffffff2b,0_4px_0_var(--edge),0_8px_14px_#0006] active:translate-y-[3px] active:shadow-[inset_0_2px_4px_#0005,0_1px_0_var(--edge)] transition-[transform,box-shadow] ${modoEscolhido === m ? 'border-primary bg-primary/20' : 'bg-[linear-gradient(180deg,#ffffff1c,#ffffff06)]'}`}>
                  <span className="text-2xl" aria-hidden="true">{ic}</span>
                  <span><b className="block text-sm">{t}</b><span className="text-muted-foreground text-xs">{d}</span></span>
                </button>
              ))}
            </div>
            <Button variant="outline" onClick={() => {
              const c = (window.prompt('Código da sua sala') || '').trim().toUpperCase()
              if (/^[A-Z0-9]{5}$/.test(c)) void abrir(true, c)
            }}>Retomar por código</Button>
            {guardada && <Button className="h-12" onClick={() => void abrir(true)}>Retomar a sala {guardada}</Button>}
            <Button className="h-12" variant={guardada ? 'outline' : 'default'} onClick={() => void abrir(false)}>{guardada ? 'Criar nova sala' : 'Criar sala'}</Button>
          </>}
          {erro && (
            <p role="alert" className="text-destructive text-sm">
              {erro}
            </p>
          )}
          <a href={`${BASE}/?tripulacao=1`} className="text-muted-foreground text-center text-sm underline underline-offset-4">
            Voltar
          </a>
        </Cartao>
      </Pagina>
    )
  }

  const pronto = podeComecar(lobby)
  const nSem = semBarco(lobby).length
  const modo = lobby.modo ?? 'celular'
  const entradaTravada = modo === 'ambos' && !telaoOnline
  const painel = (
    <Pagina>
      <Topo rotulo="Modo tripulação · professor" titulo={`Sala ${lobby.codigo}`} />
      {erro && <p role="alert">{erro}</p>}
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-xl border bg-black/20 p-1">
        {(['sala', 'resultados'] as const).map((a) => (
          <button
            key={a}
            role="tab"
            aria-selected={aba === a}
            onClick={() => setAba(a)}
            className={`h-11 rounded-lg text-sm font-semibold ${aba === a ? 'bg-primary/30' : 'text-muted-foreground'}`}
          >
            {a === 'sala' ? 'Sala e barcos' : 'Resultados'}
          </button>
        ))}
      </div>

      {lobby.fase === 'jogo' && <div className="bg-background sticky top-0 z-30 flex items-center gap-3 py-2">
        <Button className="h-11 min-w-0 flex-1" onClick={() => mudar(l => ({ ...l, pausada: !l.pausada }))}>
          {lobby.pausada ? 'Retomar partida' : 'Pausar partida'}
        </Button>
        {lobby.pausada && <p role="status" className="shrink-0 text-xs">Partida pausada</p>}
      </div>}
      {aba === 'resultados' ? (
        <Cartao>
          <Resultados lobby={lobby} onTirar={tirarPessoa} onVoltar={voltarPessoa} onNovaEleicao={refazerEleicao} onRepetir={repetir} leituras={partida.current ? Object.entries(partida.current.barcos).map(([n, b]) => ler(b, Number(n))) : []} />
        </Cartao>
      ) : (
        <>
          <Cartao>
            <div className="flex items-center gap-4">
              <Qr texto={urlEntrada(lobby.codigo)} className="h-24 w-24 shrink-0" />
              <div className="min-w-0">
                <p className="text-muted-foreground text-xs">Código da sala</p>
                <p className="font-mono text-4xl font-bold tracking-[0.2em]" data-testid="codigo">
                  {lobby.codigo}
                </p>
                <a href={urlTelao(lobby.codigo)} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1 text-sm underline underline-offset-4">
                  <Icone nome="sala-telao" tam={24} /> Abrir telão
                </a>
              </div>
            </div>
            <Button className="h-11" variant="outline" onClick={async () => {
              try { await navigator.clipboard.writeText(urlEntrada(lobby.codigo)); setCopia('ok') }
              catch { setCopia('manual') }
            }}>Copiar link de entrada</Button>
            {copia === 'ok' && <p role="status" className="text-xs">Link copiado.</p>}
            {copia === 'manual' && <input readOnly aria-label="Link de entrada para copiar" value={urlEntrada(lobby.codigo)} onFocus={(e) => e.currentTarget.select()} className="w-full rounded border bg-background/50 px-2 py-1 text-xs" />}
            {modo === 'ambos' && <p role="status" className="text-xs">{telaoOnline ? '🖥️ Telão conectado.' : '🖥️ Abra o telão com o código para poder liberar a entrada.'}</p>}
            <label className="flex items-center justify-between gap-3 text-sm">
              Liberar entrada
              <input
                type="checkbox"
                disabled={entradaTravada && !lobby.liberada}
                checked={lobby.liberada}
                onChange={(e) => {
                  mudar((l) => ({ ...l, liberada: e.target.checked }))
                }}
                className="h-6 w-6"
              />
            </label>
          </Cartao>

          <Cartao>
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold">Quem entrou ({lobby.participantes.length})</h2>
            </div>
            {lobby.participantes.length === 0 ? (
              <p className="text-muted-foreground text-sm">Ninguém entrou ainda. Mostre o QR ou o código no telão.</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {lobby.participantes.map((p) => (
                  <li key={p.id} className="flex items-center gap-2 text-sm">
                    <span className="min-w-0 flex-1 truncate">
                      <span aria-hidden="true">{p.emoji ?? '🙂'} </span>{p.nome}
                      {p.fora ? <span className="text-muted-foreground"> · fora</span> : null}
                      {(() => { const v = vistos.current[p.id]; const seg = v ? Math.round((agora - v) / 1000) : null; return seg == null || seg > 45 ? <span className="text-destructive text-xs"> · sem sinal{seg != null ? ` há ${seg >= 120 ? Math.round(seg / 60) + ' min' : seg + ' s'}` : ''}</span> : <span className="text-xs text-emerald-400"> · online</span> })()}
                    </span>
                    {lobby.barcos > 0 && lobby.fase === 'sala' && (
                      <select
                        aria-label={`Barco de ${p.nome}`}
                        value={p.barco ?? ''}
                        onChange={(e) => mudar((l) => mover(l, p.id, e.target.value ? Number(e.target.value) : null))}
                        className="bg-background/60 h-11 rounded-lg border px-2 text-xs"
                      >
                        <option value="">sem barco</option>
                        {Array.from({ length: lobby.barcos }, (_, i) => (
                          <option key={i + 1} value={i + 1}>
                            Barco {i + 1}
                          </option>
                        ))}
                      </select>
                    )}
                    {lobby.fase === 'jogo' && p.fora ? (
                      <button aria-label={`Recolocar ${p.nome} na partida`} onClick={() => voltarPessoa(p.id)} className="h-11 rounded-lg border px-2 text-xs">
                        Recolocar
                      </button>
                    ) : (
                      <button
                        aria-label={`Expulsar ${p.nome} da sala`}
                        onClick={() => tirarPessoa(p.id)}
                        className="text-destructive h-11 rounded-lg border px-2 text-xs"
                      >
                        Expulsar
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Cartao>

          {(lobby.banidos ?? []).length > 0 && (
            <Cartao>
              <h2 className="font-heading text-lg font-bold">Quem foi expulso</h2>
              <ul className="flex flex-col gap-1">
                {(lobby.banidos ?? []).map((b) => (
                  <li key={b.uid} className="flex items-center gap-2 text-sm">
                    <span className="min-w-0 flex-1 truncate"><span aria-hidden="true">{b.emoji ?? '🙂'} </span>{b.nome}</span>
                    <button aria-label={`Liberar a volta de ${b.nome}`} onClick={() => mudar((l) => liberarVolta(l, b.uid))} className="h-11 rounded-lg border border-white/20 bg-[linear-gradient(180deg,#ffffff1c,#ffffff06)] px-2 text-xs shadow-[inset_0_1px_0_#ffffff2b,0_4px_0_var(--edge),0_8px_14px_#0006] active:translate-y-[3px] active:shadow-[inset_0_2px_4px_#0005,0_1px_0_var(--edge)] transition-[transform,box-shadow]">Liberar volta</button>
                  </li>
                ))}
              </ul>
            </Cartao>
          )}

          <Cartao>
            <h2 className="font-heading text-lg font-bold">Trajeto</h2>
            <p className="text-muted-foreground text-xs">Sai sempre da Ilha do Recomeço e chega ao continente. As ilhas do meio são sorteadas e valem para todos os barcos.</p>
            <div className="grid grid-cols-3 gap-2">
              {([3, 4, 5] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={lobby.pontos === n}
                  disabled={lobby.fase !== 'sala'}
                  onClick={() => mudar((l) => ({ ...l, pontos: n }))}
                  className={`flex min-h-16 flex-col items-center justify-center rounded-lg border text-sm font-medium shadow-[inset_0_1px_0_#ffffff2b,0_4px_0_var(--edge),0_8px_14px_#0006] active:translate-y-[3px] ${lobby.pontos === n ? 'border-accent bg-accent/20' : 'border-white/20 bg-[linear-gradient(180deg,#ffffff1c,#ffffff06)]'}`}
                >
                  <span>{n} pontos</span>
                  <span className="text-muted-foreground text-[11px] font-normal">{n - 2} {n - 2 === 1 ? 'ilha' : 'ilhas'} no meio</span>
                  <span className="text-muted-foreground text-[11px] font-normal">{MINUTOS_POR_PONTOS[n]} min</span>
                </button>
              ))}
            </div>
            <Button variant="outline" className="h-11" disabled={lobby.fase !== 'sala'} onClick={() => mudar((l) => ({ ...l, semente: Math.floor(Math.random() * 2 ** 31) }))}>
              Sortear outro trajeto
            </Button>
          </Cartao>

          <Cartao>
            <h2 className="font-heading text-lg font-bold">Barcos</h2>
            <p className="text-sm text-muted-foreground">O sistema divide a turma em barcos de 3 a 5 pessoas, equilibrados, conforme quem entrou.</p>
            <Button className="h-12" disabled={lobby.participantes.length < TAM_MIN || lobby.fase !== 'sala'} onClick={() => mudar((l) => sortear(l))}>
              {lobby.barcos ? 'Sortear de novo' : 'Sortear os barcos'}
            </Button>
            {lobby.barcos > 0 && (
              <ul className="grid grid-cols-2 gap-2">
                {Array.from({ length: lobby.barcos }, (_, i) => i + 1).map((b) => (
                  <li key={b} className="bg-background/50 rounded-xl border p-2 text-sm">
                    <b>Barco {b}</b> <span className="text-muted-foreground">({porBarco(lobby, b).length})</span>
                    <div className="text-muted-foreground text-xs">{porBarco(lobby, b).map((p) => `${p.emoji ?? ''} ${p.nome}`.trim()).join(', ')}</div>
                  </li>
                ))}
              </ul>
            )}
            {nSem > 0 && lobby.barcos > 0 && <p className="text-muted-foreground text-xs">{nSem === 1 ? '1 pessoa sem barco.' : `${nSem} pessoas sem barco.`}</p>}
          </Cartao>

          <Cartao>
            <Button className="h-12" disabled={!pronto.ok || lobby.fase !== 'sala'} onClick={comecar}>
              Começar a partida
            </Button>
            {!pronto.ok && <p className="text-muted-foreground text-xs">{pronto.motivo}</p>}
            {lobby.fase === 'jogo' && (
              <p className="text-sm">
                Partida em andamento: {lobby.pontos} pontos, trajeto sorteado igual para todos os barcos. Acompanhe na aba Resultados.
              </p>
            )}
            {lobby.fase === 'encerrada' ? (
              <Button
                className="h-11"
                onClick={async () => {
                  const cod = lobby.codigo
                  try { await sala.current?.encerrar() } catch { return }
                  sala.current = null
                  for (const k of [CH, CH + ':' + cod, 'deriva-partida:' + cod]) {
                    try { localStorage.removeItem(k); sessionStorage.removeItem(k) } catch {}
                  }
                  partida.current = null
                  setLobby(null as never)
                  void abrir(false)
                }}
              >
                Abrir nova sala
              </Button>
            ) : (
              <Button variant="outline" className="h-11" onClick={async () => { try { await sala.current?.encerrar() } catch { return } sala.current = null; setLobby(null); preparar() }}>
                Sair sem encerrar
              </Button>
            )}
            {lobby.fase !== 'encerrada' && (
              <Button
                variant="destructive"
                className="h-11"
                onClick={() => {
                  if (window.confirm('Encerrar a aula? Celulares e telão vão mostrar que a aula acabou.')) mudar((l) => ({ ...l, fase: 'encerrada', liberada: false }))
                }}
              >
                Encerrar aula
              </Button>
            )}
          </Cartao>
        </>
      )}
    </Pagina>
  )
  // Só telão: o telão é o painel. Os controles ficam num menu recolhível que a turma não vê.
  if (modo === 'telao') {
    return (
      <>
        <Telao codigoInicial={lobby.codigo} />
        <button
          type="button"
          onClick={() => setPainelAberto((a) => !a)}
          aria-expanded={painelAberto}
          className="bg-background/80 fixed bottom-3 left-3 z-[60] h-11 rounded-xl border px-4 text-sm font-semibold opacity-60 hover:opacity-100"
        >
          {painelAberto ? 'Fechar painel' : '☰ Painel do professor'}
        </button>
        {painelAberto && <div className="bg-background fixed inset-0 z-50 overflow-auto pb-16">{painel}</div>}
      </>
    )
  }
  return painel
}
