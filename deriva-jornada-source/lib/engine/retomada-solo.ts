import { stopOf } from './rules'
import type { DecisionRecord, GameState, StageId } from './types'

export interface MomentoSolo {
  parada: number
  etapa: StageId
  decisao: DecisionRecord
}

/** Um episódio de decisão por etapa. Usa o Diário para localizar a parada real,
 * inclusive quando o mesmo tipo de etapa se repete na rota. Não cria eventos. */
export function momentosDoSolo(s: GameState, apenasEtapa = false): MomentoSolo[] {
  if (s.mode === 'grupo' || (s.phase !== 'summary' && s.phase !== 'ending')) return []
  if (apenasEtapa && !s.summaryStage) return []
  const porId = new Map(s.decisions.map(d => [d.id, d]))
  const selecionados = new Map<string, MomentoSolo>()
  for (const e of s.diary) {
    if (!e.decisionId || (apenasEtapa && (e.stop !== stopOf(s) || e.stage !== s.summaryStage))) continue
    const d = porId.get(e.decisionId)
    if (!d || d.timedOut || !d.optionLabel.trim() || !d.effectText.trim()) continue
    const parada = e.stop ?? 0
    const k = parada + ':' + e.stage
    // Preserva uma perspectiva revelada; entre registros equivalentes, fica o mais recente.
    const existe = selecionados.get(k)
    if (existe?.decisao.consultText && !d.consultText) continue
    selecionados.set(k, { parada, etapa: e.stage, decisao: d })
  }
  return Array.from(selecionados.values())
}
