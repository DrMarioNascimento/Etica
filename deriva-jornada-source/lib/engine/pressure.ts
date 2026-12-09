import type { GameState } from './types'
import { EXTRA_PRESSURE } from './opportunities-extra'

/**
 * Régua de pressão: uso interno do motor para calibrar o ritmo das partidas.
 * Não mede o jogador, não aparece na interface e não é salva.
 * As faixas (0 a 40) seguem a convenção do Limiar Ético e não têm valor clínico.
 */

export type PressureBand = 'leve' | 'moderada' | 'alta' | 'limite'

export type PressureTheme = 'imprevisto' | 'pouco-controle' | 'acumulo'

export const BAND_RANGE: Record<PressureBand, [number, number]> = {
  leve: [0, 13],
  moderada: [14, 26],
  alta: [27, 33],
  limite: [34, 40],
}

export interface PressureEvent {
  id: string
  label: string
  themes: PressureTheme[]
  base: number
  band: PressureBand
}

export const PRESSURE_EVENTS: PressureEvent[] = [
  { id: 'calmaria', label: 'Calmaria: o remo rende pouco', themes: ['pouco-controle'], base: 8, band: 'leve' },
  { id: 'ritmo-perdido', label: 'O remador perde o ritmo', themes: ['acumulo'], base: 18, band: 'moderada' },
  {
    id: 'mare-fechando',
    label: 'A maré vai fechar e a madeira não chegou',
    themes: ['pouco-controle', 'acumulo'],
    base: 22,
    band: 'moderada',
  },
  { id: 'fissura', label: 'Fissura junto à carga', themes: ['imprevisto', 'acumulo'], base: 28, band: 'alta' },
  {
    id: 'vela',
    label: 'Uma vela aparece e o grupo pode dividir a reserva',
    themes: ['imprevisto', 'pouco-controle'],
    base: 29,
    band: 'alta',
  },
  {
    id: 'poucas-porcoes',
    label: 'Poucas porções para cinco pessoas',
    themes: ['pouco-controle', 'acumulo'],
    base: 30,
    band: 'alta',
  },
  {
    id: 'tempestade',
    label: 'Tempestade com casco fraco',
    themes: ['imprevisto', 'pouco-controle', 'acumulo'],
    base: 35,
    band: 'limite',
  },
]

export interface OppPressure {
  band: PressureBand
}

export const OPP_PRESSURE: Record<string, OppPressure> = {
  'i1-combinado': { band: 'moderada' },
  'i2-pausa': { band: 'leve' },
  'i3-racoes': { band: 'moderada' },
  'i4-mare': { band: 'moderada' },
  't1-rota': { band: 'moderada' },
  't2-fissura': { band: 'alta' },
  't3-agua': { band: 'alta' },
  't4-vela': { band: 'alta' },
  'i5-noite': { band: 'moderada' },
  'm1-motim': { band: 'alta' },
  'c1-capitao': { band: 'moderada' },
  'c2-quem': { band: 'moderada' },
  'c3-segundo-turno': { band: 'moderada' },
  'f1-paiol': { band: 'alta' },
  'f2-subida': { band: 'moderada' },
  'i4b-mare': { band: 'alta' },
  'i5b-noite': { band: 'alta' },
  'i2b-pausa': { band: 'moderada' },
  'i3b-racoes': { band: 'alta' },
  't5-rota': { band: 'moderada' },
  't6-tempestade': { band: 'limite' },
  't2b-fissura': { band: 'alta' },
  't3b-agua': { band: 'alta' },
  't4b-vela': { band: 'alta' },
  'm1b-motim': { band: 'limite' },
  ...Object.fromEntries(Object.entries(EXTRA_PRESSURE).map(([k, band]) => [k, { band }])),
}

/** Quanto cada faixa de evento tensiona a tripulação ao aparecer. */
export const BAND_TENSION: Record<PressureBand, number> = { leve: 2, moderada: 5, alta: 10, limite: 15 }
/** Eventos adicionais entram na régua com a mesma faixa, mas somam menos tensão para não empilhar desgaste. */
export const EXTRA_BAND_TENSION: Record<PressureBand, number> = { leve: 0, moderada: 1, alta: 2, limite: 3 }

/** Cada repetição do mesmo evento sobe a carga em 2 pontos, no máximo 40. */
export function repeatedLoad(event: PressureEvent, occurrences: number) {
  return Math.min(40, event.base + Math.max(0, occurrences - 1) * 2)
}

/** Estado da tripulação soma até 6 pontos: energia baixa, casco fraco, estoque curto. */
export function stateLoad(s: GameState) {
  const crew = Object.values(s.crew).filter((c) => !c.incapacitated)
  const tired = crew.filter((c) => c.energy < 40).length
  const weakHull = s.hull < 50 ? 2 : 0
  const lowStock = s.supplies.water + s.supplies.food < 6 ? 2 : 0
  return Math.min(6, tired + weakHull + lowStock)
}

export function bandOf(load: number): PressureBand {
  if (load >= BAND_RANGE.limite[0]) return 'limite'
  if (load >= BAND_RANGE.alta[0]) return 'alta'
  if (load >= BAND_RANGE.moderada[0]) return 'moderada'
  return 'leve'
}

/** Curva de referência da campanha. Nunca mais de dois eventos "limite" seguidos. */
export const CAMPAIGN_CURVE: Record<string, PressureBand[]> = {
  ilha1: ['leve', 'moderada'],
  travessia1: ['moderada', 'alta'],
  ilha2: ['alta', 'alta'],
  travessia2: ['alta', 'limite'],
}

export function limitStreakOk(bands: PressureBand[]) {
  let streak = 0
  for (const b of bands) {
    streak = b === 'limite' ? streak + 1 : 0
    if (streak > 2) return false
  }
  return true
}
