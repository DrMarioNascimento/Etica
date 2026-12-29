'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { BASE } from '@/lib/asset'
import { entrarNaSala, enviarPing, lerSala, normalizar, ouvirEstado } from '@/lib/sala/transporte'
import { EMOJIS, porBarco, type Lobby } from '@/lib/sala/lobby'
import { Cartao, Icone, Pagina, Topo } from './comum'
import { Tripulante } from './tripulante'

function JogadorCore({ codigoInicial, auto, aoEntrou, aoMudarId }: { codigoInicial: string; auto?: string; aoEntrou: (codigo: string) => void; aoMudarId: (dentro: boolean, codigo: string) => void }) {
  const [codigo, setCodigo] = useState(normalizar(codigoInicial))
  const [nome, setNome] = useState(auto || '')
  const [emoji, setEmoji] = useState('')
  const [erro, setErro] = useState('')
  const [id, setId] = useState<string | null>(null)
  const [lobby, setLobby] = useState<Lobby | null>(null)
  const [pedeConfirmar, setPedeConfirmar] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const chave = (c: string) => 'deriva-aluno-' + c

  const entrar = useCallback(
    async (reassumir: boolean, c = codigo, n = nome, em = emoji) => {
      setOcupado(true)
      setErro('')
      setPedeConfirmar(false)
      try {
        const novo = await entrarNaSala(c, n.trim(), reassumir, em || undefined)
        try {
          if (!auto) localStorage.setItem('deriva-nome', n.trim())
          if (!auto && em) localStorage.setItem('deriva-emoji', em)
          sessionStorage.setItem(chave(c), novo)
        } catch {}
        setId(novo)
        aoEntrou(c)
      } catch (e) {
        const er = e as Error & { cod?: number }
        if (er.cod === 412) setPedeConfirmar(true)
        else setErro(er.message || 'Não foi possível entrar.')
      }
      setOcupado(false)
    },
    [codigo, nome, emoji],
  )

  useEffect(() => {
    let salvo: string | null = null
    try {
      salvo = auto ? null : sessionStorage.getItem(chave(normalizar(codigoInicial)))
      if (!auto && !nome) setNome(localStorage.getItem('deriva-nome') || '')
      if (!auto) setEmoji(localStorage.getItem('deriva-emoji') || '')
    } catch {}
    if (salvo) setId(salvo)
    else if (auto && codigoInicial.length === 5) {
      const usados = new Set<string>()
      const k = Number(new URLSearchParams(window.location.search).get('em'))
      const em = EMOJIS[(Number.isFinite(k) && k >= 0 ? k : Math.floor(Math.random() * EMOJIS.length)) % EMOJIS.length]
      setEmoji(em)
      void usados
      entrar(true, normalizar(codigoInicial), auto, em)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Simulador: a pessoa simulada chega antes de a entrada ser liberada (o telão do simulador é o que destrava a sala).
  // Ela tenta de novo a cada 3 s, até entrar. O relógio não depende de a mensagem de erro mudar.
  const parada = useRef({ erro: '', ocupado: false })
  parada.current = { erro, ocupado }
  useEffect(() => {
    if (!auto || id || codigo.length !== 5 || !emoji) return
    const t = setInterval(() => {
      if (parada.current.erro && !parada.current.ocupado) void entrar(true, codigo, auto, emoji)
    }, 3000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, id, codigo, emoji])

  useEffect(() => {
    if (!id && codigo.length !== 5) return
    let off: (() => void) | undefined
    let vivo = true
    ouvirEstado<Lobby>(codigo, setLobby).then((f) => (vivo ? (off = f) : f()))
    return () => { vivo = false; off?.() }
  }, [id, codigo])

  // sinal de vida: o professor vê quem está online
  useEffect(() => {
    if (!id) return
    const f = () => void enviarPing(codigo).catch(() => {})
    f()
    const t = setInterval(f, 20000)
    return () => clearInterval(t)
  }, [id, codigo])

  useEffect(() => { aoMudarId(!!id, codigo) }, [id, codigo, aoMudarId])
  const usados = new Set((lobby?.participantes ?? []).map((p) => p.emoji).filter(Boolean) as string[])
  const todosUsados = (lobby?.participantes.length ?? 0) >= EMOJIS.length
  useEffect(() => { if (!id && emoji && !todosUsados && usados.has(emoji)) setEmoji('') }, [id, emoji, todosUsados, lobby]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!id) {
    return (
      <Pagina>
        <Topo rotulo="Modo tripulação" titulo="DERIVA" />
        <Cartao>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase">Participar</p>
              <h2 className="font-heading text-xl font-bold">Entrar com o código</h2>
            </div>
            <Icone nome="sala-participar" tam={56} />
          </div>
          <input
            value={codigo}
            onChange={(e) => setCodigo(normalizar(e.target.value))}
            maxLength={5}
            placeholder="CÓDIGO"
            autoComplete="off"
            autoCapitalize="characters"
            aria-label="Código da sala"
            className="bg-background/60 h-14 w-full rounded-xl border px-4 text-center font-mono text-2xl tracking-[0.4em] uppercase"
          />
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={24}
            placeholder="Seu nome"
            autoComplete="given-name"
            aria-label="Seu nome"
            className="bg-background/60 h-12 w-full rounded-xl border px-4 text-base"
          />
          <div>
            <p className="mb-1 text-sm font-medium">Escolha a sua figurinha</p>
            <div role="radiogroup" aria-label="Figurinha" className="grid grid-cols-8 gap-1">
              {EMOJIS.map((e) => {
                const ocupado0 = !todosUsados && usados.has(e)
                return (
                  <button
                    key={e}
                    type="button"
                    role="radio"
                    aria-checked={emoji === e}
                    disabled={ocupado0}
                    onClick={() => setEmoji(e)}
                    className={`grid aspect-square place-content-center rounded-lg border text-xl shadow-[inset_0_1px_0_#ffffff2b,0_4px_0_var(--edge),0_8px_14px_#0006] active:translate-y-[3px] active:shadow-[inset_0_2px_4px_#0005,0_1px_0_var(--edge)] transition-[transform,box-shadow] ${emoji === e ? 'border-primary bg-primary/30' : 'bg-[linear-gradient(180deg,#ffffff1c,#ffffff06)]'} ${ocupado0 ? 'opacity-25' : ''}`}
                  >
                    {e}
                  </button>
                )
              })}
            </div>
          </div>
          <Button size="lg" className="h-12 w-full text-base" disabled={ocupado || codigo.length < 5 || nome.replace(/[^\p{L}]/gu, '').length < 2 || !emoji} onClick={() => entrar(false)}>
            {ocupado ? 'Entrando…' : 'Entrar'}
          </Button>
          {erro && (
            <p role="alert" className="text-destructive text-sm">
              {erro}
            </p>
          )}
          {pedeConfirmar && (
            <div className="bg-background/60 flex flex-col gap-2 rounded-xl border p-3">
              <p className="text-sm font-medium">Já existe “{nome.trim()}” na sala. Pode ser você voltando.</p>
              <Button className="h-11" onClick={() => entrar(true)}>
                Sou eu, voltar
              </Button>
              <Button variant="outline" className="h-11" onClick={() => setPedeConfirmar(false)}>
                Não sou eu, mudar o nome
              </Button>
            </div>
          )}
          <p className="text-muted-foreground text-xs">Não precisa de cadastro. Nome com pelo menos 2 letras.</p>
        </Cartao>
        <a href={`${BASE}/?tripulacao=1`} className="text-muted-foreground text-center text-sm underline underline-offset-4">
          Voltar
        </a>
      </Pagina>
    )
  }

  const eu = lobby?.participantes.find((p) => p.id === id)
  if (lobby && !eu) {
    return (
      <Pagina>
        <Topo rotulo="Modo tripulação" titulo="Sala" />
        <Cartao>
          <h2 className="font-heading text-xl font-bold">Você saiu desta sala</h2>
          <p className="text-muted-foreground text-sm">O professor tirou você da sala ou a sala foi reiniciada. Se foi engano, entre de novo com o mesmo nome.</p>
          <Button
            className="h-12"
            onClick={() => {
              try {
                sessionStorage.removeItem(chave(codigo))
              } catch {}
              setId(null)
              setLobby(null)
            }}
          >
            Entrar de novo
          </Button>
        </Cartao>
      </Pagina>
    )
  }
  if (lobby?.fase === 'encerrada') {
    return (
      <Pagina>
        <Topo rotulo={`Sala ${codigo}`} titulo="A sala foi encerrada" />
        <Cartao>
          <p className="text-sm">O professor encerrou esta sala. Valeu por jogar.</p>
          <Button className="h-12" onClick={() => { try { sessionStorage.removeItem(chave(normalizar(codigo))) } catch {} ; window.location.href = window.location.pathname }}>Voltar ao início</Button>
        </Cartao>
      </Pagina>
    )
  }
  if (lobby?.fase === 'jogo' && eu?.fora) {
    return (
      <Pagina>
        <Topo rotulo={`Sala ${codigo}`} titulo={`Olá, ${eu.nome}`} />
        <Cartao>
          <div className="flex items-center gap-3">
            <Icone nome="ampulheta" tam={48} />
            <div>
              <h2 className="font-heading text-lg font-bold">Você está fora da partida</h2>
              <p className="text-muted-foreground text-sm">O professor tirou você por enquanto, por exemplo por problema de conexão. Seu lugar no Barco {eu.barco} está guardado.</p>
            </div>
          </div>
          <Button className="h-12" disabled={ocupado} onClick={() => entrar(true, codigo, eu.nome)}>
            Voltar para o meu barco
          </Button>
        </Cartao>
      </Pagina>
    )
  }
  if (lobby?.fase === 'jogo' && eu?.barco) return <>
    {lobby.pausada && <div role="status" className="bg-background fixed inset-0 z-[999] grid place-content-center p-4 text-center">
      <h2 className="font-heading text-xl font-bold">Partida pausada</h2>
      <p className="text-sm">Aguarde quem conduz retomar.</p>
    </div>}
    <div inert={Boolean(lobby.pausada)}><Tripulante bot={!!auto && !lobby.pausada} codigo={codigo} barco={eu.barco} eu={id} nomes={porBarco(lobby, eu.barco).map((p) => p.nome)} /></div>
  </>
  const equipe = eu?.barco ? porBarco(lobby!, eu.barco) : []
  return (
    <Pagina>
      <Topo rotulo={`Sala ${codigo}`} titulo={eu ? `Olá, ${eu.nome}` : 'Conectando…'} />
      {!eu?.barco ? (
        <Cartao>
          <div className="flex items-center gap-3">
            <Icone nome="ampulheta" tam={48} />
            <div>
              <h2 className="font-heading text-lg font-bold">Você está na sala</h2>
              <p className="text-muted-foreground text-sm">Aguarde: o professor vai formar os barcos.</p>
            </div>
          </div>
          <p className="text-muted-foreground text-sm">{lobby ? `${lobby.participantes.length} ${lobby.participantes.length === 1 ? 'pessoa' : 'pessoas'} na sala.` : ''}</p>
        </Cartao>
      ) : (
        <Cartao>
          <div className="flex items-center gap-3">
            <Icone nome="bote-carregado" tam={56} />
            <div>
              <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase">Seu barco</p>
              <h2 className="font-heading text-2xl font-bold">Barco {eu.barco}</h2>
            </div>
          </div>
          <ul className="flex flex-wrap gap-2">
            {equipe.map((p) => (
              <li key={p.id} className={`rounded-full border px-3 py-1 text-sm ${p.id === id ? 'bg-primary/30 border-primary font-semibold' : 'bg-card'}`}>
                {p.nome}
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground text-sm">
            {lobby?.fase === 'jogo' ? 'A partida começou.' : 'Aguarde o professor começar a partida.'}
          </p>
        </Cartao>
      )}
    </Pagina>
  )
}

export async function salaExiste(c: string) {
  return !!(await lerSala(c).catch(() => null))
}

const MANUAL = [
  ['⛵', 'Você vive o papel de uma pessoa da tripulação de um barco, junto com 3 a 5 pessoas da sua turma.'],
  ['🧭', 'Cada pessoa tem uma função no barco. Quem comanda dá as ordens. Se o comando for posto em dúvida, o barco decide por votação.'],
  ['💧', 'Água, comida, madeira e tempo acabam. Cada escolha gasta alguma coisa, e o mar não volta atrás.'],
  ['👀', 'O seu celular mostra o que a sua função enxerga. Conversem com a tripulação antes de decidir.'],
  ['❓', 'No fim, a viagem mostra o que cada decisão deixou para trás. Será que o seu barco chega inteiro?'],
]

export function Jogador({ codigoInicial, auto }: { codigoInicial: string; auto?: string }) {
  const [manualAberto, setManualAberto] = useState(false)
  const [dentro, setDentro] = useState(false)
  const aoEntrou = useCallback((c: string) => {
    try { if (sessionStorage.getItem('deriva-manual-' + c)) return } catch {}
    setManualAberto(true)
  }, [])
  const aoMudarId = useCallback((d: boolean) => setDentro(d), [])
  const [codigoManual, setCodigoManual] = useState(normalizar(codigoInicial))
  const fechar = () => {
    try { sessionStorage.setItem('deriva-manual-' + codigoManual, '1') } catch {}
    setManualAberto(false)
  }
  return (
    <>
      <JogadorCore codigoInicial={codigoInicial} auto={auto} aoEntrou={(c) => { setCodigoManual(c); if (!auto) aoEntrou(c) }} aoMudarId={(d, c) => { aoMudarId(d); setCodigoManual(c) }} />
      {dentro && !auto && (
        <button type="button" aria-label="Manual do jogo" onClick={() => setManualAberto(true)} className="bg-background/80 fixed top-2 right-2 z-40 grid size-9 place-content-center rounded-full border font-serif text-lg italic">
          i
        </button>
      )}
      {manualAberto && (
        <div role="dialog" aria-modal="true" aria-label="Manual do jogo" className="bg-background/95 fixed inset-0 z-[1000] grid place-content-center overflow-auto p-4">
          <div className="bg-card mx-auto flex w-full max-w-sm flex-col gap-3 rounded-2xl border p-5">
            <h2 className="font-heading text-2xl font-bold">Antes de zarpar</h2>
            <ul className="flex flex-col gap-2 text-sm">
              {MANUAL.map(([ic, t]) => (
                <li key={t} className="flex gap-2"><span aria-hidden="true">{ic}</span><span>{t}</span></li>
              ))}
            </ul>
            <Button className="h-12" onClick={fechar}>Entendi</Button>
          </div>
        </div>
      )}
    </>
  )
}
