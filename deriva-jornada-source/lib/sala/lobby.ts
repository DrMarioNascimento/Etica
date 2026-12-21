// Estado da sala de espera do modo tripulação (puro, sem rede): quem entrou e em que barco está.
/** Grade única de 40 figurinhas do padrão de sala (sem 🐸). Até 40 pessoas, ninguém repete. */
export const EMOJIS = ['🦊', '🐨', '🦉', '🐙', '🦁', '🐼', '🐝', '🐯', '🐱', '🐰', '🐻', '🐧', '🦋', '🐢', '🐬', '🦈', '🦅', '🐘', '🦒', '🐵', '🦄', '🐞', '🦜', '🐳', '🔬', '🧬', '🦴', '💪', '⚡', '🧠', '🫀', '🫁', '🧪', '🚀', '🌟', '🔥', '🏆', '⚽', '🏀', '🍀']

/** Três modos de condução: só o celular, só o telão ou celular + telão. */
export type ModoSala = 'celular' | 'telao' | 'ambos'

export interface Participante {
  id: string
  nome: string
  /** Figurinha escolhida na entrada. */
  emoji?: string
  /** Aparelho de quem entrou (para a expulsão valer para o aparelho). */
  uid?: string
  barco: number | null
  /** Tirada da partida pelo professor (abandono, problema técnico). Pode voltar com o mesmo nome. */
  fora?: boolean
}

export interface Lobby {
  codigo: string
  fase: 'sala' | 'jogo' | 'encerrada'
  liberada: boolean
  /** Como o professor conduz. Em 'ambos' a sala nasce travada até o telão conectar. */
  modo?: ModoSala
  /** Quem foi expulso e ainda não teve a volta liberada. */
  banidos?: Array<{ uid: string; nome: string; emoji?: string }>
  pausada?: boolean
  ultimoId?: number
  /** Tamanho desejado de cada barco (de 3 a 5). */
  tamanho: number
  participantes: Participante[]
  /** Quantidade de barcos formados (0 = ainda não formados). */
  barcos: number
  /** Pontos da rota, contando o Recomeço e o continente: 3, 4 ou 5. O professor escolhe pelo tempo da aula. */
  pontos: 3 | 4 | 5
  /** Semente do sorteio da rota: igual para todos os barcos da sala, para poderem ser comparados. */
  semente: number
  /** Andamento público de cada barco, para o telão mostrar os resultados do começo ao fim (sem números de casco ou estoque). */
  andamento?: Array<{ barco: number; fase: string; ponto: number; pontos: number; desfecho: string | null }>
}

/** Duração estimada da partida, em minutos, para cada tamanho de rota. */
export const MINUTOS_POR_PONTOS: Record<3 | 4 | 5, string> = { 3: '50 a 70', 4: '75 a 90', 5: '100 a 120' }

/** Cor de cada barco, para a pessoa achar o seu no telão e no celular. */
export const CORES_BARCO = [
  { nome: 'vermelho', hex: '#e5484d' },
  { nome: 'azul', hex: '#3e8ef7' },
  { nome: 'verde', hex: '#30a46c' },
  { nome: 'amarelo', hex: '#f5c518' },
  { nome: 'roxo', hex: '#8e4ec6' },
  { nome: 'laranja', hex: '#f76b15' },
  { nome: 'rosa', hex: '#e93d82' },
  { nome: 'turquesa', hex: '#12a594' },
]
export const corDoBarco = (n: number) => CORES_BARCO[(n - 1) % CORES_BARCO.length]

export const TAM_MIN = 3
export const TAM_MAX = 5
/** Tamanho ideal que o sistema busca ao dividir a turma (a escolha é automática). */
const ALVO_BARCO = 4.5

export const novaSala = (codigo: string): Lobby => ({ codigo, fase: 'sala', liberada: true, tamanho: 5, participantes: [], barcos: 0, pontos: 3, semente: Math.floor(Math.random() * 2 ** 31) })

const chave = (s: string) => s.trim().toLowerCase()

/** Entrada de uma pessoa: devolve o novo estado e o id dela (ou o erro). */
export function entrar(
  l: Lobby,
  nome: string,
  reassumir: boolean,
  atual?: string,
  emoji?: string,
  uid?: string,
): { lobby: Lobby; ok: boolean; id?: string; erro?: string; cod?: number } {
  if (l.fase === 'encerrada') return { lobby: l, ok: false, erro: 'Esta sala foi encerrada pelo professor.' }
  if (atual && l.participantes.some((p) => p.id === atual)) return { lobby: voltarParaPartida(l, atual), ok: true, id: atual }
  if (uid && (l.banidos ?? []).some((b) => b.uid === uid)) return { lobby: l, ok: false, erro: 'O professor tirou você da sala. Espere ele liberar a sua volta.', cod: 403 }
  if (nome.replace(/[^\p{L}]/gu, '').length < 2) return { lobby: l, ok: false, erro: 'Digite um nome com pelo menos 2 letras.' }
  const ex = l.participantes.find((p) => chave(p.nome) === chave(nome))
  if (ex) {
    if (reassumir) return { lobby: voltarParaPartida(l, ex.id), ok: true, id: ex.id }
    return { lobby: l, ok: false, erro: 'Já existe esse nome na sala.', cod: 412 }
  }
  if (!l.liberada && l.fase === 'sala') return { lobby: l, ok: false, erro: 'A entrada não está liberada.' }
  if (l.fase === 'jogo') return { lobby: l, ok: false, erro: 'A partida já começou.' }
  if (!emoji || !EMOJIS.includes(emoji)) return { lobby: l, ok: false, erro: 'Escolha uma figurinha.' }
  if (l.participantes.length < EMOJIS.length && l.participantes.some((p) => p.emoji === emoji)) return { lobby: l, ok: false, erro: 'Essa figurinha já foi escolhida. Escolha outra.', cod: 413 }
  const ultimoId = l.participantes.reduce((m, p) => Math.max(m, Number(p.id.slice(1)) || 0), l.ultimoId ?? 0) + 1
  const id = 'p' + ultimoId
  return { lobby: { ...l, ultimoId, participantes: [...l.participantes, { id, nome, emoji, uid, barco: null }] }, ok: true, id }
}

/** Durante a partida: tira a pessoa do jogo sem apagar o lugar dela. O personagem passa a reagir pela simulação. */
export const tirarDaPartida = (l: Lobby, id: string): Lobby => ({
  ...l,
  participantes: l.participantes.map((p) => (p.id === id ? { ...p, fora: true } : p)),
})

/** A pessoa volta para o mesmo barco e o mesmo personagem, sem perder nada. */
export function voltarParaPartida(l: Lobby, id: string): Lobby {
  if (!l.participantes.some((p) => p.id === id && p.fora)) return l
  return { ...l, participantes: l.participantes.map((p) => (p.id === id ? { ...p, fora: false } : p)) }
}

export const expulsar = (l: Lobby, id: string): Lobby => {
  const p = l.participantes.find((x) => x.id === id)
  const banidos = p?.uid ? [...(l.banidos ?? []).filter((b) => b.uid !== p.uid), { uid: p.uid, nome: p.nome, emoji: p.emoji }] : l.banidos
  return expulsarSemBanir({ ...l, banidos }, id)
}
/** Libera a volta de quem foi expulso. */
export const liberarVolta = (l: Lobby, uid: string): Lobby => ({ ...l, banidos: (l.banidos ?? []).filter((b) => b.uid !== uid) })
const expulsarSemBanir = (l: Lobby, id: string): Lobby => ({ ...l, ultimoId: Math.max(l.ultimoId ?? 0, Number(id.slice(1)) || 0), participantes: l.participantes.filter((p) => p.id !== id) })

export const mover = (l: Lobby, id: string, barco: number | null): Lobby => ({
  ...l,
  participantes: l.participantes.map((p) => (p.id === id ? { ...p, barco } : p)),
})

/** Quantos barcos formar para n pessoas, com 3 a 5 por barco e o mais perto possível do tamanho desejado. */
export function quantosBarcos(n: number, tamanho: number): number {
  if (n < TAM_MIN) return n > 0 ? 1 : 0
  let melhor = 1
  let dist = Infinity
  for (let k = 1; k <= Math.floor(n / TAM_MIN); k++) {
    const m = n / k
    if (m > TAM_MAX) continue
    const d = Math.abs(m - ALVO_BARCO)
    if (d < dist) {
      dist = d
      melhor = k
    }
  }
  return melhor
}

/** Sorteia as pessoas nos barcos, com tamanhos o mais iguais possível. */
export function sortear(l: Lobby, aleatorio: () => number = Math.random): Lobby {
  const n = l.participantes.length
  const k = quantosBarcos(n, l.tamanho)
  if (!k) return { ...l, barcos: 0 }
  const ids = l.participantes.map((p) => p.id)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  const barcoDe = new Map(ids.map((id, i) => [id, (i % k) + 1]))
  return { ...l, barcos: k, participantes: l.participantes.map((p) => ({ ...p, barco: barcoDe.get(p.id) ?? null })) }
}

export const porBarco = (l: Lobby, barco: number) => l.participantes.filter((p) => p.barco === barco)
export const semBarco = (l: Lobby) => l.participantes.filter((p) => p.barco == null)
/** Pronto para começar: todos em barcos de 3 a 5 pessoas. */
export function podeComecar(l: Lobby): { ok: boolean; motivo?: string } {
  if (!l.barcos) return { ok: false, motivo: 'Forme os barcos primeiro.' }
  if (semBarco(l).length) return { ok: false, motivo: 'Há pessoas sem barco.' }
  for (let b = 1; b <= l.barcos; b++) {
    const t = porBarco(l, b).length
    if (t < TAM_MIN || t > TAM_MAX) return { ok: false, motivo: `O barco ${b} precisa ter de ${TAM_MIN} a ${TAM_MAX} pessoas.` }
  }
  return { ok: true }
}
