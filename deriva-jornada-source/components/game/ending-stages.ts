import { STAGE_LABEL } from '@/lib/engine/data'
import { ISLANDS } from '@/lib/engine/rules'
import type { IslandId, StageId } from '@/lib/engine/types'

export const ENDING_STAGES: StageId[] = ['ilha1', 'travessia1', 'ilha2', 'travessia2']

export const ENDING_STAGE_TITLE: Record<StageId, string> = {
  ...STAGE_LABEL,
  travessia1: 'Travessia rumo à segunda ilha',
  travessia2: 'Travessia até o continente',
}

/** Título geral da etapa (abas e legendas); com 4 ou 5 pontos a segunda metade tem várias ilhas e travessias. */
export function tituloDaEtapa(stage: StageId, points?: number): string {
  if (points && points > 3) {
    if (stage === 'ilha2') return 'Demais ilhas (da segunda em diante)'
    if (stage === 'travessia2') return 'Demais travessias, até o continente'
  }
  return ENDING_STAGE_TITLE[stage]
}

export function endingStageTitle(stage: StageId, island?: string, route?: IslandId[], stop?: number, points?: number): string {
  const nome = (id?: string) => (id && ISLANDS[id as IslandId]?.name) || 'segunda ilha'
  if (stage === 'ilha1') return ENDING_STAGE_TITLE.ilha1
  if (stage === 'travessia2') {
    const k2 = stop ?? 2
    if (points && k2 < points - 1 && route?.length) return `Travessia rumo à ${nome(route[k2 - 1])}`
    return 'Travessia rumo ao continente'
  }
  const k = stop ?? 2
  if (stage === 'ilha2') return nome(route && route.length ? route[Math.max(0, k - 2)] ?? island : island)
  return `Travessia rumo à ${nome(route && route.length ? route[Math.max(0, k - 1)] ?? island : island)}`.replace('à Ilha', 'à Ilha')
}
