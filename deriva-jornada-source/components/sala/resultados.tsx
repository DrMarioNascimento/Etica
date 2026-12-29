'use client'

import { useRef, useState } from 'react'
import { porBarco, type Lobby } from '@/lib/sala/lobby'
import type { Leitura } from '@/lib/sala/partida'
import { CHARS } from '@/lib/engine/data'
import { Icone } from './comum'
import { BASE } from '@/lib/asset'

type ItemTurma = { nome: string; avatar: string; situacao: string; resumo: string; linhas: Array<[string, string]> }
declare global {
  interface Window {
    TurmaAoVivo?: { abrir: (c: Record<string, unknown>) => void; fechar: () => void; aberta: () => boolean }
  }
}

/** Carrega o painel Turma ao vivo (mesmo formato do Laboratório do Pesquisador) só quando o professor pede. */
function carregarTurma(): Promise<void> {
  if (window.TurmaAoVivo) return Promise.resolve()
  return new Promise((ok, falha) => {
    const s = document.createElement('script')
    s.src = `${BASE}/turma-ao-vivo.js`
    s.onload = () => ok()
    s.onerror = () => falha(new Error('turma'))
    document.head.appendChild(s)
  })
}

type Visao = 'turma' | 'barcos' | 'um'

/**
 * Resultados por embarcação e da turma inteira, no desenho do painel do Laboratório do Pesquisador:
 * o professor acompanha a evolução de todas as embarcações, abre uma só ou olha a sala inteira.
 * Nesta etapa mostra a composição; as leituras da viagem (ilha, casco, tripulação, decisões) entram com a partida.
 */
const FASE: Record<string, string> = {
  intro: 'começando',
  captain: 'escolhendo o capitão',
  island: 'na ilha',
  boarding: 'carregando o barco',
  crossing: 'em travessia',
  summary: 'no resumo da etapa',
  ending: 'terminou',
}

const onde = (x: Leitura) => `${FASE[x.fase] ?? x.fase} · ponto ${x.ponto} de ${x.pontos}`

/**
 * Um cartão por barco, só com fatos que o painel já mostra (momento, tripulação, registros do diário).
 * Sem nota, sem ranking e sem leitura ética: a discussão continua sendo feita em aula.
 */
export function itensDaTurma(lobby: Lobby, leituras: Leitura[]): ItemTurma[] {
  return Array.from({ length: lobby.barcos }, (_, i) => i + 1).map((b) => {
    const gente = porBarco(lobby, b)
    const x = leituras.find((y) => y.barco === b)
    const linhas: Array<[string, string]> = [['Tripulação', gente.map((p) => `${p.emoji ?? ''} ${p.nome}${p.fora ? ' (fora da partida)' : ''}`.trim()).join(', ') || 'ninguém']]
    if (x) {
      linhas.push(
        ['Momento', onde(x)],
        ['Capitão', x.capitao ? CHARS[x.capitao].name : 'ainda não escolhido'],
        ['Casco', String(x.casco)],
        ['Remo e casco', `${x.funcoes.remadas} ${x.funcoes.remadas === 1 ? 'registro' : 'registros'} de remo no diário`],
        ['Navegação', `${x.funcoes.avisos} ${x.funcoes.avisos === 1 ? 'aviso registrado' : 'avisos registrados'}`],
        ['Provisões', `${x.funcoes.pedidos} ${x.funcoes.pedidos === 1 ? 'pedido registrado' : 'pedidos registrados'} · água no estoque ${x.funcoes.agua}`],
        ['Tensão a bordo', String(x.funcoes.tensao)],
        ['Decisões registradas', String(x.decisoes)],
        ['Objeções', `${x.objecoes} em ${x.ordens} ${x.ordens === 1 ? 'ordem dada' : 'ordens dadas'}`],
      )
      if (x.desfecho) linhas.push(['Desfecho', String(x.desfecho)])
    }
    return {
      nome: `Barco ${b}`,
      avatar: '⛵',
      situacao: x ? (FASE[x.fase] ?? x.fase) : lobby.fase === 'encerrada' ? 'aula encerrada' : 'na sala',
      resumo: `${gente.length} ${gente.length === 1 ? 'pessoa' : 'pessoas'}${x ? ` · ponto ${x.ponto} de ${x.pontos}` : ''}`,
      linhas,
    }
  })
}

export function Resultados({
  lobby,
  leituras = [],
  onTirar,
  onVoltar,
  onNovaEleicao,
  onRepetir,
}: {
  lobby: Lobby
  leituras?: Leitura[]
  onTirar?: (id: string) => void
  onVoltar?: (id: string) => void
  onNovaEleicao?: (barco: number) => void
  onRepetir?: (barco: number) => void
}) {
  const [visao, setVisao] = useState<Visao>('turma')
  const [barcoSel, setBarco] = useState(1)
  const barco = Math.min(barcoSel, Math.max(1, lobby.barcos))
  const barcos = Array.from({ length: lobby.barcos }, (_, i) => i + 1)
  const [avisoTurma, setAvisoTurma] = useState('')
  const dados = useRef({ lobby, leituras })
  dados.current = { lobby, leituras }
  const abrirTurma = () => {
    setAvisoTurma('')
    carregarTurma()
      .then(() =>
        window.TurmaAoVivo?.abrir({
          titulo: 'DERIVA · Tripulação',
          sala: dados.current.lobby.codigo,
          um: 'barco',
          varios: 'barcos',
          coluna: 'Barco',
          encerrada: dados.current.lobby.fase === 'encerrada',
          itens: () => itensDaTurma(dados.current.lobby, dados.current.leituras),
          nota: 'Cada cartão é um barco e traz só os registros da viagem. Não há nota nem classificação.',
        }),
      )
      .catch(() => setAvisoTurma('Não consegui abrir os relatórios. Confira a conexão e tente de novo.'))
  }
  const abas: Array<[Visao, string]> = [
    ['turma', 'Turma inteira'],
    ['barcos', 'Todos os barcos'],
    ['um', 'Um barco'],
  ]
  return (
    <div className="flex flex-col gap-3">
      <button
        onClick={abrirTurma}
        disabled={!lobby.barcos}
        className="bg-card flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-semibold shadow-[inset_0_1px_0_#ffffff2b,0_4px_0_var(--edge),0_8px_14px_#0006] active:translate-y-[3px] disabled:opacity-50"
      >
        Turma · relatórios
      </button>
      {avisoTurma && <p role="alert" className="text-destructive text-sm">{avisoTurma}</p>}
      <div role="tablist" className="grid grid-cols-3 gap-1 rounded-xl border bg-black/20 p-1">
        {abas.map(([id, rot]) => (
          <button
            key={id}
            role="tab"
            aria-selected={visao === id}
            onClick={() => setVisao(id)}
            className={`h-11 rounded-lg text-xs font-semibold ${visao === id ? 'bg-primary/30 text-foreground' : 'text-muted-foreground'}`}
          >
            {rot}
          </button>
        ))}
      </div>
      {!lobby.barcos ? (
        <p className="text-muted-foreground text-sm">Os barcos ainda não foram formados.</p>
      ) : visao === 'turma' ? (
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Numero v={lobby.participantes.length} r="pessoas" />
            <Numero v={lobby.barcos} r={lobby.barcos === 1 ? 'barco' : 'barcos'} />
            <Numero v={lobby.fase === 'jogo' ? 'em viagem' : lobby.fase === 'encerrada' ? 'encerrada' : 'na sala'} r="momento" />
          </div>
          {leituras.length > 0 ? (
            <>
              <ul className="flex flex-col gap-1 text-sm">
                {Object.entries(
                  leituras.reduce<Record<string, number>>((m, x) => ({ ...m, [FASE[x.fase] ?? x.fase]: (m[FASE[x.fase] ?? x.fase] ?? 0) + 1 }), {}),
                ).map(([f, q]) => (
                  <li key={f} className="bg-card flex justify-between rounded-lg border px-3 py-2">
                    <span>{f}</span>
                    <b>{q} {q === 1 ? 'barco' : 'barcos'}</b>
                  </li>
                ))}
              </ul>
              <p className="text-muted-foreground text-xs">
                Objeções registradas: {leituras.reduce((a, x) => a + x.objecoes, 0)} em {leituras.reduce((a, x) => a + x.ordens, 0)} {leituras.reduce((a, x) => a + x.ordens, 0) === 1 ? 'ordem dada' : 'ordens dadas'}. É material de conversa, sem nota e sem ranking.
              </p>
            </>
          ) : (
            <p className="text-muted-foreground text-sm">Quando a partida começar, aqui aparecem em que ponto cada barco está e os desfechos da sala.</p>
          )}
        </div>
      ) : visao === 'barcos' ? (
        <ul className="grid grid-cols-2 gap-2">
          {barcos.map((b) => (
            <li key={b}>
              <button
                onClick={() => {
                  setBarco(b)
                  setVisao('um')
                }}
                className="bg-card flex w-full flex-col items-start gap-1 rounded-xl border p-3 text-left"
              >
                <span className="flex items-center gap-2 font-semibold">
                  <Icone nome="bote-carregado" tam={28} /> Barco {b}
                </span>
                <span className="text-muted-foreground text-xs">{porBarco(lobby, b).length} {porBarco(lobby, b).length === 1 ? 'pessoa' : 'pessoas'}</span>
                {leituras.find((x) => x.barco === b) && <span className="text-xs">{onde(leituras.find((x) => x.barco === b)!)}</span>}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col gap-2">
          <select
            value={barco}
            onChange={(e) => setBarco(Number(e.target.value))}
            aria-label="Escolher o barco"
            className="bg-background/60 h-11 rounded-xl border px-3"
          >
            {barcos.map((b) => (
              <option key={b} value={b}>
                Barco {b}
              </option>
            ))}
          </select>
          <ul className="flex flex-col gap-1">
            {porBarco(lobby, barco).map((p) => (
              <li key={p.id} className="bg-card flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm">
                <span className="min-w-0 flex-1 truncate">
                  {p.nome}
                  {p.fora ? <span className="text-muted-foreground"> · fora da partida</span> : null}
                </span>
                {lobby.fase === 'jogo' &&
                  (p.fora ? (
                    <button onClick={() => onVoltar?.(p.id)} className="h-11 rounded-lg border px-2 text-xs">
                      Recolocar
                    </button>
                  ) : (
                    <button onClick={() => onTirar?.(p.id)} className="text-destructive h-11 rounded-lg border px-2 text-xs">
                      Expulsar da sala
                    </button>
                  ))}
              </li>
            ))}
          </ul>
          {lobby.fase === 'jogo' && (
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => onRepetir?.(barco)} className="bg-card h-12 rounded-xl border text-sm font-semibold">
                Repetir a votação aberta
              </button>
              <button onClick={() => onNovaEleicao?.(barco)} className="bg-card h-12 rounded-xl border text-sm font-semibold">
                Nova votação do capitão
              </button>
            </div>
          )}
          {lobby.fase === 'jogo' && (
            <p className="text-muted-foreground text-xs leading-snug">
              Expulsar da sala serve para abandono ou problema técnico: o personagem passa a reagir pela simulação e a pessoa pode voltar quando quiser, para o mesmo barco e o mesmo personagem. Se sair quem comanda, abre sozinha uma nova votação do capitão.
            </p>
          )}
          {leituras.find((x) => x.barco === barco) ? (
            (() => {
              const x = leituras.find((y) => y.barco === barco)!
              return (
                <ul className="flex flex-col gap-1 text-sm">
                  <li>Momento: {onde(x)}</li>
                  <li>Capitão: {x.capitao ? CHARS[x.capitao].name : 'ainda não escolhido'}</li>
                  <li>Casco: {x.casco}</li>
                  <li>Remo e casco: {x.funcoes.remadas} {x.funcoes.remadas === 1 ? 'registro' : 'registros'} de remo no diário</li>
                  <li>Navegação: {x.funcoes.avisos} {x.funcoes.avisos === 1 ? 'aviso registrado' : 'avisos registrados'}</li>
                  <li>Provisões: {x.funcoes.pedidos} {x.funcoes.pedidos === 1 ? 'pedido registrado' : 'pedidos registrados'} · água no estoque {x.funcoes.agua}</li>
                  <li>Tensão a bordo: {x.funcoes.tensao}</li>
                  <li>Decisões registradas: {x.decisoes}</li>
                  <li>Objeções: {x.objecoes} em {x.ordens} {x.ordens === 1 ? 'ordem dada' : 'ordens dadas'}</li>
                  {x.desfecho && <li>Desfecho: {x.desfecho}</li>}
                </ul>
              )
            })()
          ) : (
            <p className="text-muted-foreground text-sm">Quando a partida começar, este painel mostra a evolução do barco.</p>
          )}
        </div>
      )}
    </div>
  )
}

function Numero({ v, r }: { v: number | string; r: string }) {
  return (
    <div className="bg-card rounded-xl border p-2">
      <div className={`font-heading font-bold ${typeof v === 'number' ? 'text-xl' : 'text-base break-words'}`}>{v}</div>
      <div className="text-muted-foreground text-xs">{r}</div>
    </div>
  )
}
