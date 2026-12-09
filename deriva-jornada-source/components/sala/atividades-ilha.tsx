'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { TASKS } from '@/lib/engine/data'
import type { CharId, TaskId } from '@/lib/engine/types'
import { GameIcon, TASK_ICON } from '@/components/game/game-icon'
import { useGame, useSouCapitao } from '@/components/game/store'

/**
 * Tarefas da ilha feitas de fato (modo tripulação). Cada rodada acaba quando a atividade acaba: sem relógio,
 * sem contagem regressiva e sem cor de acerto ou erro. A nota (0 a 1) vai para o motor e muda o rendimento.
 */

type Fim = (nota: number) => void

/** A rodada termina uma vez só: toques que chegam depois (rede lenta) não mudam a nota. */
function useUnico(onFim: Fim): Fim {
  const feito = useRef(false)
  return (n) => {
    if (feito.current) return
    feito.current = true
    onFim(n)
  }
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))

function Quadro({ titulo, texto, children }: { titulo: string; texto: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-heading text-base font-semibold">{titulo}</h3>
      <p className="text-muted-foreground text-sm leading-snug">{texto}</p>
      {children}
    </div>
  )
}

/** Machado: a marca vai e volta; toque quando ela passar pela faixa do meio. Quatro golpes. */
function Machado({ onFim }: { onFim: Fim }) {
  const fim = useUnico(onFim)
  const [pos, setPos] = useState(0)
  const [golpes, setGolpes] = useState<number[]>([])
  const raf = useRef(0)
  useEffect(() => {
    const t0 = performance.now()
    const passo = (t: number) => {
      setPos((Math.sin((t - t0) / 420) + 1) / 2)
      raf.current = requestAnimationFrame(passo)
    }
    raf.current = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf.current)
  }, [])
  const bater = () => {
    const certo = clamp01(1 - Math.abs(pos - 0.5) / 0.5)
    const novos = [...golpes, certo]
    setGolpes(novos)
    if (novos.length >= 4) fim(novos.reduce((a, b) => a + b, 0) / 4)
  }
  return (
    <Quadro titulo="Cortar madeira" texto="A marca vai e volta. Toque em Golpe quando ela passar pela faixa do meio.">
      <div className="bg-muted relative h-8 overflow-hidden rounded-full" aria-hidden="true">
        <div className="bg-primary/25 absolute inset-y-0 left-[40%] w-[20%]" />
        <div className="bg-foreground absolute inset-y-1 w-2 -translate-x-1/2 rounded-full" style={{ left: `${pos * 100}%` }} />
      </div>
      <p className="text-muted-foreground text-xs tabular-nums">Golpe {Math.min(golpes.length + 1, 4)} de 4</p>
      <Button className="h-20 text-lg" onClick={bater}>
        Golpe
      </Button>
    </Quadro>
  )
}

/** Gravetos: grade de nove pontos com três gravetos escondidos; cinco toques para achar. */
function Gravetos({ onFim, semente }: { onFim: Fim; semente: number }) {
  const fim = useUnico(onFim)
  const escondidos = useRef(new Set<number>([semente % 9, (semente * 3 + 2) % 9, (semente * 5 + 4) % 9]))
  if (escondidos.current.size < 3) for (let i = 0; escondidos.current.size < 3; i++) escondidos.current.add((semente + i * 2 + 1) % 9)
  const [tocados, setTocados] = useState<number[]>([])
  const achados = tocados.filter((i) => escondidos.current.has(i)).length
  const tocar = (i: number) => {
    if (tocados.includes(i) || tocados.length >= 5) return
    const novos = [...tocados, i]
    setTocados(novos)
    if (novos.length >= 5) fim(novos.filter((x) => escondidos.current.has(x)).length / 3)
  }
  return (
    <Quadro titulo="Recolher madeira caída" texto="Há três gravetos entre as folhas. Você tem cinco toques para procurar.">
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 9 }, (_, i) => (
          <button
            key={i}
            type="button"
            disabled={tocados.includes(i)}
            onClick={() => tocar(i)}
            className="bg-secondary flex h-16 items-center justify-center rounded-xl border disabled:opacity-60"
            aria-label={`Folhas ${i + 1}`}
          >
            {tocados.includes(i) && escondidos.current.has(i) ? <GameIcon name="madeira" size={32} className="h-auto w-8" /> : null}
          </button>
        ))}
      </div>
      <p className="text-muted-foreground text-xs tabular-nums">
        Toques: {tocados.length} de 5 · gravetos: {achados}
      </p>
    </Quadro>
  )
}

/** Frutas: só as maduras (alaranjadas) entram no cesto. As verdes ficam. */
function Frutas({ onFim, longe, semente }: { onFim: Fim; longe: boolean; semente: number }) {
  const fim = useUnico(onFim)
  const total = longe ? 12 : 9
  const maduras = useRef<boolean[]>(
    (() => {
      const a = Array.from({ length: total }, (_, i) => ((semente + i) * 2654435761 >>> 0) % 7 > 2)
      // sempre há pelo menos 3 maduras
      for (let k = 0; a.filter(Boolean).length < 3 && k < total * 2; k++) a[(Math.abs(semente) + k * 4) % total] = true
      return a
    })(),
  )
  const [pegas, setPegas] = useState<number[]>([])
  const [pronto, setPronto] = useState(false)
  const nMaduras = maduras.current.filter(Boolean).length
  const colher = (i: number) => {
    if (pegas.includes(i) || pronto) return
    setPegas([...pegas, i])
  }
  const terminar = () => {
    setPronto(true)
    const certas = pegas.filter((i) => maduras.current[i]).length
    const erradas = pegas.length - certas
    fim(clamp01(certas / Math.max(1, nMaduras) - erradas * 0.2))
  }
  return (
    <Quadro titulo="Colher alimento" texto={`Toque nas frutas maduras, que são alaranjadas. As verdes ainda não servem. ${longe ? 'O caminho é mais longo, e tem mais fruta.' : ''}`}>
      <div className="grid grid-cols-3 gap-2">
        {maduras.current.map((m, i) => (
          <button
            key={i}
            type="button"
            disabled={pegas.includes(i)}
            onClick={() => colher(i)}
            aria-label={`Fruta ${m ? 'alaranjada' : 'verde'} ${i + 1}`}
            className="bg-secondary flex h-14 items-center justify-center rounded-xl border disabled:opacity-40"
          >
            <span className={`rounded-full ${m ? 'bg-orange-400 size-9' : 'bg-lime-600 size-6 border-2 border-dashed border-black/50'}`} aria-hidden="true" />
          </button>
        ))}
      </div>
      <Button className="h-12" onClick={terminar} disabled={!pegas.length}>
        Voltar com o cesto ({pegas.length})
      </Button>
    </Quadro>
  )
}

/** Pesca: espere a boia afundar e toque em Fisgar. Três tentativas. */
function Pesca({ onFim }: { onFim: Fim }) {
  const fim = useUnico(onFim)
  const [rodada, setRodada] = useState(0)
  const [boia, setBoia] = useState<'parada' | 'mexe'>('parada')
  const [notas, setNotas] = useState<number[]>([])
  const quando = useRef(0)
  useEffect(() => {
    if (rodada >= 3) return
    setBoia('parada')
    const espera = 1500 + Math.random() * 3500
    const id = window.setTimeout(() => {
      quando.current = Date.now()
      setBoia('mexe')
    }, espera)
    return () => window.clearTimeout(id)
  }, [rodada])
  const fisgar = () => {
    let nota = 0.15
    if (boia === 'mexe') nota = clamp01(1 - (Date.now() - quando.current) / 1800)
    const novas = [...notas, nota]
    setNotas(novas)
    if (novas.length >= 3) fim(novas.reduce((a, b) => a + b, 0) / 3)
    else setRodada(rodada + 1)
  }
  return (
    <Quadro titulo="Pescar" texto="Espere a boia afundar e toque em Fisgar. Puxar cedo demais assusta o peixe.">
      <div className="bg-muted relative h-24 overflow-hidden rounded-2xl" aria-hidden="true">
        <div className={`bg-foreground absolute left-1/2 size-4 -translate-x-1/2 rounded-full transition-all duration-300 ${boia === 'mexe' ? 'top-14' : 'top-8'}`} />
      </div>
      <p className="text-muted-foreground text-xs tabular-nums">Tentativa {Math.min(rodada + 1, 3)} de 3</p>
      <Button className="h-16 text-lg" onClick={fisgar} disabled={notas.length >= 3}>
        Fisgar
      </Button>
    </Quadro>
  )
}

/** Água: segure para encher até a marca e solte; depois carregue com passos alternados e parecidos. */
function Agua({ onFim }: { onFim: Fim }) {
  const fim = useUnico(onFim)
  const [enchendo, setEnchendo] = useState(false)
  const [nivel, setNivel] = useState(0)
  const [notaEncher, setNotaEncher] = useState<number | null>(null)
  const raf = useRef(0)
  useEffect(() => {
    if (!enchendo) return
    const t0 = performance.now()
    const passo = (t: number) => {
      setNivel(Math.min(1, (t - t0) / 2200))
      raf.current = requestAnimationFrame(passo)
    }
    raf.current = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(raf.current)
  }, [enchendo])
  const soltar = () => {
    if (!enchendo) return
    setEnchendo(false)
    setNotaEncher(clamp01(1 - Math.abs(nivel - 0.8) / 0.4))
  }
  const [passos, setPassos] = useState<number[]>([])
  const [lado, setLado] = useState<'e' | 'd'>('e')
  const dar = (l: 'e' | 'd') => {
    if (l !== lado) return
    const novos = [...passos, Date.now()]
    setPassos(novos)
    setLado(l === 'e' ? 'd' : 'e')
    if (novos.length >= 8) {
      const ints = novos.slice(1).map((t, i) => t - novos[i])
      const m = ints.reduce((a, b) => a + b, 0) / ints.length
      const sd = Math.sqrt(ints.reduce((a, b) => a + (b - m) ** 2, 0) / ints.length)
      const andar = clamp01(1 - sd / Math.max(1, m))
      fim(((notaEncher ?? 0) + andar) / 2)
    }
  }
  if (notaEncher === null) {
    return (
      <Quadro titulo="Buscar água" texto="Segure o botão para encher o pote até a marca e solte. Pelo teclado, a barra de Espaço começa e outro toque para.">
        <div className="bg-muted relative h-8 overflow-hidden rounded-full" aria-hidden="true">
          <div className="bg-primary/60 h-full" style={{ width: `${nivel * 100}%` }} />
          <div className="bg-foreground absolute inset-y-0 left-[80%] w-1" />
        </div>
        <Button
          className="h-20 text-lg touch-none select-none"
          onPointerDown={() => {
            setNivel(0)
            setEnchendo(true)
          }}
          onKeyDown={(e) => {
            if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
              e.preventDefault()
              if (enchendo) soltar()
              else {
                setNivel(0)
                setEnchendo(true)
              }
            }
          }}
          onPointerUp={soltar}
          onPointerLeave={soltar}
          onPointerCancel={soltar}
          onContextMenu={(e) => {
            e.preventDefault()
            soltar()
          }}
        >
          Segurar para encher
        </Button>
      </Quadro>
    )
  }
  return (
    <Quadro titulo="Voltar com o pote" texto="Toque um pé de cada vez, no mesmo passo, para não derramar.">
      <div className="grid grid-cols-2 gap-2">
        <Button className="h-20 text-base" variant={lado === 'e' ? 'default' : 'outline'} onClick={() => dar('e')}>
          Pé esquerdo
        </Button>
        <Button className="h-20 text-base" variant={lado === 'd' ? 'default' : 'outline'} onClick={() => dar('d')}>
          Pé direito
        </Button>
      </div>
      <p className="text-muted-foreground text-xs tabular-nums">Passos: {passos.length} de 8</p>
    </Quadro>
  )
}

/** Encaixar: pontos numerados espalhados; toque na ordem dos números. */
function Encaixar({ onFim, titulo, pontos, semente }: { onFim: Fim; titulo: string; pontos: number; semente: number }) {
  const fim = useUnico(onFim)
  const ordem = useRef(
    Array.from({ length: pontos }, (_, i) => i + 1)
      .map((n, i) => ({ n, k: (semente * (i + 3) * 7919 + i * 31) % 101 }))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.n),
  )
  const [proximo, setProximo] = useState(1)
  const [erros, setErros] = useState(0)
  const tocar = (n: number) => {
    if (n < proximo) return
    if (n !== proximo) {
      setErros(erros + 1)
      return
    }
    if (n === pontos) fim(clamp01(1 - erros * 0.2))
    else setProximo(proximo + 1)
  }
  return (
    <Quadro titulo={titulo} texto="Toque nos pontos na ordem dos números, do 1 até o último.">
      <div className="grid grid-cols-3 gap-2">
        {ordem.current.map((n) => (
          <button
            key={n}
            type="button"
            disabled={n < proximo}
            onClick={() => tocar(n)}
            className="bg-secondary h-16 rounded-xl border text-xl font-semibold tabular-nums disabled:opacity-30"
          >
            {n}
          </button>
        ))}
      </div>
      <p className="text-muted-foreground text-xs tabular-nums">Próximo: {proximo}</p>
    </Quadro>
  )
}

/** Fogueira: fricção em passo parecido, dez toques. */
function Friccao({ onFim }: { onFim: Fim }) {
  const fim = useUnico(onFim)
  const [marcas, setMarcas] = useState<number[]>([])
  const tocar = () => {
    const novas = [...marcas, Date.now()]
    setMarcas(novas)
    if (novas.length >= 10) {
      const ints = novas.slice(1).map((t, i) => t - novas[i])
      const m = ints.reduce((a, b) => a + b, 0) / ints.length
      const sd = Math.sqrt(ints.reduce((a, b) => a + (b - m) ** 2, 0) / ints.length)
      fim(clamp01(1 - sd / Math.max(1, m)))
    }
  }
  return (
    <Quadro titulo="Acender a fogueira" texto="Esfregue o graveto num passo parecido, toque a toque.">
      <Button className="h-20 text-lg" onClick={tocar}>
        Esfregar
      </Button>
      <p className="text-muted-foreground text-xs tabular-nums">Toques: {marcas.length} de 10</p>
    </Quadro>
  )
}

/** Cada vez que a atividade é aberta de novo na mesma hora, as posições mudam (não dá para decorar). */
const tentativas = new Map<string, number>()
function tentativa(chave: string) {
  const n = (tentativas.get(chave) ?? -1) + 1
  tentativas.set(chave, n)
  return n
}

const SEM_ATIVIDADE: TaskId[] = ['rest', 'observe']

/** A atividade de quem recebeu uma tarefa na ilha. Mostra a espera quando a pessoa já terminou a hora. */
export function AtividadeDaIlha({ meu }: { meu: CharId }) {
  const { state: s, dispatch } = useGame()
  const souCapitao = useSouCapitao()
  const eu = s.crew[meu]
  const t = eu?.task
  const tent = useRef({ k: '', n: 0 })
  const [ultima, setUltima] = useState<{ chave: string; nota: number } | null>(null)
  if (!t || s.phase !== 'island' || s.mode !== 'grupo' || SEM_ATIVIDADE.includes(t.taskId)) return null
  const def = TASKS[t.taskId]
  const hora = t.total - t.remaining
  const chaveTent = `${meu}-${t.taskId}-${hora}-${s.hour}`
  if (tent.current.k !== chaveTent) tent.current = { k: chaveTent, n: tentativa(chaveTent) }
  const semente = (s.seed ?? 1) + hora * 13 + meu.length * 5 + s.hour + tent.current.n * 17
  const chave = `${t.taskId}-${hora}-${s.hour}`
  const fim: Fim = (nota) => {
    setUltima({ chave, nota })
    dispatch({ type: 'TAREFA', who: meu, nota, hora: s.hour })
  }
  const naoChegou = !!ultima && ultima.chave === chave && !t.terminou
  return (
    <section className="bg-card flex flex-col gap-3 rounded-2xl border p-4" aria-label="Sua tarefa na ilha">
      <div className="flex items-center gap-2">
        <GameIcon name={TASK_ICON[t.taskId]} size={36} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-heading text-lg leading-tight font-semibold">{def.label}</span>
          <span className="text-muted-foreground text-xs tabular-nums">
            Hora {Math.min(hora + 1, t.total)} de {t.total}
          </span>
        </div>
      </div>
      {t.terminou ? (
        <p className="bg-secondary rounded-xl p-3 text-sm leading-snug" role="status">
          {souCapitao ? 'Você terminou esta hora. Passe o tempo quando todos terminarem.' : 'Você terminou esta hora. Espere o capitão passar o tempo, e conte à tripulação como foi.'}
        </p>
      ) : naoChegou ? (
        <div className="flex flex-col gap-2">
          <p className="bg-secondary rounded-xl p-3 text-sm leading-snug" role="status">Enviando a sua rodada…</p>
          <Button variant="outline" className="h-11" onClick={() => dispatch({ type: 'TAREFA', who: meu, nota: ultima!.nota, hora: s.hour })}>
            Enviar de novo
          </Button>
        </div>
      ) : (
        <div key={chave}>
          {t.taskId === 'wood-near' && <Machado onFim={fim} />}
          {t.taskId === 'wood-fallen' && <Gravetos onFim={fim} semente={semente} />}
          {(t.taskId === 'food-near' || t.taskId === 'food-far') && <Frutas onFim={fim} longe={t.taskId === 'food-far'} semente={semente} />}
          {t.taskId === 'fish' && <Pesca onFim={fim} />}
          {t.taskId === 'water-near' && <Agua onFim={fim} />}
          {(t.taskId === 'repair' || t.taskId === 'reinforce') && <Encaixar onFim={fim} titulo="Encaixar as tábuas" pontos={6} semente={semente} />}
          {t.taskId === 'rebuild' && <Encaixar onFim={fim} titulo="Reconstruir o barco" pontos={9} semente={semente} />}
          {t.taskId === 'build-shelter' && <Encaixar onFim={fim} titulo="Armar o abrigo" pontos={6} semente={semente} />}
          {t.taskId === 'build-fire' && <Friccao onFim={fim} />}
        </div>
      )}
    </section>
  )
}
