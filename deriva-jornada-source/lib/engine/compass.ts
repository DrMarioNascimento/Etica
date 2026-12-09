import type { Axis, DecisionRecord, StageId } from './types'
import { LENSES, PRINCIPLES } from './data'

/**
 * Cobertura por lente: quantos episódios permitiam discutir a lente (observed) e em quantos há fato
 * registrado ligado a ela (withEvidence). Não é nota de valor moral nem medida de personalidade.
 */
export interface Reading {
  axis: Axis
  observed: number
  withEvidence: number
  /** Proporção de episódios com evidência, ou null quando há menos de 2 episódios. */
  value: number | null
}

export interface Episode {
  decision: DecisionRecord
  hasEvidence: boolean
  facts: string[]
}

export const LENS_IDS: Axis[] = LENSES.map((l) => l.id)
export const PRINCIPLE_IDS: Axis[] = PRINCIPLES.map((p) => p.id)

export function episodesFor(decisions: DecisionRecord[], stage: StageId, axis: Axis): Episode[] {
  return decisions
    .filter((d) => d.stage === stage && d.observes.includes(axis))
    .map((d) => {
      const marks = d.marks.filter((m) => m.axis === axis)
      return { decision: d, hasEvidence: marks.length > 0, facts: marks.map((m) => m.criterion) }
    })
}

export function readStages(decisions: DecisionRecord[], stages: StageId[], axes: Axis[] = LENS_IDS): Reading[] {
  return axes.map((axis) => {
    let observed = 0
    let withEvidence = 0
    for (const stage of stages) {
      const eps = episodesFor(decisions, stage, axis)
      observed += eps.length
      withEvidence += eps.filter((e) => e.hasEvidence).length
    }
    return { axis, observed, withEvidence, value: observed >= 2 ? withEvidence / observed : null }
  })
}
