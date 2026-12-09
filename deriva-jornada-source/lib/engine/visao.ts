import type { CharId } from './types'

interface Visto {
  mode?: string
  captain?: CharId | null
  crew: Record<string, { post?: string | null }>
}

/**
 * Quem enxerga as barras de quem. No solo, tudo. Na tripulação cada jogador vê as próprias;
 * o capitão e quem cuida de Provisões e cuidado enxergam as de todo mundo.
 */
export function verBarras(state: Visto, id: CharId, meu?: CharId | null) {
  if (state.mode !== 'grupo') return true
  const quem = meu ?? state.captain
  if (!quem) return false
  if (id === quem) return true
  return quem === state.captain || state.crew[quem]?.post === 'provisoes'
}

/** Casco e água no barco: só o capitão e as duas pessoas de Remo e casco enxergam. */
export function verCasco(state: Visto, meu?: CharId | null) {
  if (state.mode !== 'grupo') return true
  const quem = meu ?? state.captain
  const post = quem ? state.crew[quem]?.post : null
  return !!quem && (quem === state.captain || post === 'casco' || post === 'remo')
}

/** Rumo e desvio do barco: só o capitão e a Navegação enxergam. Quem rema está de costas para o caminho. */
export function verRumo(state: Visto, meu?: CharId | null) {
  if (state.mode !== 'grupo') return true
  const quem = meu ?? state.captain
  return !!quem && (quem === state.captain || state.crew[quem]?.post === 'navegacao')
}

/** Avanço da hora: capitão, Remo e casco e Navegação. */
export function verAvanco(state: Visto, meu?: CharId | null) {
  if (state.mode !== 'grupo') return true
  const quem = meu ?? state.captain
  const p = quem ? state.crew[quem]?.post : undefined
  return !!quem && (quem === state.captain || p === 'remo' || p === 'casco' || p === 'navegacao')
}

/** Estoque de água, ração e madeira: só o capitão e quem cuida de Provisões e cuidado enxergam. */
export function verEstoque(state: Visto, meu?: CharId | null) {
  if (state.mode !== 'grupo') return true
  const quem = meu ?? state.captain
  return !!quem && (quem === state.captain || state.crew[quem]?.post === 'provisoes')
}

const AVANCO_NUM = /avanço de \d/i
const FISSURA_OCULTA = /fissura ainda não foi vista|a água não foi esgotada|abri(u|ram) uma infiltração|fissura|vedação|vedar|casco (veda|esgota|reforça)/i
const DESVIO_NUM = /^Desvio de \d+ graus/i
const CASCO_NUM = /(casco[^.\n]*\d|entraram[^.\n]*\d|entram\b[^.\n]*\d|retira até \d+ de água|esgot\w+ \d+ de água|\d[^.\n]*de água a bordo|água a bordo|água no barco)/i
const ESTOQUE_NUM = /((estoque|reserva|madeira|rações|ração|carga)[^.\n]*\d|madeira para|\d[^.\n]*(rações?|porções)[^.\n]*estoque|\d[\d.,]*\s+de\s+ração|há \d+ porções|restam \d+ porções|Água potável\s*:\s*\d|^\s*Água:\s*\d)/i
const DISTANCIA_NUM = /(distância restante|faltam cerca de [\d.,]+ unidades|\d[\d.,]*\s+(unidades?\s+)?de distância)/i
const BARRAS_NUM = /((energia|tensão|condição|confian\w*|hidrata\w*|aliment\w*)[^.\n]*\d|\d[\d.,]*\s+(de\s+)?(energia|hidrata\w*|aliment\w*))/i

/** Linha de lista (informações, relatório, diário) que mostra número de casco ou de estoque a quem não enxerga. */
export function linhaVisivel(linha: string, state: Visto, meu?: CharId | null) {
  const semRotulo = linha.replace(/\((Remo|Casco|Navegação|Provisões e cuidado)\)/g, '')
  if (CASCO_NUM.test(semRotulo) && !verCasco(state, meu)) return false
  if (ESTOQUE_NUM.test(linha.replace(/\d+\s*(horas?|minutos?)/gi, '')) && !verEstoque(state, meu)) return false
  if (DESVIO_NUM.test(linha) && !verRumo(state, meu)) return false
  if (BARRAS_NUM.test(linha) && state.mode === 'grupo') {
    const quem = meu ?? state.captain
    if (!quem || !(quem === state.captain || state.crew[quem]?.post === 'provisoes')) return false
  }
  if (AVANCO_NUM.test(linha) && !verAvanco(state, meu)) return false
  if (DISTANCIA_NUM.test(linha) && !verAvanco(state, meu)) return false
  if (FISSURA_OCULTA.test(linha) && !verCasco(state, meu)) return false
  return true
}

/**
 * Entrada do diário que a pessoa lê. Na tripulação cada um lê o seu e o que lhe cabe: o capitão lê o que decide,
 * ordena e o que chega até ele (não lê cadência, pedidos de Provisões nem conversas entre outros).
 */
export function entradaVisivel(
  e: { text: string; leitores?: CharId[]; quem?: CharId },
  state: Visto,
  meu?: CharId | null,
) {
  if (state.mode === 'grupo' && e.leitores) {
    const quem = meu ?? state.captain
    if (!quem || !(e.leitores.includes(quem) || e.quem === quem)) return false
    // autor e destinatários leem o que escreveram e receberam
    return true
  }
  return linhaVisivel(e.text, state, meu) || textoVisivel(e.text, state, meu).trim().length > 12
}

/** Texto corrido de cena: tira os números que a pessoa não enxerga, sem quebrar a frase. */
export function textoVisivel(texto: string, state: Visto, meu?: CharId | null) {
  let t = texto
  if (!verCasco(state, meu)) {
    t = t
      .replace(/O casco está em [\d.,]+, há [\d.,]+ de água a bordo e/g, 'Quem cuida do casco sabe como ele está, e')
      .replace(/O casco está em [\d.,]+\./g, 'Quem cuida do casco sabe como ele está.')
  }
  if (state.mode !== 'grupo') return t
  // cada frase passa pelo mesmo filtro das linhas de informação: sai a que mostra número que a função não vê
  t = t.replace(/\s*\([^)]*\d[^)]*\)/g, '').replace(/\s*\([+-]\d+ de (energia|hidratação)[^)]*\)/g, '')
  t = t.replace(/:\s*([.,;])/g, '$1').replace(/\s+([.,;])/g, '$1')
  const frases = t.split(/(?<=[.!?]["”]?)\s+/)
  const saida: string[] = []
  for (const f of frases) {
    if (/\b(recebem?|ganham?|perdem?|gastam?|recuperam?|diz|dizem)[.!?]$/.test(f)) continue
    if (linhaVisivel(f, state, meu)) {
      saida.push(f)
      continue
    }
    // lista de estoque ou fala citada que mostra número: descarta a frase inteira
    if (/·|\b(Água potável|Rações|Madeira)\s*:\s*\d|["”]/.test(f)) continue
    // tira só o que mostra número: fica a cláusula que ainda faz sentido
    const fim = /[.!?]$/.test(f) ? f.slice(-1) : '.'
    if (f.split(/\s+/).length <= 6) continue
    const clausulas = f.replace(/[.!?]$/, '').split(/[:;]\s*|,\s+/).filter((cl) => cl.trim() && !/^[\d.,%\s+\-−–]+$/.test(cl) && linhaVisivel(cl, state, meu))
    if (!clausulas.length) continue
    if (clausulas.join(' ').split(/\s+/).length < 6) continue
    clausulas[0] = clausulas[0].replace(/^(e|mas|ou|porém)\s+/i, '')
    const juntas = clausulas.reduce((a, c, i) => (i === 0 ? c : /^(e|ou|mas)\s/i.test(c) ? `${a} ${c}` : `${a}, ${c}`), '')
    saida.push(juntas.charAt(0).toUpperCase() + juntas.slice(1) + fim)
  }
  return saida.join(' ')
}
