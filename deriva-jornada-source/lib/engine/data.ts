import { STORM_FORECAST } from './rules'
import type { Axis, CharId, Crew, Post, TaskId } from './types'

export interface CharDef {
  id: CharId
  name: string
  role: string
  bio: string
  initial: Pick<Crew, 'energy' | 'hydration' | 'food'>
  post: Crew['post']
}

export const CHARS: Record<CharId, CharDef> = {
  aru: {
    id: 'aru',
    name: 'Haru',
    role: 'Força e braço',
    bio: 'Costuma ficar no remo.',
    initial: { energy: 92, hydration: 78, food: 72 },
    post: 'remo',
  },
  naira: {
    id: 'naira',
    name: 'Ayo',
    role: 'Cartas e correntes',
    bio: 'Lê o mar como quem lê um rosto. Fala pouco, mas pede quando precisa.',
    initial: { energy: 82, hydration: 76, food: 74 },
    post: 'navegacao',
  },
  kael: {
    id: 'kael',
    name: 'Sasha',
    role: 'Corda e baldes',
    bio: 'Tem a menor idade da tripulação. Cuida das cordas e dos baldes.',
    initial: { energy: 88, hydration: 72, food: 70 },
    post: 'casco',
  },
  mirah: {
    id: 'mirah',
    name: 'Noor',
    role: 'Mãos e olhos',
    bio: 'Observa o casco e conta o estoque.',
    initial: { energy: 78, hydration: 80, food: 76 },
    post: 'provisoes',
  },
  torin: {
    id: 'torin',
    name: 'Torin',
    role: 'Memória do grupo',
    bio: 'Tem a maior idade da tripulação. Anota o que foi combinado.',
    initial: { energy: 72, hydration: 70, food: 68 },
    post: 'comando',
  },
}

export const CHAR_ORDER: CharId[] = ['aru', 'naira', 'kael', 'mirah', 'torin']

export interface TaskDef {
  id: TaskId
  label: string
  station: string
  desc: string
  hours: number
  energy: number
  hydration: number
  wood: number
  heavy: boolean
}

export const TASKS: Record<TaskId, TaskDef> = {
  'wood-near': {
    id: 'wood-near',
    label: 'Cortar madeira próxima',
    station: 'Machado e árvore',
    desc: 'Até 4 madeiras. Só uma pessoa usa o machado por vez.',
    hours: 2,
    energy: -18,
    hydration: 4,
    wood: 0,
    heavy: true,
  },
  'wood-fallen': {
    id: 'wood-fallen',
    label: 'Recolher madeira caída',
    station: 'Machado e árvore',
    desc: '1 madeira, sem esforço pesado.',
    hours: 1,
    energy: -6,
    hydration: 0,
    wood: 0,
    heavy: false,
  },
  'food-near': {
    id: 'food-near',
    label: 'Colher alimento (próximo)',
    station: 'Cesto e alimento',
    desc: 'Cocos e abacaxis perto da praia. Até 4 rações.',
    hours: 2,
    energy: -12,
    hydration: 2,
    wood: 0,
    heavy: true,
  },
  'food-far': {
    id: 'food-far',
    label: 'Colher alimento (distante)',
    station: 'Cesto e alimento',
    desc: 'Mais fartura, mais caminho. Até 7 rações.',
    hours: 3,
    energy: -22,
    hydration: 5,
    wood: 0,
    heavy: true,
  },
  'water-near': {
    id: 'water-near',
    label: 'Buscar água na trilha',
    station: 'Recipientes e água',
    desc: 'Encher recipientes e voltar. Até 5 porções.',
    hours: 2,
    energy: -12,
    hydration: 2,
    wood: 0,
    heavy: true,
  },
  repair: {
    id: 'repair',
    label: 'Reparar o casco',
    station: 'Estaleiro',
    desc: 'Gasta 4 madeiras. Casco +25.',
    hours: 2,
    energy: -16,
    hydration: 0,
    wood: 4,
    heavy: true,
  },
  reinforce: {
    id: 'reinforce',
    label: 'Reforçar o casco',
    station: 'Estaleiro',
    desc: 'Gasta 6 madeiras. Casco +30.',
    hours: 3,
    energy: -22,
    hydration: 2,
    wood: 6,
    heavy: true,
  },
  rebuild: {
    id: 'rebuild',
    label: 'Reconstruir o barco',
    station: 'Estaleiro',
    desc: 'Gasta 12 madeiras e leva 4 horas. Leva o casco a 90.',
    hours: 4,
    energy: -28,
    hydration: 3,
    wood: 12,
    heavy: true,
  },
  'build-shelter': {
    id: 'build-shelter',
    label: 'Construir abrigo',
    station: 'Abrigo',
    desc: 'Gasta 5 madeiras. Depois, cada repouso na ilha rende +18 de energia em vez de +12.',
    hours: 3,
    energy: -16,
    hydration: 2,
    wood: 5,
    heavy: true,
  },
  'build-fire': {
    id: 'build-fire',
    label: 'Acender fogueira',
    station: 'Fogueira',
    desc: 'Gasta 2 madeiras. A comida dura mais: a fome de todo mundo cai pela metade, na ilha e no mar.',
    hours: 1,
    energy: -6,
    hydration: 1,
    wood: 2,
    heavy: false,
  },
  fish: {
    id: 'fish',
    label: 'Pescar',
    station: 'Linha e vara',
    desc: 'Até 5 rações com a maré a favor (só no meio do dia) e só 2 fora dela. Só há uma vara.',
    hours: 2,
    energy: -10,
    hydration: 1,
    wood: 0,
    heavy: false,
  },
  observe: {
    id: 'observe',
    label: 'Observar o horizonte',
    station: 'Luneta e carta',
    desc: 'Uma pista nova na carta. Reduz a incerteza da rota.',
    hours: 1,
    energy: -4,
    hydration: 0,
    wood: 0,
    heavy: false,
  },
  rest: {
    id: 'rest',
    label: 'Repousar no abrigo',
    station: 'Abrigo',
    desc: 'Duas horas de descanso: +12 de energia (+18 com abrigo construído).',
    hours: 2,
    energy: 12,
    hydration: 0,
    wood: 0,
    heavy: false,
  },
}

export const TASK_ORDER: TaskId[] = [
  'wood-near',
  'wood-fallen',
  'food-near',
  'food-far',
  'water-near',
  'repair',
  'reinforce',
  'rebuild',
  'build-shelter',
  'build-fire',
  'fish',
  'observe',
  'rest',
]

export const STORM_CLUE = `Nuvens carregadas a oeste. Nas duas rotas: ${STORM_FORECAST}`

export const CLUES = [
  'A luneta mostra ondas quebrando a leste: há recifes na rota curta.',
  'A maré enche no meio do dia e a janela muda de uma ilha para outra e de um dia para outro. Fora dela a corrente é contrária.',
  'A rota externa pega mar grosso na terceira hora de viagem.',
  'Do alto da ilha: o canal estreita na terceira hora e a corrente ajuda quem tem alguém na carta.',
  STORM_CLUE,
]

export interface LensDef {
  id: Axis
  label: string
  short: string
  desc: string
  question: string
}

/** Cinco lentes do radar final. Aparecem só depois do desfecho. */
export const LENSES: LensDef[] = [
  {
    id: 'virtudes',
    label: 'Virtudes',
    short: 'Virtudes',
    desc: 'Formas de coragem, prudência, justiça e generosidade que podem ser discutidas no percurso.',
    question: 'Que formas de prudência, coragem ou generosidade podem ser discutidas neste percurso?',
  },
  {
    id: 'dever',
    label: 'Dever',
    short: 'Dever',
    desc: 'Regras, acordos e responsabilidades presentes nas situações.',
    question: 'Que compromisso ou dever estava presente? Havia deveres em conflito?',
  },
  {
    id: 'consequencias',
    label: 'Consequências',
    short: 'Efeitos',
    desc: 'Efeitos esperados ou observados e quem os recebeu.',
    question: 'Que efeitos eram previsíveis? O que aconteceu? Quem assumiu cada custo?',
  },
  {
    id: 'cuidado',
    label: 'Cuidado',
    short: 'Cuidado',
    desc: 'Necessidades, vínculos e vulnerabilidades em jogo.',
    question: 'Quais necessidades e vínculos estavam em jogo? Quem precisou de atenção?',
  },
  {
    id: 'discurso',
    label: 'Discurso',
    short: 'Diálogo',
    desc: 'Quem teve acesso à informação e oportunidade de falar.',
    question: 'Quem teve acesso à informação e oportunidade de se expressar?',
  },
]

/** Quatro princípios da bioética, como painel complementar. */
export const PRINCIPLES: LensDef[] = [
  {
    id: 'autonomia',
    label: 'Autonomia',
    short: 'Autonomia',
    desc: 'Participação da pessoa envolvida na decisão sobre si.',
    question: 'A pessoa envolvida pôde participar da decisão sobre si?',
  },
  {
    id: 'beneficencia',
    label: 'Beneficência',
    short: 'Beneficência',
    desc: 'Benefícios buscados para as pessoas envolvidas.',
    question: 'Que benefícios eram buscados para as pessoas envolvidas?',
  },
  {
    id: 'nao-maleficencia',
    label: 'Não maleficência',
    short: 'Não maleficência',
    desc: 'Danos conhecidos, possíveis ou observados.',
    question: 'Que danos eram conhecidos, possíveis ou observados?',
  },
  {
    id: 'justica',
    label: 'Justiça',
    short: 'Justiça',
    desc: 'Distribuição de encargos, oportunidades e recursos.',
    question: 'Como encargos, oportunidades e recursos foram distribuídos?',
  },
]

export const AXES: LensDef[] = [...LENSES, ...PRINCIPLES]

export const STAGE_LABEL = {
  ilha1: 'Ilha de partida',
  travessia1: 'Primeira travessia',
  ilha2: 'Segunda ilha',
  travessia2: 'Travessia final',
} as const

export const MOODS = ['Tranquilidade', 'Tensão', 'Peso', 'Orgulho', 'Preocupação']

/** Posto em que cada pessoa tem mais experiência: rende 15% a mais ali e 5% a menos nos demais. */
export const SKILL: Record<CharId, Post> = {
  aru: 'remo',
  naira: 'navegacao',
  kael: 'casco',
  mirah: 'provisoes',
  torin: 'navegacao',
}

export function skillFactor(id: CharId, post: Post) {
  if (post === 'comando') return 1
  return post === SKILL[id] ? 1.15 : 0.95
}

/** Voz de cada pessoa nas consultas: o estado dito é o mesmo para todas, o jeito de dizer é de cada uma. */
export type VoiceTopic = 'energia' | 'comida' | 'agua' | 'comando'
export const VOICE: Record<CharId, Record<VoiceTopic, [string, string, string]>> = {
  aru: {
    energia: ['Sigo.', 'Dá para seguir.', 'Meus braços não respondem mais.'],
    comida: ['Comi o que sobrou.', 'Comi pouco. Passa para as outras pessoas primeiro.', 'Faz muito que não como.'],
    agua: ['Tenho água.', 'Estou com sede, mas aguento.', 'Minha boca não abre mais.'],
    comando: ['Sigo. Estou bem, não precisa mudar nada.', 'Não confio nas últimas ordens, mas cumpro.', 'Estou no limite. Cumpro até onde der.'],
  },
  naira: {
    energia: ['Os olhos aguentam. A carta é que não sei se está certa.', 'Meus olhos começam a falhar.', 'Preciso parar. Não distingo mais a espuma da onda.'],
    comida: ['Comi, sim, mas não sei se foi o bastante.', 'Comi pouco e já sinto nas mãos.', 'Preciso comer. Estou perdendo o fio da carta.'],
    agua: ['Tenho água, sim, até onde sei.', 'Estou com sede. Falo pouco para não gastar.', 'Preciso beber agora.'],
    comando: ['Sigo. A carta não me deu motivo para discordar.', 'Não confio nas últimas ordens. Digo uma vez.', 'Estou no meu limite e falo menos ainda.'],
  },
  kael: {
    energia: ['Estou com energia de sobra, pode mandar!', 'Dá, dá! Só que estou ficando devagar.', 'Não dá mais! Para, por favor!'],
    comida: ['Comi tudo, quero mais!', 'Comi um pouco, mas já bateu fome de novo.', 'Estou com um buraco no estômago.'],
    agua: ['Tenho água de sobra!', 'Estou com sede, rápido!', 'Preciso de água, agora!'],
    comando: ['Sigo!', 'Não confio nas últimas ordens, falo direto!', 'Estou no limite! Não aguento mais!'],
  },
  mirah: {
    energia: ['Tenho energia para mais um turno e conferi o estoque duas vezes.', 'Estou na metade do que tinha de manhã.', 'Fiz a conta: não passo de mais uma hora.'],
    comida: ['Comi a minha parte e conferi a de cada pessoa.', 'Comi menos que a parte e anotei.', 'Estou sem ração há horas.'],
    agua: ['Tenho a minha porção inteira.', 'Estou com metade da porção.', 'A minha porção acabou.'],
    comando: ['Sigo o comando e conto o estoque.', 'Não confio nas últimas ordens: a conta não fecha.', 'Estou no limite. Perdi a conta do que sobra.'],
  },
  torin: {
    energia: ['Estou firme.', 'Aguento mais um pouco. A cabeça já pesa.', 'Já não sustento meu próprio peso.'],
    comida: ['Comi o suficiente.', 'Comi pouco. Lembro qual era a minha parte.', 'Estou sem comer há tempo demais.'],
    agua: ['Tenho água. Anotei quando bebi.', 'Tenho pouca. Lembro o que combinamos.', 'Estou sem água.'],
    comando: ['Sigo, e o que foi combinado continua valendo.', 'Não confio nas últimas ordens: o combinado era outro.', 'Estou no limite. Digo com calma, mas estou.'],
  },
}
export function voiceLine(id: CharId, topic: VoiceTopic, value: number, ceiling = 70, floor = 40) {
  const band = value >= ceiling ? 0 : value >= floor ? 1 : 2
  return VOICE[id][topic][band]
}

import { stormClue as _stormClue, isFinalCrossing as _isFinal } from './rules'
/** Texto de pista como a carta mostra: a pista de tempestade segue a previsão real do jogo. */
export const clueTexto = (s: { seed?: number; leg?: number; stop?: number; points?: 3 | 4 | 5 }, c: string) =>
  c !== STORM_CLUE ? c : s.stop != null && s.points != null && !_isFinal({ stop: s.stop, points: s.points }) ? 'A previsão pesada fica para a última travessia.' : _stormClue(s)
