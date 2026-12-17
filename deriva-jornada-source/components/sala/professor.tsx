'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { CHARS } from '@/lib/engine/data'
import { BASE } from '@/lib/asset'
import { abrirSala, conectar, retomarSala, type Anfitriao, type Banco } from '@/lib/sala/transporte'
import {
  entrar,
  expulsar,
  MINUTOS_POR_PONTOS,
  mover,
  tirarDaPartida,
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
  const salvarEm = useRef<ReturnType<typeof setTimeout> | 0>(0)

  const salvarAgora = useCallback(() => {
    if (salvarEm.current) clearTimeout(salvarEm.current)
    salvarEm.current = 0
    const l = lobbyRef.current
    if (!l || !partida.current) return
    try {
      localStorage.setItem('deriva-partida:' + l.codigo, JSON.stringify(partida.current))
    } catch {
      setErro('A memória deste navegador está cheia. Mantenha o painel aberto até o final da aula.')
    }
  }, [])
  const guardarPartida = useCallback(() => {
    if (!salvarEm.current) salvarEm.current = setTimeout(salvarAgora, 1000)
  }, [salvarAgora])
  useEffect(() => {
    const guardarPendente = () => { if (salvarEm.current) salvarAgora() }
    window.addEventListener('pagehide', guardarPendente)
    return () => window.removeEventListener('pagehide', guardarPendente)
  }, [salvarAgora])

  const publicarBarcos = useCallback((so?: number) => {
    const p = partida.current
    if (!p || !sala.current) return
    for (const [n, b] of Object.entries(p.barcos)) if (so == null || Number(n) === so) sala.current.publicarBarco(Number(n), visaoDe(b), b.estado.boatSummary)
  }, [])

  /** Uma ação chegou de um celular: o cérebro (este aparelho) confere a permissão, aplica e publica o barco. */
  const aoAcao = useCallback(
    (acao: Record<string, any>, idJogo: string) => {
      const l = lobbyRef.current
      const p = partida.current
      if (!l || !p || l.fase !== 'jogo' || l.pausada) return
      const barco = barcoDaPessoa(l, idJogo)
      if (!barco) return
      const r = aplicarAcao(p, barco, idJogo, acao)
      if (!r.ok) return
      if (acao.type === 'SET_BOAT_SUMMARY') salvarAgora()
      else guardarPartida()
      publicarBarcos(barco)
      setVersao((v) => v + 1)
    },
    [publicarBarcos, guardarPartida, salvarAgora],
  )

  const comecar = () => {
    const l = lobbyRef.current
    if (!l || l.fase !== 'sala' || !podeComecar(l).ok) return
    partida.current = iniciarPartida(l)
    publicarBarcos()
    guardarPartida()
    mudar((x) => ({ ...x, fase: 'jogo' }))
  }

  const tirarPessoa = (id: string) => {
    const p = lobbyRef.current?.participantes.find(x => x.id === id)
    if (!p || !window.confirm(`Expulsar ${p.nome} da sala? A pessoa poderá voltar pelo mesmo código.`)) return
    mudar((l) => (l.fase === 'jogo' ? tirarDaPartida(l, id) : expulsar(l, id)))
  }
  const voltarPessoa = (id: string) => mudar((l) => voltarParaPartida(l, id))
  const refazerEleicao = (n: number) => {
    if (!partida.current) return
    abrirEleicao(partida.current, n)
    publicarBarcos(n)
    guardarPartida()
    setVersao((v) => v + 1)
  }
  const repetir = (n: number) => {
    if (!partida.current) return
    repetirVotacao(partida.current, n)
    publicarBarcos(n)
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
        mudados.forEach((n) => publicarBarcos(n))
        guardarPartida()
        setVersao((v) => v + 1)
      }
    }
    try {
      localStorage.setItem(CH + ':' + l.codigo, JSON.stringify(l))
    } catch {}
  }, [publicarBarcos, guardarPartida])

  // publica para o telão e para os celulares sempre que a sala muda
  useEffect(() => {
    if (!lobby || !sala.current) return
    const p = partida.current
    const andamento = lobby.fase === 'jogo' && p
      ? Object.entries(p.barcos).map(([n, b]) => {
          const x = ler(b, Number(n))
          return { barco: x.barco, fase: x.fase, ponto: x.ponto, pontos: x.pontos, desfecho: x.desfecho }
        })
      : undefined
    sala.current.publicar(andamento ? { ...lobby, andamento } : lobby)
  }, [lobby, versao])

  const aoEntrar = useCallback(
    (nome: string, _uid: string, reassumir: boolean, atual?: string, codigoTroca?: string) => {
      const l = lobbyRef.current!
      // Quem volta no mesmo aparelho já tem vínculo. Somente o professor
      // pode transferir um lugar existente para outra identidade.
      if (reassumir && !l.participantes.some(p => p.id === atual) &&
          l.participantes.some(p => p.nome.trim().toLowerCase() === nome.trim().toLowerCase()) &&
          (!codigoTroca || !window.confirm(`Outro aparelho solicitou o lugar de ${nome}. Confira se ele mostra o código ${codigoTroca}. Transferir o acesso?`))) {
        return { ok: false, erro: 'O professor não confirmou a troca de aparelho.' }
      }
      const r = entrar(l, nome, reassumir, atual)
      if (r.ok && r.lobby !== lobbyRef.current) aplicar(r.lobby)
      return { ok: r.ok, id: r.id, erro: r.erro, cod: r.cod }
    },
    [aplicar],
  )

  const abrir = useCallback(async (retomar: boolean) => {
    setErro('')
    setFase('abrindo')
    try {
      let guardado = retomar ? sessionStorage.getItem(CH) || localStorage.getItem(CH) : null
      if (guardado) {
        try {
          const salvo0 = localStorage.getItem(CH + ':' + guardado)
          if (salvo0 && JSON.parse(salvo0).fase === 'encerrada') {
            // sala encerrada não volta: a próxima aula começa numa sala nova
            for (const k of [CH, CH + ':' + guardado, 'deriva-partida:' + guardado]) {
              try { localStorage.removeItem(k); sessionStorage.removeItem(k) } catch {}
            }
            guardado = null
          }
        } catch {}
      }
      let s: Anfitriao | null = null
      if (guardado) {
        try {
          const salvo = localStorage.getItem(CH + ':' + guardado)
          lobbyRef.current = salvo ? { ...novaSala(guardado), ...JSON.parse(salvo) } : novaSala(guardado)
          s = await retomarSala(guardado, aoEntrar, aoAcao)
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
        s = await abrirSala('deriva-tripulacao', aoEntrar, aoAcao)
        lobbyRef.current = novaSala(s.codigo)
      }
      sala.current = s
      try {
        localStorage.setItem(CH, s.codigo)
      } catch {}
      aplicar(lobbyRef.current!)
      publicarBarcos()
      setFase('painel')
    } catch (e) {
      setErro((e as Error).message || 'Não consegui abrir a sala.')
      setFase('preparar')
    }
  }, [aoEntrar, aoAcao, aplicar, publicarBarcos])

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
  return (
    <Pagina>
      <Topo rotulo="Modo tripulação · professor" titulo={`Sala ${lobby.codigo}`} />
      {erro && <p role="alert" className="text-destructive text-sm">{erro}</p>}
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-xl border bg-black/20 p-1">
        {(['sala', 'resultados'] as const).map((a) => (
          <button
            key={a}
            role="tab"
            aria-selected={aba === a}
            onClick={() => setAba(a)}
            className={`h-10 rounded-lg text-sm font-semibold ${aba === a ? 'bg-primary/30' : 'text-muted-foreground'}`}
          >
            {a === 'sala' ? 'Sala e barcos' : 'Resultados'}
          </button>
        ))}
      </div>

      {lobby.fase === 'jogo' && <div className="bg-background sticky top-0 z-30 flex items-center gap-3 py-2">
        <Button className="h-11 w-full" onClick={() => mudar(l => ({ ...l, pausada: !l.pausada }))}>
          {lobby.pausada ? 'Retomar partida' : 'Pausar partida'}
        </Button>
        {lobby.pausada && <p role="status" className="shrink-0 text-xs">Partida pausada</p>}
      </div>}
      {aba === 'resultados' ? (
        <Cartao>
          <Resultados lobby={lobby} onTirar={tirarPessoa} onVoltar={voltarPessoa} onNovaEleicao={refazerEleicao} onRepetir={repetir} leituras={partida.current ? Object.entries(partida.current.barcos).map(([n, b]) => ler(b, Number(n))) : []} />
          {partida.current && <RegistroDocente partida={partida.current} lobby={lobby} />}
        </Cartao>
      ) : (
        <>
          <Cartao>
            <div className="flex items-center gap-4">
              <Qr texto={urlEntrada(lobby.codigo)} className="h-32 w-32 shrink-0" />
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
            <label className="flex items-center justify-between gap-3 text-sm">
              Entrada liberada
              <input
                type="checkbox"
                checked={lobby.liberada}
                onChange={(e) => {
                  mudar((l) => ({ ...l, liberada: e.target.checked }))
                  sala.current?.entradaLiberada(e.target.checked)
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
                      {p.nome}
                      {p.fora ? <span className="text-muted-foreground"> · fora</span> : null}
                    </span>
                    {lobby.barcos > 0 && lobby.fase === 'sala' && (
                      <select
                        aria-label={`Barco de ${p.nome}`}
                        value={p.barco ?? ''}
                        onChange={(e) => mudar((l) => mover(l, p.id, e.target.value ? Number(e.target.value) : null))}
                        className="bg-background/60 h-9 rounded-lg border px-2 text-xs"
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
                      <button aria-label={`Recolocar ${p.nome} na partida`} onClick={() => voltarPessoa(p.id)} className="h-9 rounded-lg border px-2 text-xs">
                        Recolocar
                      </button>
                    ) : (
                      <button
                        aria-label={`Expulsar ${p.nome} da sala`}
                        onClick={() => tirarPessoa(p.id)}
                        className="text-destructive h-9 rounded-lg border px-2 text-xs"
                      >
                        Expulsar
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Cartao>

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
                    <div className="text-muted-foreground text-xs">{porBarco(lobby, b).map((p) => p.nome).join(', ')}</div>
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
                onClick={() => {
                  const cod = lobby.codigo
                  try { sala.current?.encerrar() } catch {}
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
              <Button
                variant="destructive"
                className="h-11"
                onClick={() => {
                  if (window.confirm('Encerrar a sala? Todos saem.')) mudar((l) => ({ ...l, fase: 'encerrada', liberada: false }))
                }}
              >
                Encerrar sala
              </Button>
            )}
          </Cartao>
        </>
      )}
    </Pagina>
  )
}


/** Só no aparelho do professor. Desmonta os dados ao ocultar ou trocar de aba. */
function RegistroDocente({ partida, lobby }: { partida: Partida; lobby: Lobby }) {
  const [aberto, mostrar] = useState(false)
  useEffect(() => {
    const fechar = () => mostrar(false)
    window.addEventListener('blur', fechar)
    document.addEventListener('visibilitychange', fechar)
    return () => {
      window.removeEventListener('blur', fechar)
      document.removeEventListener('visibilitychange', fechar)
    }
  }, [])
  const finalizados = Object.entries(partida.barcos).filter(([, b]) => b.estado.phase === 'ending')
  if (!finalizados.length) return null
  const nome = (id?: string) => lobby.participantes.find(p => p.id === id)?.nome
  return <section className="mt-3 flex flex-col gap-3 border-t pt-3 text-sm">
    <h3 className="font-heading text-lg font-semibold">Registro reservado ao professor</h3>
    <p>Votos individuais e sínteses dos barcos que terminaram. Interrompa a projeção antes de abrir.</p>
    <button type="button" className="bg-secondary min-h-11 rounded-xl border px-4 py-2" aria-expanded={aberto} onClick={() => mostrar(!aberto)}>
      {aberto ? 'Ocultar registros' : 'Exibir em tela privada'}
    </button>
    {aberto && finalizados.map(([n, b]) => {
      const votacoes = b.estado.decisions.filter(d => d.vote)
      const eleicao = b.eleicao?.resultado ? Object.entries(b.eleicao.votos) : []
      return <div key={n} className="bg-card flex flex-col gap-2 rounded-xl border p-3">
        <h4 className="font-semibold">Barco {n}</h4>
        {b.estado.boatSummary && <p style={{ overflowWrap: 'anywhere' }}>Síntese do barco · {b.estado.boatSummary.text}</p>}
        {eleicao.length > 0 && <div>
          <b>Última eleição do comando</b>
          {eleicao.map(([id, voto]) => <p key={id}>{nome(id) ?? 'Participante'} · {CHARS[voto].name}</p>)}
        </div>}
        {votacoes.map(d => <div key={d.id}>
          <b>{d.when} · {d.vote!.question}</b>
          {d.vote!.ballots.filter(v => v.reason === 'voto de quem comanda' || v.reason === 'voto da própria pessoa').map(v => {
            const id = Object.keys(b.quem).find(p => b.quem[p] === v.who)
            return <p key={v.who}>{nome(id) ?? CHARS[v.who].name} · {v.choice}</p>
          })}
        </div>)}
        {!eleicao.length && !votacoes.length && <p>Sem votações registradas.</p>}
      </div>
    })}
  </section>
}
