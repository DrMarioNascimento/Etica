import { resolverRodada, type AcaoRodada } from './rodada'
// Partida do modo tripulação (pura, sem rede). O aparelho do professor é o "cérebro": guarda um jogo por barco,
// aplica as ações que chegam dos celulares e publica a visão de cada barco.
import { CHARS, CHAR_ORDER } from '@/lib/engine/data'
import { RHYTHMS } from '@/lib/engine/rules'
import { reducer, type Action } from '@/lib/engine/reducer'
import { addDiary, cargoRequests, newGame } from '@/lib/engine/sim'
import type { CharId, GameState, Post } from '@/lib/engine/types'
import { porBarco, type Lobby } from './lobby'

/** Eleição inicial do capitão: um turno, só entre pessoas reais do barco; empate vai a sorteio anunciado. */
export interface Eleicao {
  candidatos: CharId[]
  /** id da pessoa → personagem em quem votou */
  votos: Record<string, CharId>
  resultado: { vencedor: CharId; sorteio: boolean; contagem: Record<string, number> } | null
}

export interface BarcoJogo {
  estado: GameState
  /** id da pessoa (p1, p2…) → personagem que ela conduz. Quem passa de cinco acompanha sem personagem. */
  quem: Record<string, CharId>
  eleicao: Eleicao | null
  /** Quem já achou o próprio barco (procurar e sentar junto vem antes da votação). */
  achou: Record<string, true>
  /** Pessoas tiradas da partida pelo professor (podem voltar). O personagem delas reage pela simulação. */
  fora: string[]
  /** id da pessoa → nome, para dizer "Maria é Haru" nos celulares. */
  nomes?: Record<string, string>
  /** Contador que muda a cada ação aceita; o celular usa para saber que há novidade. */
  versao: number
}

export interface Partida {
  barcos: Record<number, BarcoJogo>
}

/** Projeção de jogo compartilhada, sem cédulas ou texto da síntese. */
export interface VisaoBarco {
  versaoSintese?: number
  estado: GameState
  quem: Record<string, CharId>
  eleicao: (Omit<Eleicao, 'votos'> & { votos: Record<string, true> }) | null
  achou: Record<string, true>
  fora: string[]
  nomes?: Record<string, string>
  versao: number
}

/**
 * O professor retém as cédulas originais. A cópia entregue ao barco
 * sinaliza quem já votou sem transmitir a escolha, inclusive em retomadas.
 */
export function visaoDe(b: BarcoJogo): VisaoBarco {
  const { estado: s, eleicao, quem, nomes, versao } = b
  const op = s.opportunity
  const votou = (votos: Record<string, string>) => Object.fromEntries(Object.keys(votos).map(p => [p, true as const]))
  const estado: GameState = {
    ...s, boatSummary: undefined, reflections: {}, mood: {}, moodStop: {},
    opportunity: op?.vote ? { ...op, vote: {
      ...op.vote, lines: [],
      ballots: Object.fromEntries(Object.keys(op.vote.ballots ?? {}).map(id => [id, 'registrado'])),
    } } : op,
    decisions: s.decisions.map(d => {
      if (d.vote) return { ...d, vote: { ...d.vote, ballots: [], captainBallot: '' } }
      if (d.opportunityId.startsWith('m1')) return { ...d, optionLabel: 'Votação sobre o comando',
        optionId: 'votacao', marks: d.marks.filter(m => !m.criterion.includes('capitão votou')) }
      return d
    }),
    diary: s.diary.map(e => {
      if (e.kind === 'voto' && e.text.startsWith('Votação (')) return { ...e, text: 'Votação concluída. Veja a decisão do barco.' }
      if (e.kind === 'voto' && e.text.includes(' Votos: ')) return { ...e, text: 'Votação sobre o comando. ' + e.text.split('. Resultado: ').pop() }
      if (e.kind === 'voto' && e.text.includes(' Falas registradas: ')) return { ...e, text: e.text.split(' Falas registradas: ')[0] }
      if (e.kind === 'decisao' && e.text.startsWith('Uma votação sobre o comando:')) return { ...e, text: 'Votação sobre o comando.' }
      return e
    }),
  }
  return { estado, quem, versaoSintese: s.boatSummary?.version, eleicao: eleicao && { ...eleicao, votos: votou(eleicao.votos) },
    achou: b.achou ?? {}, fora: b.fora ?? [], nomes, versao }
}

/** Monta um jogo por barco: mesma rota e mesmo clima para todos (semente da sala), pessoas ligadas aos personagens em ordem. */
export function iniciarPartida(l: Lobby): Partida {
  const barcos: Record<number, BarcoJogo> = {}
  for (let b = 1; b <= l.barcos; b++) {
    const pessoas = porBarco(l, b)
    const quem: Record<string, CharId> = {}
    pessoas.slice(0, CHAR_ORDER.length).forEach((p, i) => {
      quem[p.id] = CHAR_ORDER[i]
    })
    const humanos = Object.values(quem)
    let estado = newGame('grupo', l.semente, l.pontos)
    estado = reducer(estado, { type: 'START' })
    estado = { ...estado, humans: humanos }
    barcos[b] = {
      estado,
      quem,
      eleicao: { candidatos: humanos, votos: {}, resultado: null },
      achou: {},
      fora: [],
      nomes: Object.fromEntries(pessoas.map((p) => [p.id, p.nome])),
      versao: 1,
    }
  }
  return { barcos }
}

export const barcoDaPessoa = (l: Lobby, id: string) => l.participantes.find((p) => p.id === id)?.barco ?? null

/** O que cada função pode decidir sozinha (as demais escolhas são do capitão). */
const CHAVES_DA_FUNCAO: Record<Exclude<Post, 'comando'>, string[]> = {
  // Remo e casco é uma função só, com duas pessoas iguais: as duas escolhem ritmo, técnica, postura e a ação do casco
  remo: ['technique', 'stance', 'rhythmOrdered', 'cascoAction'],
  navegacao: ['navFocus'],
  casco: ['technique', 'stance', 'rhythmOrdered', 'cascoAction'],
  provisoes: ['timing', 'restId', 'talkId', 'quota'],
}

/** Participantes podem votar, objetar, abrir votação e fazer o pedido de sua função. */
const DE_TODOS = new Set<Action['type']>(['CAST_VOTE', 'OBJECT', 'OPEN_MUTINY', 'SET_REQUEST'])
/** Ações que ninguém manda pela rede. */
const PROIBIDAS = new Set<Action['type']>(['NEW_GAME', 'RESTART', 'RESTORE', 'START', 'PICK_CAPTAIN', 'SET_HUMANS', 'SET_CAPTAIN', 'REVOTE'])

export interface Resultado {
  ok: boolean
  motivo?: string
}

/** Todas as pessoas do barco já se encontraram: só então abre a votação do capitão. */
export const presentes = (b: { quem: Record<string, CharId>; fora?: string[] }) => Object.keys(b.quem).filter((p) => !(b.fora ?? []).includes(p))

export const todosAcharam = (b: { quem: Record<string, CharId>; achou?: Record<string, true>; fora?: string[] }) =>
  presentes(b).every((p) => b.achou?.[p])

/** Aplica o voto da eleição inicial. Fecha quando todas as pessoas reais votaram. */
function votarEleicao(b: BarcoJogo, pessoa: string, voto: CharId): Resultado {
  const e = b.eleicao
  if (!e || e.resultado) return { ok: false, motivo: 'Não há eleição aberta.' }
  if (!(pessoa in b.quem)) return { ok: false, motivo: 'Você acompanha sem voto.' }
  if (b.estado.phase === 'captain' && !todosAcharam(b)) return { ok: false, motivo: 'Esperem todas as pessoas acharem o barco.' }
  if (!e.candidatos.includes(voto)) return { ok: false, motivo: 'Esse nome não concorre.' }
  if ((b.fora ?? []).includes(pessoa)) return { ok: false, motivo: 'Você está fora da partida.' }
  e.votos[pessoa] = voto
  fecharEleicao(b)
  return { ok: true }
}

/** Fecha a eleição quando todas as pessoas presentes votaram. Quem foi tirada da partida não conta. */
function fecharEleicao(b: BarcoJogo) {
  const e = b.eleicao
  if (!e || e.resultado) return
  const pres = presentes(b)
  if (!pres.length || pres.some((p) => !(p in e.votos))) return
  const contagem: Record<string, number> = {}
  for (const p of pres) contagem[e.votos[p]] = (contagem[e.votos[p]] ?? 0) + 1
  const topo = Math.max(...Object.values(contagem))
  const lideres = CHAR_ORDER.filter((k) => contagem[k] === topo)
  // sorteio anunciado e reproduzível: depende só da semente e do número de pessoas
  const sorteio = lideres.length > 1
  const vencedor = sorteio ? lideres[((b.estado.seed ?? 0) + lideres.length) % lideres.length] : lideres[0]
  e.resultado = { vencedor, sorteio, contagem }
  b.estado =
    b.estado.phase === 'captain'
      ? reducer(b.estado, { type: 'PICK_CAPTAIN', id: vencedor })
      : reducer(b.estado, { type: 'SET_CAPTAIN', id: vencedor, motivo: 'Nova votação do capitão' })
  // eleição no meio do jogo (saiu quem comandava): a troca de comando em andamento perde o sentido
  if (b.estado.phase !== 'captain') {
    b.estado.captainVotePending = false
    b.estado.runoff = undefined
    if (b.estado.opportunity?.id === 'c1-capitao' && !b.estado.seenOpportunities.includes('c1-capitao')) b.estado.seenOpportunities.push('c1-capitao')
    if (b.estado.opportunity && ['c1-capitao', 'c2-quem', 'c3-segundo-turno'].includes(b.estado.opportunity.id)) b.estado.opportunity = null
  }
  const nome = (id: string) => CHARS[id as CharId].name
  const placar = Object.entries(contagem).map(([id, n]) => `${nome(id)} ${n}`).join(', ')
  addDiary(b.estado, 'voto', `Eleição do capitão: ${placar}.${sorteio ? ' Empate resolvido por sorteio.' : ''} ${nome(vencedor)} comanda.`)
  b.versao++
}

/** Abre uma nova eleição do capitão entre as pessoas presentes (pedido do professor, ou quem comandava saiu). */
export function abrirEleicao(p: Partida, barco: number): Resultado {
  const b = p.barcos[barco]
  if (!b) return { ok: false, motivo: 'Barco não encontrado.' }
  if (b.estado.phase === 'ending') return { ok: false, motivo: 'A partida já terminou.' }
  const candidatos = presentes(b).map((id) => b.quem[id])
  if (!candidatos.length) return { ok: false, motivo: 'Ninguém presente neste barco.' }
  b.eleicao = { candidatos, votos: {}, resultado: null }
  b.versao++
  return { ok: true }
}

export const eleicaoAberta = (b: { eleicao: Pick<Eleicao, 'resultado'> | null }) => !!b.eleicao && !b.eleicao.resultado

/** Repete a votação que está aberta (a eleição do capitão ou uma votação de cena). */
export function repetirVotacao(p: Partida, barco: number): Resultado {
  const b = p.barcos[barco]
  if (!b) return { ok: false, motivo: 'Barco não encontrado.' }
  if (eleicaoAberta(b)) {
    b.eleicao!.votos = {}
    b.versao++
    return { ok: true }
  }
  const op = b.estado.opportunity
  if (op?.step === 'vote' && op.vote && !op.vote.winner) {
    b.estado = reducer(b.estado, { type: 'REVOTE' })
    b.versao++
    return { ok: true }
  }
  return { ok: false, motivo: 'Não há votação aberta neste barco.' }
}

/**
 * Confere quem está presente em cada barco (a sala mudou: alguém foi tirado ou voltou) e acerta o jogo:
 * o personagem de quem saiu passa a reagir pela simulação; se saiu quem comandava, abre uma nova eleição.
 * Devolve os barcos que mudaram.
 */
export function sincronizar(p: Partida, l: Lobby): number[] {
  const mudados: number[] = []
  for (const [n, b] of Object.entries(p.barcos)) {
    const barco = Number(n)
    const fora = Object.keys(b.quem).filter((id) => {
      const x = l.participantes.find((q) => q.id === id)
      return !x || !!x.fora || x.barco !== barco
    })
    const igual = fora.length === (b.fora ?? []).length && fora.every((id) => (b.fora ?? []).includes(id))
    if (igual) continue
    b.fora = fora
    const humanos = presentes(b).map((id) => b.quem[id])
    if (humanos.length < 3 && b.estado.opportunity && ['c2-quem', 'c3-segundo-turno'].includes(b.estado.opportunity.id)) {
      // sobram menos de dois nomes para escolher: a troca em andamento perde o sentido
      b.estado.opportunity = null
      b.estado.captainVotePending = false
      b.estado.runoff = undefined
    }
    b.estado = reducer(b.estado, { type: 'SET_HUMANS', humans: humanos })
    const op = b.estado.opportunity
    if (op && ['c2-quem', 'c3-segundo-turno'].includes(op.id) && op.vote && !op.vote.winner && op.vote.choices.some((c) => !humanos.includes(c.id as CharId))) {
      // um dos nomes em votação saiu da partida: a troca recomeça se alguém pedir de novo
      b.estado.opportunity = null
      b.estado.captainVotePending = false
      b.estado.runoff = undefined
    }
    if (b.estado.captainVotePending && !b.estado.opportunity && humanos.length < 3) {
      b.estado.captainVotePending = false
      b.estado.runoff = undefined
    }
    if (b.eleicao && !b.eleicao.resultado) {
      for (const id of fora) delete b.eleicao.votos[id]
      b.eleicao.candidatos = humanos
      for (const [id, voto] of Object.entries(b.eleicao.votos)) if (!humanos.includes(voto as CharId)) delete b.eleicao.votos[id]
      fecharEleicao(b)
    } else if (b.estado.phase !== 'captain' && b.estado.phase !== 'ending' && humanos.length && b.estado.captain && !humanos.includes(b.estado.captain)) {
      abrirEleicao(p, barco)
    }
    conferirComando(p, barco)
    b.versao++
    mudados.push(barco)
  }
  return mudados
}

/**
 * Aplica uma ação de uma pessoa ao jogo do barco, depois de conferir se ela pode.
 * Capitão: comanda tudo. Outras pessoas: votam, registram objeção às ordens que receberam e decidem a própria função.
 */
export function aplicarAcao(p: Partida, barco: number, pessoa: string, acao: Record<string, any>): Resultado {
  const b = p.barcos[barco]
  if (!b) return { ok: false, motivo: 'Barco não encontrado.' }
  if (!Object.hasOwn(b.quem, pessoa)) return { ok: false, motivo: 'Você não está neste barco.' }
  const eu = b.quem[pessoa]
  if (acao.tipo !== 'ACHEI' && acao.tipo !== 'ELEICAO' && eleicaoAberta(b) && b.estado.phase !== 'captain') return { ok: false, motivo: 'O jogo espera a votação do capitão.' }
  if ((b.fora ?? []).includes(pessoa)) return { ok: false, motivo: 'Você está fora da partida.' }

  if (acao.tipo === 'ACHEI') {
    b.achou = { ...(b.achou ?? {}), [pessoa]: true }
    b.versao++
    return { ok: true }
  }

  if (acao.tipo === 'ELEICAO') {
    const r = votarEleicao(b, pessoa, acao.voto as CharId)
    if (r.ok) b.versao++
    return r
  }

  const a = acao as Action
  if (!a || typeof a.type !== 'string' || PROIBIDAS.has(a.type)) return { ok: false, motivo: 'Ação não permitida.' }
  const s = b.estado
  if (!eu) return { ok: false, motivo: 'Você acompanha sem personagem.' }
  if (a.type === 'SONDAR_RODADA' || a.type === 'RECOLHER_RODADA' || a.type === 'ACOLHER_TAREFA' || a.type === 'CONSIDERAR_SINAL' || a.type === 'PEDIR_OUTRA_LEITURA') {
    const r = resolverRodada(s, eu, a as AcaoRodada, (antes, id, task) => reducer(antes, { type: 'ASSIGN', id, task }))
    if (r.ok && r.estado !== s) { b.estado = r.estado; b.versao++ }
    return { ok: r.ok, motivo: r.motivo }
  }
  const ehCapitao = s.captain === eu

  if (!ehCapitao && s.crew[eu].incapacitated && ['SET_RHYTHM', 'SET_QUOTA', 'SET_FN', 'OPEN_MUTINY', 'ATENDER', 'DAR_MAR', 'AVISAR', 'GUIAR', 'SEGURAR'].includes(a.type)) return { ok: false, motivo: 'Você está sem condição de atuar agora.' }
  const char = (x: unknown): x is CharId => typeof x === 'string' && (CHAR_ORDER as readonly string[]).includes(x)
  const inv = { ok: false as const, motivo: 'Escolha inválida.' }
  const x = a as unknown as Record<string, unknown>
  if (a.type === 'DAR_MAR' && !((x.kind === 'water' || x.kind === 'food') && char(x.para))) return inv
  if (a.type === 'PEDIR' && x.tipo !== 'agua' && x.tipo !== 'racao') return inv
  if (a.type === 'GUIAR' && !['esq', 'dir', 'igual'].includes(x.lado as string)) return inv
  if (a.type === 'AVISAR' && x.para !== 'todos' && x.para !== 'capitao') return inv
  if (a.type === 'SET_QUOTA' && !(char(x.id) && (x.kind === 'water' || x.kind === 'food') && typeof x.on === 'boolean')) return inv
  if (a.type === 'SET_LOAD' && !(typeof x.value === 'number' && Number.isFinite(x.value))) return inv
  if (a.type === 'SET_REQUEST') {
    const ld = x.load as Record<string, unknown> | undefined
    if (!ld || typeof ld !== 'object' || !(['water', 'food', 'wood'] as const).every((k) => typeof ld[k] === 'number' && Number.isFinite(ld[k]))) return inv
  }
  if (a.type === 'REMO_DIR' && s.crossing && (s.crossing.consertando === eu || s.crossing.restId === eu)) return { ok: false, motivo: 'Você não está no remo agora.' }
  if (a.type === 'SEGURAR' && typeof x.ativo !== 'boolean') return inv
  if (a.type === 'SET_RHYTHM' && !(typeof x.rhythm === 'string' && Object.prototype.hasOwnProperty.call(RHYTHMS, x.rhythm))) return inv
  if ((a.type === 'ASSIGN' || a.type === 'CANCEL' || a.type === 'SET_POST') && !char(x.id)) return inv
  if (a.type === 'SET_POST' && !['remo', 'casco', 'navegacao', 'provisoes'].includes(x.post as string)) return inv
  if (a.type === 'SET_LOAD' && !['water', 'food', 'wood'].includes(x.kind as string)) return inv
  // As versões antigas enviavam reflexões individuais ao sair do campo de texto.
  if (x.type === 'SET_REFLECTION' || x.type === 'SET_MOOD') return inv
  if (a.type === 'SET_BOAT_SUMMARY' && (!ehCapitao || s.phase !== 'ending' ||
      x.version !== (s.boatSummary?.version ?? 0) || typeof x.text !== 'string' ||
      !x.text.trim() || x.text.length > 800)) return inv
  if (a.type === 'SET_FN') {
    if (!x.patch || typeof x.patch !== 'object') return inv
    const pt = x.patch as Record<string, unknown>
    const ENUMS0: Record<string, readonly unknown[]> = { technique: ['longa', 'curta', null], stance: ['seguir', 'contornar', null], cascoAction: ['esgotar', 'vedar', 'reforcar', null], timing: ['antes', 'durante', 'depois', null], navFocus: ['carta', 'luneta', null], quota: [null] }
    for (const [k, v] of Object.entries(pt)) {
      if (!['technique', 'stance', 'navFocus', 'cascoAction', 'timing', 'restId', 'talkId', 'rhythmOrdered', 'quota'].includes(k)) return inv
      if (k in ENUMS0 && !ENUMS0[k].includes(v)) return inv
      if (k === 'rhythmOrdered' && v !== null && typeof v !== 'boolean') return inv
      if ((k === 'restId' || k === 'talkId') && v !== null && !char(v)) return inv
      if (k === 'restId' && v !== null && (v === s.captain || s.crew[v as CharId].incapacitated || s.crew[v as CharId].post === 'provisoes')) return inv
      if (k === 'talkId' && v === eu) return inv
    }
  }
  let final: Action = a
  if (a.type === 'CAST_VOTE') final = { ...a, who: eu }
  else if (a.type === 'OBJECT') final = { type: 'OBJECT', orderId: (a as { orderId: number }).orderId, who: eu } as unknown as Action
  else if (a.type === 'OPEN_MUTINY') {
    if (ehCapitao) return { ok: false, motivo: 'Quem comanda não abre votação sobre o próprio comando.' }
    final = { type: 'OPEN_MUTINY', who: eu }
  } else if (a.type === 'REMADAS' || a.type === 'CONSERTAR') {
    const post = s.crew[eu].post
    if (post !== 'remo' && post !== 'casco') return { ok: false, motivo: 'Isso é de Remo e casco.' }
    if (s.crew[eu].incapacitated) return { ok: false, motivo: 'Sem condição de remar agora.' }
    final = { ...a, who: eu }
  } else if (a.type === 'REMO_DIR') {
    if (s.crew[eu].post !== 'casco' && s.crew[eu].post !== 'remo') return { ok: false, motivo: 'Isso é de Remo e casco.' }
    if (s.crew[eu].incapacitated) return { ok: false, motivo: 'Sem condição de remar agora.' }
  } else if (a.type === 'PEDIR') {
    final = { type: 'PEDIR', who: eu, tipo: a.tipo }
  } else if (a.type === 'ATENDER' || a.type === 'DAR_MAR') {
    if (s.crew[eu].post !== 'provisoes') return { ok: false, motivo: 'Isso é de Provisões e cuidado.' }
    final = { ...a, who: eu }
  } else if (a.type === 'GUIAR') {
    if (s.crew[eu].post !== 'navegacao') return { ok: false, motivo: 'Isso é da Navegação.' }
    final = { ...a, who: eu }
  } else if (a.type === 'AVISAR') {
    if (s.crew[eu].post !== 'navegacao') return { ok: false, motivo: 'Isso é da Navegação.' }
    final = { ...a, who: eu }
  } else if (a.type === 'TAREFA') {
    if (typeof a.nota !== 'number' || !Number.isFinite(a.nota)) return { ok: false, motivo: 'Nota inválida.' }
    final = { type: 'TAREFA', who: eu, nota: a.nota, hora: typeof a.hora === 'number' ? a.hora : undefined }
  } else if (a.type === 'SET_REQUEST') {
    const minha = cargoRequests(s).find((r) => r.who === eu)
    if (!minha || minha.fn !== a.fn) return { ok: false, motivo: 'Esse pedido é de outra função.' }
  }
  else if (!ehCapitao) {
    const post = s.crew[eu].post
    if (DE_TODOS.has(a.type)) {
      // segue
    } else if (post !== 'comando' && a.type === 'SET_RHYTHM' && (post === 'remo' || post === 'casco')) final = { ...a, own: true }
    else if (post !== 'comando' && a.type === 'SET_QUOTA' && post === 'provisoes') final = { ...a, own: true }
    else if (post !== 'comando' && a.type === 'SET_FN') {
      const permitidas = CHAVES_DA_FUNCAO[post as Exclude<Post, 'comando'>]
      const patch = Object.fromEntries(Object.entries(a.patch).filter(([k]) => permitidas.includes(k)))
      if (!Object.keys(patch).length) return { ok: false, motivo: 'Essa escolha é de outra função.' }
      const ENUMS: Record<string, readonly unknown[]> = { technique: ['longa', 'curta', null], stance: ['seguir', 'contornar', null], cascoAction: ['esgotar', 'vedar', 'reforcar', null], timing: ['antes', 'durante', 'depois', null] }
      for (const [k, v] of Object.entries(patch)) {
        if (k in ENUMS && !ENUMS[k].includes(v as never)) return { ok: false, motivo: 'Escolha inválida.' }
        if ((k === 'restId' || k === 'talkId') && v !== null && !CHAR_ORDER.includes(v as CharId)) return { ok: false, motivo: 'Escolha inválida.' }
      }
      final = { type: 'SET_FN', patch, own: true, autor: eu } as unknown as Action
    } else return { ok: false, motivo: 'Só o capitão faz isso.' }
  }
  if (a.type === 'RESOLVE_VOTE' || a.type === 'CHOOSE' || a.type === 'CONSULT') {
    if (!ehCapitao) return { ok: false, motivo: 'Só o capitão faz isso.' }
  }

  if (ehCapitao && a.type === 'SET_FN') final = { ...(final as object), own: undefined, autor: undefined } as unknown as Action
  const antes = s
  try {
    b.estado = reducer(s, final)
  } catch {
    return { ok: false, motivo: 'Ação inválida.' }
  }
  if (b.estado !== antes) b.versao++
  if (b.estado.captain !== antes.captain && b.eleicao?.resultado) b.eleicao = null
  conferirComando(p, barco)
  return { ok: true }
}

/** Se quem comanda não está mais na partida (saiu antes de a troca terminar), abre nova eleição. */
function conferirComando(p: Partida, barco: number) {
  const b = p.barcos[barco]
  const humanos = presentes(b).map((id) => b.quem[id])
  const s = b.estado
  if (s.phase === 'captain' || s.phase === 'ending' || !humanos.length || !s.captain || humanos.includes(s.captain) || eleicaoAberta(b)) return
  abrirEleicao(p, barco)
}

/** Resumo para o painel do professor. */
export interface Leitura {
  barco: number
  fase: GameState['phase']
  ponto: number
  pontos: number
  capitao: CharId | null
  hora: number
  casco: number
  decisoes: number
  objecoes: number
  ordens: number
  desfecho: string | null
  funcoes: { remadas: number; avisos: number; pedidos: number; tensao: number; agua: number }
}

export function ler(b: BarcoJogo, barco: number): Leitura {
  const s = b.estado
  return {
    barco,
    fase: s.phase,
    ponto: s.stop ?? 1,
    pontos: s.points ?? 3,
    capitao: s.captain,
    hora: s.crossing ? s.crossing.hourIdx : s.hour,
    casco: Math.round(s.hull),
    decisoes: s.decisions.length,
    objecoes: (s.orders ?? []).filter((o) => o.objection).length,
    ordens: (s.orders ?? []).length,
    desfecho: s.outcome ? s.outcome.title : null,
    funcoes: {
      remadas: s.diary.filter((e) => e.kind === 'remo').length,
      avisos: s.diary.filter((e) => e.kind === 'aviso').length,
      pedidos: s.diary.filter((e) => e.kind === 'pedido').length,
      tensao: Math.round(Object.values(s.crew).reduce((a, m) => a + m.tension, 0) / Math.max(1, Object.keys(s.crew).length)),
      agua: Math.round(s.supplies.water),
    },
  }
}
