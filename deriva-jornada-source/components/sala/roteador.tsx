'use client'

import { useEffect, useState } from 'react'
import { Game } from '@/components/game/game'
import { Entrada } from './entrada'
import { Jogador } from './jogador'
import { Professor } from './professor'
import { Simulador } from './simulador'
import { Telao } from './telao'
import { BASE } from '@/lib/asset'
import { configuracaoSalaEtica, salaTesteAtiva } from '@/lib/sala/config-etica'

type Rota =
  | { t: 'solo' }
  | { t: 'entrada' }
  | { t: 'professor' }
  | { t: 'simulador' }
  | { t: 'telao'; codigo: string }
  | { t: 'jogador'; codigo: string; auto?: string }

/** Escolhe a tela pelo endereço: sem parâmetro é o modo solo; os demais são do modo tripulação. */
export function Roteador({ simulador = false }: { simulador?: boolean } = {}) {
  const [salas, setSalas] = useState<boolean | null>(null)
  const [rota, setRota] = useState<Rota | null>(null)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    if (simulador) setRota({ t: 'simulador' })
    else if (q.has('professor')) setRota({ t: 'professor' })
    else if (q.has('simulador')) setRota({ t: 'simulador' })
    else if (q.has('telao')) setRota({ t: 'telao', codigo: q.get('telao') || '' })
    else if (q.has('sala')) setRota({ t: 'jogador', codigo: q.get('sala') || '', auto: q.get('auto') || undefined })
    else if (q.has('tripulacao')) setRota({ t: 'entrada' })
    else setRota({ t: 'solo' })
  }, [simulador])
  useEffect(() => {
    if (!rota || rota.t === 'solo') return
    let ativa = true
    if (salaTesteAtiva()) setSalas(true)
    else void configuracaoSalaEtica().then(c => { if (ativa) setSalas(!!c) })
    return () => { ativa = false }
  }, [rota])
  if (!rota) return null
  if (rota.t !== 'solo' && salas !== true) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-5">
        <p className="text-accent text-xs font-semibold tracking-widest uppercase">DERIVA · Jornada entre Ilhas</p>
        <h1 className="font-heading text-3xl font-semibold">{salas === null ? 'Abrindo a Tripulação…' : 'Salas da Ética em preparação'}</h1>
        {salas === false && <>
          <p className="text-muted-foreground">A Tripulação, o QR e o telão serão liberados assim que as salas da Ética estiverem disponíveis. Por enquanto, você já pode jogar no modo Solo.</p>
          <a className="bg-primary text-primary-foreground min-h-11 content-center rounded-xl px-4 text-center font-semibold" href={BASE + '/'}>Abrir modo Solo</a>
          <a className="min-h-11 content-center text-center underline" href="../">Voltar à Ética Interativa</a>
        </>}
      </main>
    )
  }
  switch (rota.t) {
    case 'solo':
      return <Game />
    case 'entrada':
      return <Entrada />
    case 'professor':
      return <Professor />
    case 'simulador':
      return <Simulador />
    case 'telao':
      return <Telao codigoInicial={rota.codigo} />
    case 'jogador':
      return <Jogador codigoInicial={rota.codigo} auto={rota.auto} />
  }
}
