'use client'

import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { BASE } from '@/lib/asset'
import { entrarNaSala, gerarCodigo, lerSala, normalizar, ouvirEstado } from '@/lib/sala/transporte'
import { porBarco, type Lobby } from '@/lib/sala/lobby'
import { Cartao, Icone, Pagina, Topo } from './comum'
import { Tripulante } from './tripulante'

export function Jogador({ codigoInicial, auto }: { codigoInicial: string; auto?: string }) {
  const [codigo, setCodigo] = useState(normalizar(codigoInicial))
  const [nome, setNome] = useState(auto || '')
  const [erro, setErro] = useState('')
  const [id, setId] = useState<string | null>(null)
  const [lobby, setLobby] = useState<Lobby | null>(null)
  const [pedeConfirmar, setPedeConfirmar] = useState(false)
  const [troca, setTroca] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const chave = (c: string) => 'deriva-aluno-' + c

  const entrar = useCallback(
    async (reassumir: boolean, c = codigo, n = nome) => {
      setOcupado(true)
      setErro('')
      setPedeConfirmar(false)
      try {
        const codigoTroca = reassumir ? gerarCodigo() : undefined
        setTroca(codigoTroca ?? '')
        const novo = await entrarNaSala(c, n.trim(), reassumir, codigoTroca)
        try {
          if (!auto) localStorage.setItem('deriva-nome', n.trim())
          sessionStorage.setItem(chave(c), novo)
        } catch {}
        setId(novo)
      } catch (e) {
        const er = e as Error & { cod?: number }
        if (er.cod === 412) setPedeConfirmar(true)
        else setErro(er.message || 'Não foi possível entrar.')
      }
      setTroca('')
      setOcupado(false)
    },
    [codigo, nome],
  )

  useEffect(() => {
    let salvo: string | null = null
    try {
      salvo = auto ? null : sessionStorage.getItem(chave(normalizar(codigoInicial)))
      if (!auto && !nome) setNome(localStorage.getItem('deriva-nome') || '')
    } catch {}
    if (salvo) setId(salvo)
    else if (auto && codigoInicial.length === 5) entrar(true, normalizar(codigoInicial), auto)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!id) return
    let off: (() => void) | undefined
    ouvirEstado<Lobby>(codigo, setLobby).then((f) => (off = f))
    return () => off?.()
  }, [id, codigo])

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
          <Button size="lg" className="h-12 w-full text-base" disabled={ocupado || codigo.length < 5 || !nome.trim()} onClick={() => entrar(false)}>
            {ocupado ? 'Entrando…' : 'Entrar'}
          </Button>
          {erro && (
            <p role="alert" className="text-destructive text-sm">
              {erro}
            </p>
          )}
          {troca && <p role="status">Mostre este código ao professor para confirmar a troca de aparelho. <b>{troca}</b></p>}
          {pedeConfirmar && (
            <div className="bg-background/60 flex flex-col gap-2 rounded-xl border p-3">
              <p className="text-sm font-medium">Já existe “{nome.trim()}” na sala. Se você trocou de aparelho, avise o professor para confirmar sua volta.</p>
              <Button className="h-11" onClick={() => entrar(true)}>
                Sou eu, voltar
              </Button>
              <Button variant="outline" className="h-11" onClick={() => setPedeConfirmar(false)}>
                Não sou eu, mudar o nome
              </Button>
            </div>
          )}
          <p className="text-muted-foreground text-xs">Não precisa de cadastro.</p>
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
