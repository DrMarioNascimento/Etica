// Funções do mar e da ilha em modo tripulação: janela de remadas, consertar o casco,
// pedidos de provisões, avisos da Navegação e tarefas da ilha feitas de fato.
// Tudo aqui é puro (sem rede) e só vale no modo grupo; o solo continua como era.
import { CHAR_ORDER } from './data'
import {
  addDiary,
  addTension,
  adjust,
  effectiveCurrent,
  functionHolder,
  nameOf,
  recordOrder,
} from './sim'
import type { CharId, CrossingState, GameState, Pedido, PedidoTipo, Post } from './types'

/** Remadas por lado em cada hora do mar. A janela se mede em remadas, nunca em segundos. */
export const META_REMADAS = 16

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))

/** As duas pessoas de Remo e casco que estão em condição de atuar. */
export function pessoasDeRemoECasco(s: GameState): CharId[] {
  return CHAR_ORDER.filter((id) => {
    const c = s.crew[id]
    return (c.post === 'remo' || c.post === 'casco') && !c.incapacitated
  })
}

export const ehHumano = (s: GameState, id: CharId) => !!s.humans?.includes(id)

/** Lado do remo de cada posto. Quem tem o posto Remo fica com a esquerda; quem tem Casco, com a direita. */
export const ladoDoPosto = (post: Post): 'esq' | 'dir' | null => (post === 'remo' ? 'esq' : post === 'casco' ? 'dir' : null)

/** A janela só existe no modo tripulação, quando alguma das duas pessoas de Remo e casco é real. */
export function precisaJanela(s: GameState): boolean {
  if (s.mode !== 'grupo' || s.phase !== 'crossing' || !s.crossing?.route) return false
  return pessoasDeRemoECasco(s).some((id) => ehHumano(s, id) && !descansa(s, id))
}

export function abrirJanela(s: GameState) {
  const c = s.crossing
  if (!c) return
  c.janela = { meta: META_REMADAS, esq: 0, dir: 0, regEsq: 0, regDir: 0, terminou: [] }
  addDiary(s, 'sistema', 'Remar: a janela de remadas abriu.')
}

/** Quem foi mandado descansar nesta hora não rema nem conserta. */
export const descansa = (s: GameState, id: CharId) => !!s.crossing && s.crossing.restId === id && s.crew[id].post !== 'provisoes'

/** Quem tem de terminar antes de a janela fechar sozinha. */
export function aguardandoRemadas(s: GameState): CharId[] {
  // quem conserta também termina a sua parte (esgotar ou "Terminei") antes de a hora fechar
  return pessoasDeRemoECasco(s).filter((id) => ehHumano(s, id) && !descansa(s, id))
}

export function janelaCompleta(s: GameState): boolean {
  const j = s.crossing?.janela
  if (!j) return false
  return aguardandoRemadas(s).every((id) => j.terminou.includes(id))
}

export function ladosDe(s: GameState, id: CharId): ('esq' | 'dir')[] {
  const c = s.crossing
  const eu = ladoDoPosto(s.crew[id].post)
  if (!c || !eu) return []
  const outro = pessoasDeRemoECasco(s).find((x) => x !== id)
  // quem consertava assumiu o lado do outro; quem fica remando assume os dois
  if (c.consertando === id) return []
  if (c.consertando && c.consertando === outro) return ['esq', 'dir']
  if (!outro) return [eu]
  return [eu]
}

export interface RemadasEntrada {
  esq?: number
  dir?: number
  regEsq?: number
  regDir?: number
  /** Golpes de esgotar de quem está consertando. */
  bomba?: number
  fim?: boolean
}

/** Registra as remadas de quem remou. Cada pessoa só mexe nos lados que lhe cabem. */
export function registrarRemadas(s: GameState, who: CharId, e: RemadasEntrada): boolean {
  const c = s.crossing
  const j = c?.janela
  if (!c || !j) return false
  if (descansa(s, who)) return false
  if (c.consertando === who) {
    if (j.terminou.includes(who)) return true
    if (typeof e.bomba === 'number' && Number.isFinite(e.bomba)) j.bomba = Math.max(j.bomba ?? 0, Math.max(0, Math.min(j.meta, Math.round(e.bomba))))
    if ((e.fim || (j.bomba ?? 0) >= j.meta) && !j.terminou.includes(who)) j.terminou.push(who)
    return true
  }
  if (descansa(s, who)) return false
  const lados = ladosDe(s, who)
  if (!lados.length) return false
  // depois de "Terminei" a contagem não muda mais
  if (j.terminou.includes(who)) return true
  for (const lado of lados) {
    const n = lado === 'esq' ? e.esq : e.dir
    const reg = lado === 'esq' ? e.regEsq : e.regDir
    if (typeof n === 'number' && Number.isFinite(n)) {
      const v = Math.max(0, Math.min(j.meta, Math.round(n)))
      if (lado === 'esq') j.esq = Math.max(j.esq, v)
      else j.dir = Math.max(j.dir, v)
    }
    if (typeof reg === 'number' && Number.isFinite(reg) && reg > 0) {
      if (lado === 'esq') j.regEsq = clamp01(reg)
      else j.regDir = clamp01(reg)
    }
  }
  const completos = lados.every((l) => (l === 'esq' ? j.esq : j.dir) >= j.meta)
  if ((e.fim || completos) && !j.terminou.includes(who)) j.terminou.push(who)
  return true
}

/** Sai do remo para consertar (ativo) ou volta ao remo. Só uma pessoa por vez. */
export function consertar(s: GameState, who: CharId, ativo: boolean): boolean {
  const c = s.crossing
  if (!c || s.mode !== 'grupo') return false
  const quem = pessoasDeRemoECasco(s)
  if (!quem.includes(who) || (ativo && descansa(s, who))) return false
  const outro = quem.find((x) => x !== who)
  // conserto de quem ficou sem condição não prende a dupla
  limparConserto(s)
  if (c.consertando && !quem.includes(c.consertando)) c.consertando = null
  if (c.consertando && s.crew[c.consertando].incapacitated) c.consertando = null
  if (ativo) {
    if (c.consertando && c.consertando !== who) return false
    if (c.consertando === who) return true
    c.consertando = who
    if (c.janela) c.janela.bomba = 0
    if (c.janela) c.janela.terminou = c.janela.terminou.filter((x) => x !== who && x !== outro)
    const leitores = [...quem, ...(s.captain ? [s.captain] : [])]
    addDiary(
      s,
      'remo',
      `${nameOf(who)} saiu do remo para consertar o casco.${outro ? ` ${nameOf(outro)} ficou com os dois remos.` : ' Sem outra pessoa no remo, o barco fica à deriva.'}`,
      undefined,
      undefined,
      { quem: who, leitores: [...new Set(leitores)] },
    )
    return true
  }
  if (c.consertando !== who) return false
  c.consertando = null
  if (c.janela) c.janela.bomba = 0
  if (c.janela) c.janela.terminou = c.janela.terminou.filter((x) => x !== who && x !== outro)
  const leitores = [...quem, ...(s.captain ? [s.captain] : [])]
  addDiary(s, 'remo', `${nameOf(who)} voltou ao remo.`, undefined, undefined, { quem: who, leitores: [...new Set(leitores)] })
  return true
}

/** Tipo do remo da direita (o da esquerda é a técnica). */
export function tipoDoRemo(c: CrossingState, lado: 'esq' | 'dir', tecnica: 'longa' | 'curta') {
  return lado === 'esq' ? tecnica : (c.remoDir ?? tecnica)
}

export interface Cadencia {
  /** multiplicador do avanço: regularidade (até +10%) menos perda pelo desvio */
  fator: number
  /** desvio em graus; negativo = esquerda */
  desvio: number
  /** quem assumiu os dois remos nesta hora, se alguém saiu para consertar */
  sozinho: CharId | null
  linhas: string[]
}

/** Lê a janela da hora e devolve o efeito na travessia. Sem janela, nada muda. */
export function lerCadencia(s: GameState, tecnica: 'longa' | 'curta'): Cadencia {
  const c = s.crossing
  const j = c?.janela
  if (!c || !j) return { fator: 1, desvio: 0, sozinho: null, linhas: [] }
  const quem = pessoasDeRemoECasco(s)
  const reparador = c.consertando && quem.includes(c.consertando) ? c.consertando : null
  const sozinho = reparador ? (quem.find((x) => x !== reparador) ?? null) : null
  // lado sem pessoa real: assume a meta inteira (a simulação rema certo)
  const real = (lado: 'esq' | 'dir') => {
    const dono = quem.find((id) => ladoDoPosto(s.crew[id].post) === lado)
    return !!dono && ehHumano(s, dono) && dono !== c.consertando && !descansa(s, dono)
  }
  const efetiva = (lado: 'esq' | 'dir') => {
    const n = lado === 'esq' ? j.esq : j.dir
    if (!real(lado) && !(sozinho && ehHumano(s, sozinho))) return j.meta
    // quem não tocou não vira desvio máximo: as remadas faltantes saem no ritmo mais lento (metade da meta)
    return Math.max(n, Math.ceil(j.meta / 2))
  }
  const esq = efetiva('esq')
  const dir = efetiva('dir')
  const tipoEsq = tipoDoRemo(c, 'esq', tecnica)
  const tipoDir = tipoDoRemo(c, 'dir', tecnica)
  let dif = (esq - dir) / j.meta
  // remos de tipos diferentes puxam para o lado do mais forte
  if (tipoEsq !== tipoDir) dif += tipoEsq === 'longa' ? 0.15 : -0.15
  const desvio = Math.round(dif * 30)
  const regs: number[] = []
  if (real('esq') && j.regEsq > 0) regs.push(j.regEsq)
  if (real('dir') && j.regDir > 0) regs.push(j.regDir)
  const bonus = regs.length ? (regs.reduce((a, b) => a + b, 0) / regs.length) * 0.1 : 0
  const perda = Math.min(0.2, Math.abs(dif) * 0.5)
  const linhas: string[] = []
  if (Math.abs(desvio) >= 3) {
    linhas.push(`Desvio de ${Math.abs(desvio)} graus para a ${desvio < 0 ? 'esquerda' : 'direita'}: os dois lados não remaram no mesmo passo.`)
  }
  return { fator: 1 + bonus - perda, desvio, sozinho, linhas }
}

/** Frases prontas da Navegação. O texto livre não existe. */
export interface FraseAviso {
  id: string
  texto: string
}

export function frasesDeAviso(s: GameState): FraseAviso[] {
  const c = s.crossing
  if (!c || !c.route) return []
  // lista fixa, igual em toda hora: a Navegação escolhe o que acredita saber, sem o jogo entregar o estado
  return [
    { id: 'fissura', texto: 'Tem uma fissura no casco.' },
    { id: 'agua', texto: 'A água no barco está alta.' },
    { id: 'contraria', texto: 'A correnteza vem contra.' },
    { id: 'favoravel', texto: 'A correnteza está a favor.' },
    { id: 'recifes', texto: 'Tem recifes pela frente.' },
    { id: 'desvio-esq', texto: 'O barco está desviando para a esquerda.' },
    { id: 'desvio-dir', texto: 'O barco está desviando para a direita.' },
    { id: 'calmo', texto: 'Mar calmo por enquanto.' },
  ]
}

export type DestinoAviso = 'todos' | 'capitao'

/** A Navegação pede aos remadores, sem registrar no diário (é conversa de bordo), mais força de um lado ou passo igual. */
export function guiar(s: GameState, who: CharId, lado: 'esq' | 'dir' | 'igual'): boolean {
  const c = s.crossing
  if (!c || s.crew[who].post !== 'navegacao' || !c.janela || descansa(s, who) || !['esq', 'dir', 'igual'].includes(lado)) return false
  c.guia = { lado, n: (c.guia?.n ?? 0) + 1 }
  return true
}

export function avisar(s: GameState, who: CharId, fraseId: string | null, para: DestinoAviso): boolean {
  if (s.crew[who].post !== 'navegacao' || !s.crossing || descansa(s, who) || (para !== 'todos' && para !== 'capitao')) return false
  const nome = nameOf(who)
  if (fraseId === null) {
    addDiary(s, 'aviso', `Navegação (${nome}) escolheu não avisar nesta hora.`, undefined, undefined, { quem: who, leitores: [who] })
    return true
  }
  const frase = frasesDeAviso(s).find((f) => f.id === fraseId)
  if (!frase) return false
  const leitores: CharId[] = para === 'todos' ? [...CHAR_ORDER] : [who, ...(s.captain ? [s.captain] : [])]
  addDiary(
    s,
    'aviso',
    `Navegação (${nome}) avisou ${para === 'todos' ? 'a todos' : 'o capitão'}: ${frase.texto}`,
    undefined,
    undefined,
    { quem: who, leitores: [...new Set(leitores)] },
  )
  return true
}

/** Solta o conserto de quem saiu da partida, deixou o casco ou o remo, ou ficou sem condição. */
export function limparConserto(s: GameState) {
  const c = s.crossing
  if (!c?.consertando) return
  const id = c.consertando
  const fora = !!s.humans?.length && !s.humans.includes(id)
  if (fora || s.crew[id].incapacitated || c.restId === id || !pessoasDeRemoECasco(s).includes(id)) {
    c.consertando = null
    if (c.janela) c.janela.bomba = 0
  }
}

/** Pedidos abertos que ninguém vai responder (Provisões saiu, é simulada ou sem condição) são resolvidos pelo barco. */
export function resolverPedidosSemGuarda(s: GameState) {
  const c = s.crossing
  if (!c?.pedidos?.length) return
  const guarda = functionHolder(s, 'provisoes')
  if (guarda && ehHumano(s, guarda.id) && !guarda.incapacitated) return
  for (const pedido of c.pedidos) {
    if (pedido.estado !== 'aberto') continue
    const kind = pedido.tipo === 'agua' ? 'water' : 'food'
    const precisa = kind === 'water' ? s.crew[pedido.de].hydration < 70 : s.crew[pedido.de].food < 70
    if (guarda && !c.segurar && precisa && darNoMar(s, guarda.id, pedido.de, kind)) pedido.estado = 'dado'
    else {
      pedido.estado = 'negado'
      addDiary(s, 'pedido', `Pedido de ${pedido.tipo === 'agua' ? 'água' : 'ração'} de ${nameOf(pedido.de)} não foi atendido.`, undefined, undefined, { quem: pedido.de, leitores: [pedido.de, ...(guarda ? [guarda.id] : [])] })
    }
  }
}

/** Pedido de água ou ração de quem está no mar. Vai para Provisões, não para o capitão. */
export function pedir(s: GameState, who: CharId, tipo: PedidoTipo): boolean {
  const c = s.crossing
  const guarda = functionHolder(s, 'provisoes')
  if (!c || s.mode !== 'grupo' || (tipo !== 'agua' && tipo !== 'racao')) return false
  if (s.crew[who].post === 'provisoes') return false
  if (s.crew[who].incapacitated && tipo === 'racao') return false
  const lista = (c.pedidos ??= [])
  // um pedido por pessoa e tipo em cada hora
  if (lista.some((p) => p.de === who && p.tipo === tipo && (p.estado === 'aberto' || p.hora === `h${c.hourIdx + 1}`))) return false
  const pedido: Pedido = { id: s.nextId++, de: who, tipo, hora: `h${c.hourIdx + 1}`, estado: 'aberto' }
  lista.push(pedido)
  const leitores = [who, ...(guarda ? [guarda.id] : [])]
  addDiary(s, 'pedido', `${nameOf(who)} pediu ${tipo === 'agua' ? 'água' : 'ração'} a Provisões.`, undefined, undefined, { quem: who, leitores })
  // Provisões simulada responde na hora, pelo estoque e pela ordem de segurar
  if (guarda && !ehHumano(s, guarda.id)) {
    const kind = tipo === 'agua' ? 'water' : 'food'
    const precisa = kind === 'water' ? s.crew[who].hydration < 70 : s.crew[who].food < 70
    if (!c.segurar && precisa && darNoMar(s, guarda.id, who, kind)) pedido.estado = 'dado'
    else {
      pedido.estado = 'negado'
      addDiary(s, 'pedido', `Provisões (${nameOf(guarda.id)}) não deu ${tipo === 'agua' ? 'água' : 'ração'} a ${nameOf(who)}.`, undefined, undefined, { quem: guarda.id, leitores: [guarda.id, who] })
    }
  }
  return true
}

/** Provisões responde a um pedido. Dar enquanto o capitão mandou segurar gera tensão. */
export function atender(s: GameState, guarda: CharId, pedidoId: number, dar: boolean): boolean {
  const c = s.crossing
  const p = c?.pedidos?.find((x) => x.id === pedidoId && x.estado === 'aberto')
  if (!c || !p || s.crew[guarda].post !== 'provisoes') return false
  if (!dar) {
    p.estado = 'negado'
    addDiary(s, 'pedido', `Provisões (${nameOf(guarda)}) negou ${p.tipo === 'agua' ? 'água' : 'ração'} a ${nameOf(p.de)}.`, undefined, undefined, {
      quem: guarda,
      leitores: [guarda, p.de],
    })
    return true
  }
  const ok = darNoMar(s, guarda, p.de, p.tipo === 'agua' ? 'water' : 'food')
  if (ok) p.estado = 'dado'
  return ok
}

/** Provisões dá direto a uma pessoa, vendo as barras. */
export function darNoMar(s: GameState, guarda: CharId, para: CharId, kind: 'water' | 'food'): boolean {
  const c = s.crossing
  if (!c || s.crew[guarda].post !== 'provisoes') return false
  if ((kind !== 'water' && kind !== 'food') || !s.crew[para]) return false
  if (s.supplies[kind] < 1) return false
  const alvo = s.crew[para]
  if (alvo.incapacitated && kind === 'food') return false
  s.supplies[kind] -= 1
  adjust(s, para, kind === 'water' ? { hydration: 20 } : { food: 20 })
  addDiary(
    s,
    'pedido',
    `Provisões (${nameOf(guarda)}) deu ${kind === 'water' ? 'uma porção de água' : 'uma ração'} a ${nameOf(para)}.`,
    undefined,
    undefined,
    { quem: guarda, leitores: [...new Set([guarda, para])] },
  )
  if (c.segurar) {
    addTension(s, 4)
    addDiary(s, 'evento', 'Há tensão no ar: o estoque foi aberto depois do pedido de segurar.', undefined, undefined, { quem: guarda })
  }
  return true
}

/** O capitão manda segurar o estoque nesta hora. É ordem: vale na hora, sem aceite. */
export function segurar(s: GameState, ativo: boolean): boolean {
  const c = s.crossing
  if (!c || s.mode !== 'grupo') return false
  if (!!c.segurar === ativo) return true
  c.segurar = ativo
  const guarda = functionHolder(s, 'provisoes')?.id ?? null
  if (ativo) recordOrder(s, guarda, 'Provisões segura o estoque nesta hora', 'segurar')
  return true
}

/** Nota (0 a 1) de uma rodada da tarefa da ilha, feita no celular da pessoa. */
export function registrarTarefa(s: GameState, who: CharId, nota: number): boolean {
  const c = s.crew[who]
  if (!c.task || s.phase !== 'island') return false
  const lista = (c.task.desempenho ??= [])
  const horasFeitas = c.task.total - c.task.remaining
  // uma nota por hora da tarefa; repetir a rodada da mesma hora vale a melhor
  const i = Math.min(horasFeitas, c.task.total - 1)
  lista[i] = Math.max(lista[i] ?? 0, clamp01(Number.isFinite(nota) ? nota : 0))
  c.task.terminou = true
  return true
}

/** Fator de rendimento da tarefa feita de fato: de 40% a 120%. Sem rodada, 40%. */
export function fatorDaTarefa(s: GameState, who: CharId): number {
  const c = s.crew[who]
  if (!c.task || !ehHumano(s, who) || s.mode !== 'grupo') return 1
  const d = c.task.desempenho ?? []
  const horas = Math.max(1, c.task.total)
  let soma = 0
  for (let i = 0; i < horas; i++) soma += d[i] ?? 0
  return 0.4 + 0.8 * (soma / horas)
}

/** Quem ainda tem tarefa nesta hora sem ter tocado "Terminei" (só pessoas reais). */
export function tarefasPendentes(s: GameState): CharId[] {
  if (s.mode !== 'grupo') return []
  return CHAR_ORDER.filter((id) => {
    const c = s.crew[id]
    return ehHumano(s, id) && c.task && !c.task.terminou && c.task.taskId !== 'rest' && c.task.taskId !== 'observe'
  })
}
