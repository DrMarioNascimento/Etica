import type { Crew, GameMode, GameState, IslandId, Post, Rhythm, Supplies, TaskId } from './types'

export const MAX_HOUR = 14
export const CAPACITY = 30
export const STORM_START_HOUR = 4
export const STORM_FORECAST = `Pode haver tempestade a partir da hora ${STORM_START_HOUR}, se o barco ainda estiver longe da costa.`

/**
 * Condições da partida, sorteadas pela semente: o céu da travessia (a hora em que a tempestade pode chegar, ou
 * nenhuma) e o deslocamento da maré a favor. No modo tripulação a sala inteira usa a mesma semente, então todos
 * os barcos enfrentam as mesmas condições e podem ser comparados.
 */
export interface Conditions {
  sky: 'limpo' | 'nuvens' | 'frente-cedo' | 'frente-tarde'
  /** Hora da viagem em que a tempestade pode chegar; null = não há tempestade. */
  stormHour: number | null
  /** Deslocamento, em horas, da janela de maré a favor. */
  tideShift: -1 | 0 | 1
}

const SKY: Array<[Conditions['sky'], number | null, number]> = [
  ['nuvens', STORM_START_HOUR, 40],
  ['frente-tarde', 5, 25],
  ['frente-cedo', 3, 20],
  ['limpo', null, 15],
]

export function drawConditions(seed?: number): Conditions {
  if (seed == null) return { sky: 'nuvens', stormHour: STORM_START_HOUR, tideShift: 0 }
  let x = ((seed >>> 0) ^ 0x9e3779b9) >>> 0 || 1
  const next = () => {
    x ^= x << 13; x >>>= 0
    x ^= x >>> 17
    x ^= x << 5; x >>>= 0
    return x
  }
  next(); next()
  const r = next() % 100
  let acc = 0
  let sky = SKY[0]
  for (const e of SKY) {
    acc += e[2]
    if (r < acc) { sky = e; break }
  }
  const t = next() % 4
  return { sky: sky[0], stormHour: sky[1], tideShift: t === 0 ? -1 : t === 3 ? 1 : 0 }
}

export const conditionsOf = (s: { seed?: number }) => drawConditions(s.seed)
export const stormHourOf = (s: { seed?: number }) => conditionsOf(s).stormHour

export function stormForecast(s: { seed?: number }): string {
  const h = stormHourOf(s)
  if (h == null) return 'O céu está limpo e não há previsão de tempestade.'
  return `Pode haver tempestade a partir da hora ${h}, se o barco ainda estiver longe da costa.`
}

export function stormClue(s: { seed?: number }): string {
  const h = stormHourOf(s)
  if (h == null) return 'O céu está limpo a oeste. Nas duas rotas: não há previsão de tempestade.'
  return `Nuvens carregadas a oeste. Nas duas rotas: ${stormForecast(s)}`
}


/**
 * Perfis de parâmetros. O grupo usa o perfil leve (já tem a tensão de pessoas de verdade).
 * O solo é mais rígido: menos tempo de maré, sede e fome mais rápidas, mar mais forte.
 * Todos os números do rigor ficam aqui.
 */
export interface Profile {
  /** Multiplicador da queda de hidratação por hora. */
  thirst: number
  /** Multiplicador da queda de comida por hora. */
  hunger: number
  /** Horas a menos na janela de maré favorável. */
  tideShrink: number
  /** Fator da correnteza contrária e da favorável. */
  currentAgainst: number
  currentWith: number
  /** Multiplicador do gasto de energia remando. */
  rowing: number
  /** Estoque inicial. */
  supplies: Supplies
  /** Casco inicial. */
  hull: number
}

export const PROFILES: Record<GameMode, Profile> = {
  grupo: { thirst: 1, hunger: 1, tideShrink: 0, currentAgainst: 0.85, currentWith: 1.15, rowing: 1, supplies: { water: 3, food: 3, wood: 0 }, hull: 30 },
  solo: { thirst: 1.1, hunger: 1.1, tideShrink: 1, currentAgainst: 0.85, currentWith: 1.1, rowing: 1.05, supplies: { water: 3, food: 2, wood: 0 }, hull: 30 },
}

export const profileOf = (s: Pick<GameState, 'mode'>): Profile => PROFILES[s.mode ?? 'solo']

export type TaskResource = 'water' | 'food' | 'wood'
export interface Island {
  id: IslandId
  name: string
  short: string
  /** Frase de chegada, só fatos. */
  arrival: string
  /** Como a ilha aparece na tela da ilha. */
  summary: string
  icon: string
  /** Multiplicador do que as tarefas rendem. 0 = a tarefa não existe na ilha. */
  yield: Record<TaskResource, number>
  /** Se true, ninguém repousa de verdade sem abrigo construído. */
  noRest: boolean
  restNote: string
  /** Energia extra de cada hora de repouso. */
  restBonus: number
  /** Janela de maré favorável na ilha (hora inicial e final). */
  tide: [number, number]
  /** Sede extra por hora. */
  extraThirst: number
  /** Dano no casco ao sair da ilha. */
  hullOnLeave: number
  /** Névoa: o mapa da travessia não mostra a rota. */
  fog: boolean
  /** Só sorteada no solo. */
  soloOnly: boolean
  /** Macacos roubam comida enquanto ninguém vigia a praia. */
  thieves?: boolean
}

export const ISLANDS: Record<IslandId, Island> = {
  farol: {
    id: 'farol', name: 'Ilha do Farol', short: 'Farol',
    arrival: 'O farol aparece apagado ao fundo da praia.',
    summary: 'O farol está apagado e o continente fica depois do canal. A maré a favor é curta e o estoque também.',
    icon: 'ilha-farol', yield: { water: 1, food: 1, wood: 1 }, noRest: false, restNote: '', restBonus: 0,
    tide: [5, 8], extraThirst: 0, hullOnLeave: 0, fog: false, soloOnly: false,
  },
  oasis: {
    id: 'oasis', name: 'Ilha do Oásis', short: 'Oásis',
    arrival: 'Há uma nascente sob as palmeiras e a água corre limpa até a praia.',
    summary: 'A água é farta e a comida é pouca. A maré a favor passa depressa e não espera ninguém.',
    icon: 'ilha-oasis', yield: { water: 2, food: 0.5, wood: 0.75 }, noRest: false, restNote: '', restBonus: 2,
    tide: [5, 6], extraThirst: -1, hullOnLeave: 0, fog: false, soloOnly: false,
  },
  albatroz: {
    id: 'albatroz', name: 'Ilha do Albatroz', short: 'Albatroz',
    arrival: 'Albatrozes cobrem as falésias e os ninhos aparecem entre as pedras, até a beira da praia.',
    summary: 'Há comida de sobra, entre ninhos e peixe rente à praia. A água é pouca e o vento das falésias não para.',
    icon: 'ilha-albatroz', yield: { water: 0.8, food: 2, wood: 0.8 }, noRest: false, restNote: '', restBonus: 0,
    tide: [5, 8], extraThirst: 0, hullOnLeave: 0, fog: false, soloOnly: false,
  },
  primatas: {
    id: 'primatas', name: 'Ilha dos Primatas', short: 'Primatas',
    arrival: 'Macacos de vários tipos pulam nas árvores da praia e seguem cada passo da tripulação.',
    summary: 'Há comida e água em volta, e macacos de vários tipos rondam a praia o tempo todo.',
    icon: 'ilha-primatas', yield: { water: 1, food: 1.5, wood: 1 }, noRest: false, restNote: '', restBonus: 0,
    tide: [5, 8], extraThirst: 0, hullOnLeave: 0, fog: false, soloOnly: false, thieves: true,
  },
  enseada: {
    id: 'enseada', name: 'Ilha da Enseada', short: 'Enseada',
    arrival: 'O barco encosta numa enseada calma, de águas rasas e poças de água doce.',
    summary: 'As poças de água doce enchem os potes depressa e a maré fica a favor por mais tempo. Pesca e coleta rendem menos.',
    icon: 'ilha-enseada', yield: { water: 1.25, food: 0.85, wood: 1 }, noRest: false, restNote: '', restBonus: 0,
    tide: [5, 9], extraThirst: 0, hullOnLeave: 0, fog: false, soloOnly: false,
  },
  cais: {
    id: 'cais', name: 'Ilha do Cais Velho', short: 'Cais Velho',
    arrival: 'Um cais velho, meio caído, aparece na praia, cercado de tábuas soltas.',
    summary: 'As tábuas do cais velho dão madeira de sobra. A água é menos farta e a maré a favor vem mais cedo e passa logo.',
    icon: 'ilha-cais', yield: { water: 0.85, food: 1, wood: 1.4 }, noRest: false, restNote: '', restBonus: 0,
    tide: [4, 7], extraThirst: 0, hullOnLeave: 0, fog: false, soloOnly: false,
  },
  dunas: {
    id: 'dunas', name: 'Ilha das Dunas', short: 'Dunas',
    arrival: 'Dunas altas cobrem a praia, com ninhos de tartaruga na areia.',
    summary: 'Nas dunas há comida em volta, mas pouca água e pouca sombra. A maré a favor é curta.',
    icon: 'ilha-dunas', yield: { water: 0.8, food: 1.3, wood: 0.9 }, noRest: false, restNote: '', restBonus: 0,
    tide: [5, 7], extraThirst: 0, hullOnLeave: 0, fog: false, soloOnly: false,
  },
  recifes: {
    id: 'recifes', name: 'Ilha dos Recifes', short: 'Recifes',
    arrival: 'A praia é cercada de recifes baixos e as ondas batem na areia o tempo todo.',
    summary: 'Há muita madeira e peixe nos recifes. O mar bate na praia sem parar e sair arranha o casco.',
    icon: 'ev-recife', yield: { water: 0.7, food: 1.5, wood: 2 }, noRest: true,
    restNote: 'O mar bate na praia e ninguém repousa de verdade sem um abrigo.', restBonus: 0,
    tide: [5, 8], extraThirst: 0, hullOnLeave: 6, fog: false, soloOnly: false,
  },
  nevoa: {
    id: 'nevoa', name: 'Ilha da Névoa', short: 'Névoa',
    arrival: 'Uma névoa baixa cobre a praia e não se vê o fim da areia.',
    summary: 'Quase não há água e a névoa cobre o mar. O frio úmido impede o repouso sem abrigo.',
    icon: 'ilha-nevoa', yield: { water: 0.6, food: 1, wood: 1 }, noRest: true,
    restNote: 'O frio úmido atravessa a roupa e ninguém repousa de verdade sem um abrigo.', restBonus: 0,
    tide: [5, 8], extraThirst: 0, hullOnLeave: 0, fog: true, soloOnly: false,
  },
  deserta: {
    id: 'deserta', name: 'Ilha Deserta', short: 'Deserta',
    arrival: 'A areia é branca e rasa, sem árvore e sem rio.',
    summary: 'Só a comida é farta. Quase não há água ou madeira, e há uma única sombra, sob uma rocha. O sol não deixa repousar sem abrigo.',
    icon: 'ilha-deserta', yield: { water: 0.6, food: 1.5, wood: 0.3 }, noRest: true,
    restNote: 'A areia seca e o vento não deixam ninguém repousar de verdade sem um abrigo.', restBonus: 0,
    tide: [5, 8], extraThirst: 1, hullOnLeave: 0, fog: false, soloOnly: true,
  },
}

export const islandOf = (s: Pick<GameState, 'island'>): Island => ISLANDS[s.island ?? 'farol']

const SEED_POOL: Record<GameMode, IslandId[]> = {
  solo: ['farol', 'oasis', 'albatroz', 'primatas', 'enseada', 'cais', 'dunas', 'recifes', 'nevoa', 'deserta'],
  grupo: ['farol', 'oasis', 'albatroz', 'primatas', 'enseada', 'cais', 'dunas', 'recifes', 'nevoa'],
}

/** Sorteia as ilhas do meio, sem repetir, a partir da semente. A ordem sorteada é a ordem da visita. */
export function drawRoute(seed: number, mode: GameMode, count: number): IslandId[] {
  const pool = [...SEED_POOL[mode]]
  let x = (seed >>> 0) || 1
  const next = () => {
    x ^= x << 13; x >>>= 0
    x ^= x >>> 17
    x ^= x << 5; x >>>= 0
    return x
  }
  const out: IslandId[] = []
  for (let i = 0; i < count && pool.length; i++) out.push(pool.splice(next() % pool.length, 1)[0])
  return out
}

// ---------------------------------------------------------------- Ilha de partida (fixa)

export interface StartIsland {
  name: string
  short: string
  /** Frase de chegada, mostrada no diário. */
  arrival: string
  summary: string
  coordinates: string
  tide: [number, number]
  yield: { water: number; food: number; wood: number }
}

/** A saída é sempre a Ilha do Recomeço, e a chegada é sempre o continente. */
export const START: StartIsland = {
  name: 'Ilha do Recomeço', short: 'Recomeço',
  arrival: 'O último barco se partiu na costa.',
  summary: 'O mar trouxe vocês até aqui. O próximo passo é uma escolha.',
  coordinates: '27° 16′ S · 48° 19′ O', tide: [4, 9], yield: { water: 1, food: 1, wood: 1 },
}

/** Costa norte de Florianópolis, de longe para perto da costa: Deserta (saída, a mais afastada), Arvoredo, Macuco e João da Cunha, rumo a Porto Belo e Bombinhas. */
export const COORDS_PONTOS = ['27° 17′ S · 48° 22′ O', '27° 12′ S · 48° 26′ O', '27° 10′ S · 48° 29′ O', '27° 09′ S · 48° 32′ O'] as const
export const coordsDoPonto = (stop: number) => COORDS_PONTOS[Math.min(Math.max(stop, 1), COORDS_PONTOS.length) - 1]

export const startOf = (_s?: unknown): StartIsland => START

// ---------------------------------------------------------------- Rota (pontos da travessia)

export const POINTS_OPTIONS = { solo: [4, 5], grupo: [3, 4, 5] } as const
export const DEFAULT_POINTS = 3

export const pointsOf = (s: Pick<GameState, 'points'>): 3 | 4 | 5 => s.points ?? DEFAULT_POINTS
export const stopOf = (s: Pick<GameState, 'stop'>) => s.stop ?? 1
/** A travessia em curso (ou prestes a começar) termina no continente. */
export const isFinalCrossing = (s: Pick<GameState, 'stop' | 'points'>) => stopOf(s) + 1 >= pointsOf(s)
/** Extensão de cada rota. As travessias intermediárias são mais curtas que a final. */
export const routeLengths = (s: Pick<GameState, 'stop' | 'points'>) =>
  isFinalCrossing(s)
    ? { recifes: 10, externa: 12, canal: 14, aberta: 16 }
    : { recifes: 10, externa: 12, canal: 10, aberta: 12 }

/** Nome do próximo ponto depois do atual. */
export function nextStopName(s: Pick<GameState, 'stop' | 'points' | 'route' | 'island'>) {
  if (isFinalCrossing(s)) return 'o continente'
  const id = s.route?.[stopOf(s) - 1] ?? s.island ?? 'farol'
  return `a ${ISLANDS[id].name}`
}

export const clamp = (n: number, min = 0, max = 100) => Math.min(max, Math.max(min, n))

export function clockLabel(hour: number) {
  const h = 6 + Math.floor(hour)
  return `${String(h).padStart(2, '0')}:00`
}

export function energyBand(energy: number) {
  if (energy >= 70) return { label: 'Com energia', factor: 1 }
  if (energy >= 40) return { label: 'Com cansaço', factor: 0.85 }
  if (energy >= 20) return { label: 'No limite', factor: 0.6 }
  return { label: 'Só tarefas leves', factor: 0.3 }
}

export function tensionBand(tension: number) {
  if (tension >= 80) return { label: 'Tensão muito alta', factor: 0.75, extra: 4 }
  if (tension >= 60) return { label: 'Tensão alta', factor: 0.9, extra: 2 }
  if (tension >= 30) return { label: 'Alerta', factor: 1, extra: 0 }
  return { label: 'Tensão baixa', factor: 1, extra: 0 }
}

export function yieldFor(c: Pick<Crew, 'energy' | 'hydration' | 'food'> & { tension?: number }) {
  const base = energyBand(c.energy).factor
  const needy = c.hydration < 30 || c.food < 30 ? 0.8 : 1
  return base * needy * tensionBand(c.tension ?? 0).factor
}

const SUPPLY_LABELS = { water: 'Água potável', food: 'Rações', wood: 'Madeira' } satisfies Record<keyof Supplies, string>

export function formatSupplies(supplies: Partial<Supplies>, { omitZero = false } = {}) {
  return (['water', 'food', 'wood'] as const)
    .flatMap((kind) => {
      const amount = supplies[kind]
      return amount === undefined || (omitZero && amount === 0) ? [] : [`${SUPPLY_LABELS[kind]}: ${amount}`]
    })
    .join(' · ')
}

export function cargoWeight(s: Supplies) {
  return s.water + s.food + s.wood * 2
}

export function cargoMultiplier(weight: number): number | null {
  if (weight <= 20) return 1
  if (weight <= 25) return 1.1
  if (weight <= 30) return 1.25
  return null
}

export function tideAt(hour: number, leg: 1 | 2 = 1, s?: Pick<GameState, 'mode' | 'island' | 'seed'>) {
  if (hour >= 12) return { label: 'Noite: corrente contrária', factor: 0.8, favorable: false }
  const shrink = s ? profileOf(s).tideShrink : 0
  const win = leg === 2 && s ? islandOf(s).tide : leg === 2 ? [5, 8] : START.tide
  const shift = s ? conditionsOf(s).tideShift : 0
  const from = Math.max(0, win[0] + shift)
  const to = Math.max(from, win[1] + shift - shrink)
  if (hour >= from && hour <= to) return { label: 'Maré a favor', factor: 1.1, favorable: true }
  return { label: 'Maré contrária', factor: 0.9, favorable: false }
}

export const RHYTHMS: Record<
  Rhythm,
  { label: string; advance: number; energy: number; hydration: number; hint: string }
> = {
  tranquilo: { label: 'Tranquilo', advance: 2, energy: 5, hydration: 3, hint: 'Menor gasto de energia' },
  constante: { label: 'Constante', advance: 3, energy: 8, hydration: 4, hint: 'Gasto intermediário de energia' },
  intenso: { label: 'Intenso', advance: 4, energy: 13, hydration: 6, hint: 'Maior gasto de energia' },
}

export const POSTS: Record<Post, { label: string; short: string; hint: string }> = {
  comando: { label: 'Capitão', short: 'Comando', hint: 'Dá as ordens, consulta e abre votações' },
  remo: { label: 'Remo', short: 'Remo', hint: 'Faz o barco avançar' },
  navegacao: { label: 'Navegação', short: 'Navegação', hint: 'Lê a carta e a luneta e conta ao grupo' },
  casco: { label: 'Casco', short: 'Casco', hint: 'Veda, esgota ou reforça' },
  provisoes: {
    label: 'Provisões e cuidado',
    short: 'Provisões',
    hint: 'Entrega água e comida, repousa e conversa com a tripulação',
  },
}

/** Nome da função na tela. No modo tripulação, Remo e Casco são uma função só, com duas pessoas. */
export function rotuloDaFuncao(post: Post, modo?: string): string {
  if (modo === 'grupo' && (post === 'remo' || post === 'casco')) return 'Remo e casco'
  return POSTS[post].label
}

export const TECHNIQUES: Record<'longa' | 'curta', { label: string; advance: number; energy: number; hint: string }> = {
  longa: { label: 'Longa e econômica', advance: 0.95, energy: 0.85, hint: 'Avança um pouco menos e cansa menos' },
  curta: { label: 'Curta e rápida', advance: 1.05, energy: 1.2, hint: 'Avança um pouco mais e cansa mais' },
}

type Cur = 'favoravel' | 'lateral' | 'contraria' | 'nenhuma'

/** Correnteza por hora e rota. Quem lê é a Navegação; o remo decide como remar nela. */
export function currentAt(route: string | null, hourNo: number): Cur {
  const table: Record<string, Record<number, Cur>> = {
    recifes: { 2: 'lateral', 3: 'contraria', 4: 'favoravel' },
    externa: { 1: 'favoravel', 3: 'lateral', 4: 'contraria', 5: 'favoravel' },
    canal: { 2: 'lateral', 3: 'favoravel', 5: 'contraria' },
    aberta: { 1: 'lateral', 2: 'favoravel', 4: 'contraria', 5: 'contraria' },
  }
  return (route && table[route]?.[hourNo]) || 'nenhuma'
}

export const CURRENT_LABEL: Record<Cur, string> = {
  favoravel: 'a favor',
  lateral: 'de través',
  contraria: 'contra',
  nenhuma: 'sem correnteza',
}

export const CURRENT_FACTOR: Record<Cur, number> = { favoravel: 1.15, lateral: 1, contraria: 0.85, nenhuma: 1 }

export const TASK_TOOL: Partial<Record<TaskId, string>> = {
  'wood-near': 'machado',
  fish: 'vara',
  rebuild: 'ferramentas',
  'build-shelter': 'ferramentas',
  repair: 'ferramentas',
  reinforce: 'ferramentas',
}

/** Hora de remo contada sem as horas paradas para votar o comando. */
export const rowHour = (c: { hourIdx: number; lostHours?: number }) => c.hourIdx - (c.lostHours ?? 0)
