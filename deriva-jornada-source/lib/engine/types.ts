export type CharId = 'aru' | 'naira' | 'kael' | 'mirah' | 'torin'
export type Lens = 'virtudes' | 'dever' | 'consequencias' | 'cuidado' | 'discurso'
export type Principle = 'autonomia' | 'beneficencia' | 'nao-maleficencia' | 'justica'
export type Axis = Lens | Principle
export type StageId = 'ilha1' | 'travessia1' | 'ilha2' | 'travessia2'
export type Phase = 'intro' | 'captain' | 'island' | 'boarding' | 'summary' | 'crossing' | 'ending'

export type TaskId =
  | 'wood-near'
  | 'wood-fallen'
  | 'food-near'
  | 'food-far'
  | 'water-near'
  | 'repair'
  | 'reinforce'
  | 'observe'
  | 'fish'
  | 'rebuild'
  | 'build-shelter'
  | 'build-fire'
  | 'rest'

/** Cinco funções (GDD v3, seção 4). O capitão só comanda; as outras quatro pessoas ocupam uma função cada. */
export type Post = 'comando' | 'remo' | 'navegacao' | 'casco' | 'provisoes'
export type Technique = 'longa' | 'curta'
export type Stance = 'seguir' | 'contornar'
export type NavFocus = 'carta' | 'luneta'
export type CascoAction = 'esgotar' | 'vedar' | 'reforcar'
export type DeliveryTiming = 'antes' | 'durante' | 'depois'
export type Current = 'favoravel' | 'lateral' | 'contraria' | 'nenhuma'
export interface Quota {
  water: boolean
  food: boolean
}
export type Rhythm = 'tranquilo' | 'constante' | 'intenso'
export type RouteId = 'recifes' | 'externa' | 'canal' | 'aberta'

export interface ActiveTask {
  taskId: TaskId
  remaining: number
  total: number
  reservedWood: number
  /** Modo tripulação: nota (0 a 1) de cada hora da tarefa feita de fato pela pessoa. Hora sem rodada vale zero. */
  desempenho?: number[]
  /** A pessoa tocou "Terminei" na hora atual da tarefa. */
  terminou?: boolean
}

export interface Crew {
  id: CharId
  energy: number
  hydration: number
  food: number
  condition: number
  task: ActiveTask | null
  post: Post
  incapacitated: boolean
  heavyCount: number
  tension: number
  trust: number
  swapped: boolean
}

export interface Supplies {
  water: number
  food: number
  wood: number
}

export interface Mark {
  axis: Axis
  criterion: string
}

export interface VoteRecord {
  question: string
  rule: string
  ballots: { who: CharId; choice: string; reason: string }[]
  result: string
  captainBallot: string
  executed: string
}

export interface DecisionRecord {
  id: string
  opportunityId: string
  stage: StageId
  title: string
  when: string
  info: string[]
  consulted: boolean
  /** Conteúdo revelado nesta cena do Solo, sem recalcular no desfecho. */
  consultText?: string
  optionId: string
  optionLabel: string
  effectText: string
  marks: Mark[]
  observes: Axis[]
  timedOut?: boolean
  vote?: VoteRecord
}

export type DiaryKind = 'tarefa' | 'evento' | 'decisao' | 'voto' | 'sistema' | 'ordem' | 'aviso' | 'pedido' | 'remo'

/** Ordem do capitão. A objeção é só registro: não muda pontos, desgaste nem classificação. */
export interface OrderRecord {
  id: number
  stage: StageId
  when: string
  target: CharId | null
  text: string
  objection: { who: CharId; context: string } | null
  kind?: string
  diaryId?: number
}

export interface DiaryEntry {
  id: number
  when: string
  stage: StageId
  kind: DiaryKind
  text: string
  decisionId?: string
  /** Parada da rota em que a entrada foi escrita. */
  stop?: number
  /** Quem agiu (cor e ícone da função no bloco de notas do barco). */
  quem?: CharId
  /** Quem pode ler. Ausente = a história é de todos. O capitão só lê o que decide, ordena ou lhe chega. */
  leitores?: CharId[]
}

export interface VoteLine {
  who: CharId
  choice: string
  reason: string
}

export interface VoteState {
  question: string
  choices: { id: string; label: string }[]
  lines: VoteLine[]
  tally: Record<string, number>
  winner: string | null
  /** Modo tripulação: votos já dados por pessoas reais (quem ainda não votou não aparece). */
  ballots?: Record<string, string>
}

export interface ActiveOpportunity {
  id: string
  step: 'choose' | 'vote'
  consulted: boolean
  consultText?: string
  vote: VoteState | null
  votingOptionId: string | null
  /** Quem abriu a votação sobre o comando pelo celular (fora da chegada à ilha). */
  openedBy?: CharId
}

export interface HourReport {
  hour: number
  advance: number
  lines: string[]
}

/** Janela de remadas da hora (modo tripulação): medida em remadas, sem relógio. */
export interface Janela {
  meta: number
  esq: number
  dir: number
  /** Regularidade dos toques de cada remo, de 0 a 1. */
  regEsq: number
  regDir: number
  /** Golpes de esgotar de quem saiu para consertar (a água retirada segue os golpes). */
  bomba?: number
  terminou: CharId[]
}

export type PedidoTipo = 'agua' | 'racao'
export interface Pedido {
  id: number
  de: CharId
  tipo: PedidoTipo
  hora: string
  estado: 'aberto' | 'dado' | 'negado'
}

export interface CrossingState {
  route: RouteId | null
  routeLength: number
  distance: number
  hourIdx: number
  /** Horas paradas para votar o comando: não contam para os perigos da rota. */
  lostHours?: number
  rhythm: Rhythm
  water: number
  fissure: boolean
  fissureSeen: boolean
  fissureOpenedAt: number | null
  tideFactor: number
  report: HourReport | null
  reefHit: boolean
  /** Escolhas de cada função. Se ninguém muda, a hora seguinte repete a anterior. */
  /** Vazio (null ou ausente) = a pessoa da função decide pela condição do momento. */
  rhythmOrdered?: boolean
  technique?: Technique | null
  stance?: Stance | null
  navFocus?: NavFocus | null
  cascoAction?: CascoAction | null
  timing?: DeliveryTiming | null
  quota?: Record<CharId, Quota> | null
  restId?: CharId | null
  talkId?: CharId | null
  /** Modo tripulação: janela de remadas aberta (ou null/ausente). */
  janela?: Janela | null
  /** Modo tripulação: qual das duas pessoas de Remo e casco saiu do remo para consertar. */
  consertando?: CharId | null
  /** Tipo do remo da direita (o da esquerda é a técnica). Remos diferentes geram desvio. */
  remoDir?: Technique | null
  pedidos?: Pedido[]
  /** Ordem do capitão: Provisões segura o estoque nesta hora. */
  segurar?: boolean
  /** Desvio da última hora, em graus (negativo = esquerda). Só Navegação e capitão leem. */
  desvio?: number
  /** Último pedido de guia da Navegação aos remadores nesta hora. */
  guia?: { lado: 'esq' | 'dir' | 'igual'; n: number } | null
}

export type OutcomeKind = 'chegada' | 'perdas' | 'interrompida'

export interface Outcome {
  kind: OutcomeKind
  title: string
  text: string
}

export type GameMode = 'solo' | 'grupo'
export type IslandId = 'farol' | 'oasis' | 'albatroz' | 'primatas' | 'enseada' | 'cais' | 'dunas' | 'recifes' | 'nevoa' | 'deserta'

export interface GameState {
  /** Leituras de função no modo Tripulação; ausente no Solo. */
  registrosComando?: import("../sala/rodada").RegistroComando[]
  notasRodada?: Partial<Record<CharId, import("../sala/rodada").NotaTurno>>
  /** Perfil de parâmetros: o solo é mais rígido; o grupo usa o perfil leve. */
  mode?: GameMode
  /** Semente do sorteio da ilha da segunda etapa. */
  seed?: number
  /** Ilha do meio de referência: a atual, ou o destino enquanto a travessia está em curso. Ausente = Farol. */
  island?: IslandId
  /** Quantos pontos tem a rota, contando a saída e a chegada: 3, 4 ou 5. Ausente = 3. */
  points?: 3 | 4 | 5
  /** Ilhas do meio, em ordem de visita (pontos − 2 ilhas, sem repetir). */
  route?: IslandId[]
  /** Ponto em que a tripulação está (ou de onde parte): 1 é a Ilha do Recomeço. Ausente = 1. */
  stop?: number
  /** Modo tripulação: personagens conduzidos por pessoas reais. Ausente no solo. As outras reagem pela simulação. */
  humans?: CharId[]
  /** Modo tripulação: pedido de carga que cada função fez no embarque (quando ausente, vale o pedido padrão). */
  requestsSet?: Partial<Record<'remo' | 'navegacao' | 'casco' | 'provisoes', Supplies>>
  phase: Phase
  captain: CharId | null
  leg: 1 | 2
  captainVotePending: boolean
  /** Ordens do capitão e objeções registradas. Material de discussão; nunca entra em pontuação. */
  orders?: OrderRecord[]
  /** Quem já abriu votação sobre o comando em cada trecho ("etapa:pessoa"). */
  mutinyOpened?: string[]
  /** Finalistas do segundo turno da escolha de capitão. */
  runoff?: CharId[] | null
  /** Apuração da última votação, lida pelo efeito da opção vencedora. */
  lastTally?: Record<string, number>
  crew: Record<CharId, Crew>
  supplies: Supplies
  load: Supplies
  hull: number
  structures: { shelter: boolean; fire: boolean }
  hour: number
  departureHour: number | null
  clues: string[]
  crossing: CrossingState | null
  opportunity: ActiveOpportunity | null
  seenOpportunities: string[]
  decisions: DecisionRecord[]
  diary: DiaryEntry[]
  mood: Partial<Record<StageId, string>>
  /** Parada em que cada relato foi dado (4 e 5 pontos repetem a etapa). */
  moodStop?: Partial<Record<StageId, number>>
  /** Legado das partidas salvas. Anotações novas existem só na tela de cada participante. */
  reflections: Record<string, string>
  boatSummary?: { version: number; text: string }
  summaryStage: StageId | null
  outcome: Outcome | null
  nextId: number
}
