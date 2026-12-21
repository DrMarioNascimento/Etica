'use client'

import { useEffect, useRef, useState } from 'react'
import { asset } from '@/lib/asset'
import { marcarPresencaTelao, normalizar, ouvirEstado } from '@/lib/sala/transporte'
import { corDoBarco, porBarco, type Lobby } from '@/lib/sala/lobby'
import { Icone, Qr, urlEntrada } from './comum'

const FASE_TELAO: Record<string, string> = {
  intro: 'Começando',
  captain: 'Escolhendo quem comanda',
  island: 'Na ilha',
  boarding: 'Carregando o barco',
  crossing: 'Em travessia',
  summary: 'Olhando como foi a travessia',
}

/** Telão: ocupa a tela inteira, com páginas por tema (Entrar, Barcos) e botão de tela cheia. */
export function Telao({ codigoInicial, embutido = false }: { codigoInicial: string; embutido?: boolean }) {
  const [codigo, setCodigo] = useState(normalizar(codigoInicial))
  const [digitado, setDigitado] = useState('')
  const [lobby, setLobby] = useState<Lobby | null>(null)
  const [pagina, setPagina] = useState<'entrar' | 'barcos' | 'andamento'>('entrar')
  const raiz = useRef<HTMLDivElement>(null)
  const [emTelaCheia, setEmTelaCheia] = useState(false)
  useEffect(() => {
    const change = () => setEmTelaCheia(document.fullscreenElement === raiz.current)
    document.addEventListener('fullscreenchange', change)
    return () => document.removeEventListener('fullscreenchange', change)
  }, [])

  useEffect(() => {
    if (codigo.length !== 5) return
    let off: (() => void) | undefined
    let t: ReturnType<typeof setInterval> | undefined
    let vivo = true
    ouvirEstado<Lobby>(codigo, setLobby).then((f) => (vivo ? (off = f) : f()))
    marcarPresencaTelao(codigo).then((i) => (vivo ? (t = i) : i && clearInterval(i)))
    return () => {
      vivo = false
      off?.()
      if (t) clearInterval(t)
    }
  }, [codigo])

  useEffect(() => {
    if (lobby?.barcos && lobby.fase === 'jogo') setPagina('andamento')
    else if (lobby?.barcos && lobby.fase !== 'sala') setPagina('barcos')
  }, [lobby?.fase, lobby?.barcos])

  const telaCheia = () => {
    const el = raiz.current
    if (!el) return
    if (document.fullscreenElement) document.exitFullscreen()
    else el.requestFullscreen?.().catch(() => {})
  }

  if (codigo.length !== 5) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-3 px-4">
        <h1 className="font-heading text-3xl font-bold">Telão</h1>
        <input
          value={digitado}
          onChange={(e) => setDigitado(normalizar(e.target.value))}
          maxLength={5}
          placeholder="CÓDIGO DA SALA"
          aria-label="Código da sala"
          className="bg-background/60 h-14 rounded-xl border px-4 text-center font-mono text-2xl tracking-[0.3em]"
        />
        <button disabled={digitado.length < 5} onClick={() => setCodigo(digitado)} className="bg-primary text-primary-foreground h-12 rounded-xl font-semibold disabled:opacity-50">
          Abrir
        </button>
      </main>
    )
  }

  const barcos = lobby ? Array.from({ length: lobby.barcos }, (_, i) => i + 1) : []
  const gradeBarcos = barcos.length === 1
    ? 'mx-auto max-w-[76vmin] grid-cols-1'
    : barcos.length === 2
      ? 'mx-auto max-w-[144vmin] grid-cols-2'
      : barcos.length > 9 ? 'grid-cols-5' : barcos.length > 6 ? 'grid-cols-4' : 'grid-cols-3'
  return (
    <div ref={raiz} className={`bg-background flex flex-col overflow-hidden p-[2vmin] [&:fullscreen]:fixed [&:fullscreen]:inset-0 [&:fullscreen]:h-screen [&:fullscreen]:w-screen ${embutido ? 'absolute inset-0 h-full w-full [&>main]:origin-center [&>main]:scale-[0.7] [&:fullscreen>main]:scale-100' : 'fixed inset-0 h-dvh w-screen'}`}>
      {lobby?.pausada && lobby.fase === 'jogo' && <div role="status" className="absolute inset-x-0 top-0 z-50 bg-background p-4 text-center font-bold">Partida pausada</div>}
      {/* papel de parede: a mesma ilha da abertura do jogo, desfocada ao fundo e nítida à direita */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset('/images/abertura-ilha.webp')} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-2xl" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset('/images/abertura-ilha.webp')}
          alt=""
          className="absolute top-0 right-0 h-full w-auto max-w-none object-cover opacity-90 [mask-image:linear-gradient(to_left,#000_55%,transparent)]"
        />
        <div className="from-background/90 via-background/55 absolute inset-0 bg-gradient-to-r to-transparent" />
        <div className="from-background absolute inset-x-0 bottom-0 h-[35%] bg-gradient-to-t to-transparent" />
      </div>
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-3">
          <Icone nome="ancora" tam={48} />
          <div className="flex flex-col gap-[0.6vmin]">
            <p className="text-accent text-[1.8vmin] font-medium tracking-[0.2em] uppercase">Jornada entre ilhas</p>
          <h1 className="font-heading text-[5vmin] leading-none font-bold max-[480px]:text-[4.4vmin] [text-shadow:0_0.5vmin_0_#070f1a,0_1vmin_1.6vmin_#0008]">DERIVA · modo tripulação</h1>
          </div>
        </div>
        <nav className="flex flex-wrap items-center gap-2">
          {(['entrar', 'barcos', 'andamento'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPagina(p)}
              aria-pressed={pagina === p}
              className={`h-[7vmin] min-h-10 rounded-xl border border-white/25 px-[2.5vmin] text-[2.6vmin] font-semibold shadow-[inset_0_1px_0_#ffffff44,0_0.7vmin_0_#060e18,0_1.4vmin_2vmin_#0006] active:translate-y-[0.5vmin] active:shadow-[inset_0_1px_0_#ffffff44,0_0.2vmin_0_#060e18] transition-all ${pagina === p ? 'bg-[linear-gradient(180deg,#5b7fb3,#3d5f92)]' : 'bg-[linear-gradient(180deg,#415a77,#33475f)]'}`}
            >
              {p === 'entrar' ? 'Entrar' : p === 'barcos' ? 'Barcos' : 'Andamento'}
            </button>
          ))}
          {(
            <button onClick={telaCheia} aria-label={emTelaCheia ? "Sair da tela cheia" : "Tela cheia"} aria-pressed={emTelaCheia} className="h-[7vmin] min-h-10 rounded-xl border border-white/25 bg-[linear-gradient(180deg,#415a77,#33475f)] px-[2.5vmin] text-[2.6vmin] font-semibold shadow-[inset_0_1px_0_#ffffff44,0_0.7vmin_0_#060e18,0_1.4vmin_2vmin_#0006] active:translate-y-[0.5vmin] active:shadow-[inset_0_1px_0_#ffffff44,0_0.2vmin_0_#060e18] transition-all">
              {emTelaCheia ? "Sair da tela cheia" : "Tela cheia"}
            </button>
          )}
        </nav>
      </header>
      <main className="relative z-10 flex min-h-0 flex-1 items-center justify-center">
        {lobby?.fase === 'encerrada' ? (
          <p className="text-center text-[5vmin] font-bold">A sala foi encerrada. Valeu por jogar.</p>
        ) : pagina === 'entrar' || !lobby?.barcos ? (
          <div className="flex h-full w-full flex-wrap items-center justify-center gap-[4vmin] overflow-y-auto">
            <section className="border-border relative isolate w-[84vmin] max-w-full overflow-hidden rounded-2xl border bg-[#0d1b2a] shadow-[0_1.2vmin_0_#070f1a,0_2.4vmin_4vmin_#000a]" aria-label="Ilha do Recomeço">
              <div className="relative h-[30vmin]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset('/images/ilha-recomeco.webp')} alt="" className="absolute inset-0 h-full w-full object-cover object-[80%_50%]" />
                <div className="from-[#0d1b2a] via-[#0d1b2a]/10 absolute inset-0 bg-gradient-to-t to-transparent" aria-hidden="true" />
                <p className="bg-background/60 absolute top-[1.6vmin] left-[1.6vmin] flex items-center gap-[1vmin] rounded-md border border-white/20 px-[1.4vmin] py-[0.8vmin] text-[1.8vmin] font-medium tracking-[0.16em] uppercase backdrop-blur">
                  <span className="bg-primary size-[0.9vmin] rounded-full" aria-hidden="true" />
                  {lobby?.fase === 'jogo' ? 'Em viagem' : 'Terra à vista'}
                </p>
                <div className="absolute inset-x-[1.6vmin] bottom-[3.4vmin] flex items-end justify-between gap-2 text-[1.8vmin]">
                  <p className="text-foreground/80">Ventos de sudeste</p>
                  <p className="text-foreground/70 tracking-[0.14em] tabular-nums">27° 16′ S · 48° 19′ O</p>
                </div>
              </div>
              <div className="relative -mt-[3vmin] flex flex-col gap-[1vmin] px-[2.4vmin] pb-[2.4vmin]">
                <p className="text-foreground/75 text-[1.9vmin] font-medium tracking-[0.18em] uppercase">
                  {lobby ? `Parada de partida · trajeto de ${lobby.pontos} pontos` : 'Parada de partida'}
                </p>
                <h2 className="font-heading text-[7vmin] leading-none font-semibold">Ilha do Recomeço</h2>
                <p className="text-foreground/90 text-[2.6vmin] leading-snug text-pretty">
                  Nesta atividade você vive o papel de uma tripulação do DERIVA. O mar trouxe vocês até aqui. O próximo passo é uma escolha.
                </p>
                <p className="text-foreground/75 flex items-center gap-[1.4vmin] text-[2.4vmin]">
                  <Icone nome="ancora" tam={28} />
                  Em terra firme <span className="bg-foreground/50 size-[0.7vmin] rounded-full" aria-hidden="true" /> Hora de reconstruir
                </p>
                {lobby && (
                  <p className="text-foreground/75 text-[2.4vmin]">
                    {lobby.pontos - 2} {lobby.pontos - 2 === 1 ? 'ilha' : 'ilhas'} no meio, até o continente
                  </p>
                )}
              </div>
            </section>
            <div className="flex flex-col items-center gap-[2vmin]">
              <Qr texto={urlEntrada(codigo)} className="aspect-square h-[40vmin] max-h-full rounded-2xl shadow-[0_1.2vmin_0_#070f1a,0_2.4vmin_4vmin_#000a]" />
              <p className="text-muted-foreground text-[2.6vmin]">Entre pelo celular com o código</p>
              <p className="font-mono text-[10vmin] leading-none font-bold tracking-[0.12em] [text-shadow:0_0.6vmin_0_#070f1a,0_1.4vmin_2vmin_#000a]" data-testid="telao-codigo">
                {codigo}
              </p>
              <p className="text-[3.4vmin]">
                {lobby ? `${lobby.participantes.length} ${lobby.participantes.length === 1 ? 'pessoa' : 'pessoas'} na sala` : 'Conectando…'}
              </p>
              {lobby && lobby.participantes.length > 0 && (
                <ul className="flex max-w-[84vmin] flex-wrap justify-center gap-[1.2vmin]" aria-label="Quem já entrou">
                  {lobby.participantes.map((p) => (
                    <li key={p.id} className="flex flex-col items-center text-[1.8vmin]"><span className="text-[5vmin] leading-none">{p.emoji ?? '🙂'}</span>{p.nome}</li>
                  ))}
                </ul>
              )}
              <p className="text-muted-foreground text-[2.2vmin]">Não precisa de cadastro.</p>
            </div>
          </div>
        ) : pagina === 'andamento' ? (
          <div className="flex h-full w-full flex-col justify-center gap-[2vmin]">
            <p className="text-center text-[3.4vmin] font-semibold">
              {lobby.andamento?.length
                ? (() => { const f = lobby.andamento.filter((x) => x.fase === 'ending').length; const n = lobby.andamento.length; return n === 1 ? (f ? 'O barco terminou a viagem' : 'O barco segue em viagem') : `${f} de ${n} barcos terminaram a viagem` })()
                : 'A viagem ainda não começou.'}
            </p>
            <ul className={`grid w-full gap-[2vmin] ${gradeBarcos}`}>
              {barcos.map((b) => {
                const x = lobby.andamento?.find((a) => a.barco === b)
                const fim = x?.fase === 'ending'
                const chegou = fim && /chegada/i.test(x?.desfecho ?? '')
                return (
                  <li key={b} className="flex flex-col gap-[1vmin] rounded-2xl border-[0.6vmin] p-[2vmin] bg-[linear-gradient(180deg,#26364d,#182437)] shadow-[inset_0_0.3vmin_0_#ffffff30,0_1vmin_0_var(--card-edge,#070f1a),0_2vmin_3vmin_#0008]" style={{ borderColor: corDoBarco(b).hex }}>
                    <div className="relative -mx-[2vmin] -mt-[2vmin] mb-[0.5vmin] overflow-hidden rounded-t-xl" style={{ height: barcos.length > 6 ? '6vmin' : barcos.length <= 2 ? '17vmin' : '10vmin' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={asset('/images/ilha-recomeco.webp')} alt="" className="absolute inset-0 h-full w-full origin-[90%_50%] scale-[1.7] object-cover object-[80%_50%]" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#182437] to-transparent" aria-hidden="true" />
                      <p className="bg-background/60 absolute top-[0.8vmin] left-[1vmin] rounded-md border border-white/20 px-[1vmin] py-[0.4vmin] text-[1.5vmin] font-medium tracking-[0.14em] uppercase backdrop-blur">
                        {!x ? 'Aguardando' : fim ? (chegou ? 'Terra firme' : 'Viagem encerrada') : (FASE_TELAO[x.fase] ?? 'Em viagem')}
                      </p>
                    </div>
                    {x && <p className="text-foreground/75 text-[1.7vmin] font-medium tracking-[0.16em] uppercase">{fim ? 'Última parada' : `Parada atual · ponto ${x.ponto} de ${x.pontos}`}</p>}
                    <div className="flex items-center gap-[1.5vmin] text-[3vmin] font-bold">
                      <span className="flex size-[6vmin] shrink-0 items-center justify-center rounded-full text-[3.6vmin] text-white" style={{ background: `radial-gradient(circle at 35% 30%, #ffffff88, ${corDoBarco(b).hex} 55%, #00000055 130%)`, boxShadow: '0 0.5vmin 0 #00000088, 0 1vmin 1.6vmin #0007, inset 0 0.2vmin 0 #ffffff66' }}>
                        {b}
                      </span>
                      Barco {b} · {corDoBarco(b).nome}
                    </div>
                    {x && (
                      <div className="flex items-center gap-[1vmin]" aria-label={fim ? 'Viagem terminada' : `Ponto ${x.ponto} de ${x.pontos}`}>
                        {Array.from({ length: x.pontos }, (_, i) => (
                          <span key={i} className="size-[2.6vmin] rounded-full border" style={{ background: chegou || (!fim && i + 1 <= x.ponto) ? `radial-gradient(circle at 35% 30%, #fff9, ${corDoBarco(b).hex} 60%)` : 'transparent', boxShadow: chegou || (!fim && i + 1 <= x.ponto) ? '0 0.35vmin 0 #00000088' : 'inset 0 0.2vmin 0.4vmin #0008' }} />
                        ))}
                      </div>
                    )}
                    {fim && <p className="text-[2.6vmin]">{x?.desfecho ?? 'Viagem terminada'}</p>}
                  </li>
                )
              })}
            </ul>
          </div>
        ) : (
          <ul className={`grid h-full w-full content-center gap-[2vmin] ${gradeBarcos}`}>
            {barcos.map((b) => (
              <li key={b} className="flex flex-col gap-[1vmin] rounded-2xl border-[0.6vmin] p-[2vmin] bg-[linear-gradient(180deg,#26364d,#182437)] shadow-[inset_0_0.3vmin_0_#ffffff30,0_1vmin_0_var(--card-edge,#070f1a),0_2vmin_3vmin_#0008]" style={{ borderColor: corDoBarco(b).hex }}>
                <div className="flex items-center gap-[1.5vmin] text-[3.4vmin] font-bold">
                  <span className="flex size-[7vmin] shrink-0 items-center justify-center rounded-full text-[4vmin] text-white" style={{ background: `radial-gradient(circle at 35% 30%, #ffffff88, ${corDoBarco(b).hex} 55%, #00000055 130%)`, boxShadow: '0 0.5vmin 0 #00000088, 0 1vmin 1.6vmin #0007, inset 0 0.2vmin 0 #ffffff66' }}>
                    {b}
                  </span>
                  <Icone nome="bote-carregado" tam={48} /> Barco {b} · {corDoBarco(b).nome}
                </div>
                <div className="text-muted-foreground text-[2.4vmin]">{porBarco(lobby, b).map((p) => `${p.emoji ?? ''} ${p.nome}`.trim()).join(' · ')}</div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
