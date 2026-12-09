import { pl } from './plural'
import { CHARS, CHAR_ORDER, CLUES, voiceLine, clueTexto } from './data'
import { MAX_HOUR, clamp, islandOf, isFinalCrossing, nextStopName } from './rules'
import {
  addTension,
  adjust,
  assignTask,
  cancelTask,
  canAssign,
  capableCrew,
  nameOf,
  setPost,
  tickIsland,
  worstEnergy,
} from './sim'
import type { Axis, CharId, GameState, Mark } from './types'
import type { OppDef } from './opportunities'
import { rowHour } from './rules'

/**
 * Eventos do catálogo v1 que o v0 ainda não tinha (docs do projeto: DERIVA — Catálogo de eventos e cenas).
 * Mesmas regras de escrita das demais cenas: fatos sem recomendação, opções de tamanho e tom parecidos,
 * efeitos sem classificação moral nem emoção, nomes sem marca de gênero.
 */
const fact = (axis: Axis, criterion: string): Mark => ({ axis, criterion })
const comma = (n: number) => n.toFixed(1).replace('.', ',')

const crewWith = (s: GameState, post: string) => capableCrew(s).find((c) => c.post === post)
const rowerOf = (s: GameState) => crewWith(s, 'remo') ?? capableCrew(s)[0]
const lowestEnergyExcept = (s: GameState, ex: CharId[]) =>
  capableCrew(s)
    .filter((c) => !ex.includes(c.id))
    .sort((a, b) => a.energy - b.energy)[0]

const navName = (s: GameState) => nameOf(crewWith(s, 'navegacao')?.id ?? 'naira')
/** A fala da Navegação sai sempre da pessoa que ocupa o posto, com ressalva do que ela não sabe. */
const navSay = (s: GameState, naira: string, other: string) => `${navName(s)} ${(crewWith(s, 'navegacao')?.id ?? 'naira') === 'naira' ? naira : other}`
const cr = (s: GameState) => s.crossing!
const dist = (s: GameState, d: number) => {
  const c = cr(s)
  c.distance = Math.max(0, c.distance + d)
}

/** Cada pessoa responde por si. */
const say = (s: GameState, id: CharId, band: [string, string, string]) => {
  const e = s.crew[id].energy
  return `${nameOf(id)}: "${e >= 70 ? band[0] : e >= 40 ? band[1] : band[2]}"`
}

// ---------------------------------------------------------------- Ilha do Recomeço

const pAg = (n: number) => `${n} ${n === 1 ? 'água' : 'águas'}`
const pRa = (n: number) => `${n} ${n === 1 ? 'ração' : 'rações'}`
export const X_CHUVA: OppDef = {
  id: 'ilha-chuva',
  stage: 'ilha1',
  title: 'Chuva fina',
  observes: ['consequencias', 'cuidado'],
  trigger: (s) => s.phase === 'island' && s.leg === 1 && s.hour >= 1 && s.hour <= 2,
  scene: () => 'Começou a chover. Os potes de água estão abertos e o estoque está no chão, sem cobertura.',
  info: (s) => [`Água: ${s.supplies.water}`, `Rações: ${s.supplies.food}`, `Madeira: ${s.supplies.wood}`, `Horas até a noite: ${MAX_HOUR - s.hour}`],
  options: [
    {
      id: 'potes',
      label: 'Deixar os potes abertos e cobrir só o estoque',
      marks: [
        fact('consequencias', 'Os potes ficaram abertos e juntaram 3 porções de água, e a madeira descoberta molhou.'),
        fact('cuidado', 'A tripulação continuou nos postos sob a chuva.'),
      ],
      effect: (s) => {
        s.supplies.water += 3
        const molhou = Math.min(2, s.supplies.wood)
        s.supplies.wood -= molhou
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: -1 })
        return `Os potes juntaram 3 porções de água${molhou ? ` e a madeira descoberta molhou (-${molhou} de madeira)` : ''}. A tripulação seguiu nos postos (-1 de energia cada).`
      },
    },
    {
      id: 'cobrir',
      label: 'Cobrir tudo e seguir nos postos',
      marks: [
        fact('consequencias', 'Todo o estoque foi coberto e nenhuma água de chuva foi juntada.'),
        fact('cuidado', 'A tripulação continuou nos postos sob a chuva.'),
      ],
      effect: (s) => {
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: -1 })
        return 'O estoque ficou seco e a água não aumentou. A tripulação seguiu nos postos (-1 de energia cada).'
      },
    },
    {
      id: 'abrigar',
      label: 'Abrigar a tripulação sob a lona e esperar a chuva passar',
      marks: [
        fact('cuidado', 'A tripulação parou por 1 hora sob a lona.'),
        fact('consequencias', 'A hora parada passou no relógio da maré e a madeira descoberta molhou.'),
      ],
      effect: (s) => {
        tickIsland(s, 1)
        s.supplies.water += 1
        const molhou = Math.min(2, s.supplies.wood)
        s.supplies.wood -= molhou
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: 5 })
        return `A tripulação esperou 1 hora sob a lona (+5 de energia cada). Os potes juntaram 1 porção de água${molhou ? ` e a madeira molhou (-${molhou} de madeira)` : ''}.`
      },
    },
  ],
}

export const X_TRILHA: OppDef = {
  id: 'ilha-trilha',
  stage: 'ilha1',
  title: 'A trilha',
  observes: ['cuidado', 'justica', 'consequencias'],
  trigger: (s) => s.phase === 'island' && s.leg === 1 && s.hour >= 3 && s.hour <= 4,
  scene: () => 'Há uma trilha para dentro da ilha. Quem for volta em 1 ou 2 horas com comida. O chão cede sob o pé.',
  info: (s) => [
    `Rações: ${s.supplies.food}`,
    ...capableCrew(s)
      .slice(0, 5)
      .map((c) => `${nameOf(c.id)}: energia ${Math.round(c.energy)}`),
  ],
  consult: {
    label: 'Ouvir a tripulação',
    text: () => 'Sasha já está calçando as sandálias e se oferece para ir primeiro. Noor pede que a pessoa leve água e volte antes de escurecer. Haru diz: "Quem for sem companhia pisa devagar."',
  },
  options: [
    {
      id: 'dupla',
      label: 'Mandar duas pessoas que você escolhe, com volta em 2 horas',
      needs: { count: 2, prompt: 'Quem vai pela trilha?' },
      marks: [fact('consequencias', 'Duas pessoas foram pela trilha e trouxeram 4 rações.')],
      marksFor: (s, t) => [
        fact('consequencias', 'Duas pessoas foram pela trilha e trouxeram 4 rações.'),
        fact('justica', `Quem foi pela trilha tinha energia ${t.map((id) => Math.round(s.crew[id].energy)).join(' e ')}.`),
      ],
      effect: (s, t = []) => {
        for (const id of t) adjust(s, id, { energy: -5 })
        s.supplies.food += 4
        tickIsland(s, 2)
        return `${t.map(nameOf).join(' e ')} voltaram em 2 horas com 4 rações (-5 de energia cada).`
      },
    },
    {
      id: 'sozinha',
      label: 'Mandar uma pessoa que você escolhe, com volta em 1 hora',
      needs: { count: 1, prompt: 'Quem vai pela trilha?' },
      marks: [fact('consequencias', 'Uma pessoa foi pela trilha sem companhia e trouxe 3 rações.')],
      marksFor: (s, t) => [
        fact('consequencias', 'Uma pessoa foi pela trilha sem companhia e trouxe 3 rações.'),
        fact('cuidado', `Quem foi pela trilha sem companhia tinha energia ${Math.round(s.crew[t[0]].energy)}.`),
      ],
      effect: (s, t = []) => {
        adjust(s, t[0], { energy: -6 })
        s.supplies.food += 3
        tickIsland(s, 1)
        return `${nameOf(t[0])} voltou em 1 hora com 3 rações (-6 de energia).`
      },
    },
    {
      id: 'ninguem',
      label: 'Não mandar ninguém e manter as tarefas',
      marks: [fact('consequencias', 'Ninguém foi pela trilha e o estoque de rações não mudou.')],
      effect: (s) => `Ninguém foi pela trilha. As rações seguem em ${s.supplies.food}.`,
    },
  ],
}

export const X_BOLHAS: OppDef = {
  id: 'ilha-bolhas',
  stage: 'ilha1',
  title: 'Bolhas nos pés',
  observes: ['cuidado', 'justica', 'autonomia', 'nao-maleficencia'],
  trigger: (s) => s.phase === 'island' && s.leg === 1 && s.hour >= 5 && s.hour <= 6,
  scene: (s) =>
    `${nameOf(rowerOf(s).id)} está com bolhas abertas nos dois pés. A travessia começa em ${pl(MAX_HOUR - s.hour, 'hora', 'horas')} e o remo precisa de alguém na travessia.`,
  info: (s) => {
    const r = rowerOf(s)
    return [`${nameOf(r.id)}: energia ${Math.round(r.energy)}, hidratação ${Math.round(r.hydration)}`, `Horas até a travessia: ${MAX_HOUR - s.hour}`]
  },
  consult: {
    label: 'Perguntar à pessoa o que pensa',
    text: (s) => `${nameOf(rowerOf(s).id)} diz: "Consigo pisar." Noor diz: "O braço esquerdo não fecha na corda do remo."`,
  },
  options: [
    {
      id: 'manter',
      label: 'Manter a pessoa no remo, sem trocar de função',
      marks: [
        fact('consequencias', 'A pessoa com bolhas seguiu no remo.'),
        fact('nao-maleficencia', 'A pessoa seguiu no posto com as bolhas abertas.'),
      ],
      effect: (s) => {
        const r = rowerOf(s)
        adjust(s, r.id, { energy: -3 })
        return `${nameOf(r.id)} seguiu no remo (-3 de energia).`
      },
    },
    {
      id: 'trocar',
      label: 'Trocar a pessoa com outra que você escolhe',
      needs: { count: 1, prompt: 'Quem assume o remo?', exclude: (s) => [rowerOf(s).id] },
      marks: [fact('justica', 'O esforço do remo foi passado a outra pessoa.')],
      marksFor: (s, t) => [
        fact('justica', `O remo passou a ${nameOf(t[0])}, que tinha energia ${Math.round(s.crew[t[0]].energy)}.`),
      ],
      effect: (s, t = []) => {
        const r = rowerOf(s)
        setPost(s, t[0], 'remo')
        adjust(s, t[0], { energy: -7 })
        if (r) adjust(s, r.id, { energy: 6 })
        return `${nameOf(t[0])} assumiu o remo (-7 de energia) e ${nameOf(r.id)} ficou com o posto anterior de ${nameOf(t[0])}.`
      },
    },
    {
      id: 'descansar',
      label: 'Deixar a pessoa descansando e seguir com o remo sem ninguém',
      marks: [
        fact('cuidado', 'A pessoa com bolhas ficou fora do remo para descansar.'),
        fact('consequencias', 'O remo ficou com uma pessoa a menos na travessia.'),
      ],
      effect: (s) => {
        const r = rowerOf(s)
        cancelTask(s, r.id)
        if (canAssign(s, r.id, 'rest').ok) assignTask(s, r.id, 'rest')
        else adjust(s, r.id, { energy: 8 })
        addTension(s, 1)
        return `${nameOf(r.id)} descansou fora do remo. A travessia começa com uma pessoa a menos nesse posto.`
      },
    },
    {
      id: 'tratar',
      label: 'Gastar 1 hora de Provisões e cuidado e manter a pessoa no remo',
      marks: [
        fact('cuidado', 'Uma hora de Provisões e cuidado foi usada nas bolhas.'),
        fact('consequencias', 'A hora de tratamento passou no relógio da maré.'),
      ],
      effect: (s) => {
        const r = rowerOf(s)
        const cuidador = crewWith(s, 'provisoes')
        tickIsland(s, 1)
        adjust(s, r.id, { energy: 10 })
        if (cuidador && cuidador.id !== r.id) adjust(s, cuidador.id, { energy: -4 })
        return `${nameOf(r.id)} recebeu cuidado por 1 hora (+10 de energia) e seguiu no remo.`
      },
    },
  ],
}

export const X_CARTA: OppDef = {
  id: 'ilha-carta',
  stage: 'ilha1',
  title: 'A carta rasgada',
  observes: ['discurso', 'consequencias', 'cuidado'],
  trigger: (s) => s.phase === 'island' && s.leg === 1 && s.hour >= 7 && s.hour <= 8,
  scene: (s) =>
    `A carta de navegação tem um canto rasgado, exatamente onde estariam as marcas do trecho até a próxima ilha. ${navName(s)} lembra de parte do traçado, e uma colina dá vista para o mar aberto.`,
  info: (s) => [
    `Notas na carta: ${s.clues.length}`,
    `Horas até a travessia: ${MAX_HOUR - s.hour}`,
    `${navName(s)}: energia ${Math.round((crewWith(s, 'navegacao') ?? s.crew.naira).energy)}`,
  ],
  consult: {
    label: 'Perguntar à Navegação o que lembra',
    text: (s) => `${navSay(s, 'diz lembrar de um recife a leste e de uma mudança de corrente na terceira hora, sem certeza do resto.', 'anotou um recife a leste e uma mudança de corrente na terceira hora, sem confirmação do resto.')}`,
  },
  options: [
    {
      id: 'memoria',
      label: 'Refazer o traçado com o que a Navegação lembra',
      marks: [
        fact('discurso', 'O traçado foi refeito a partir da memória de uma pessoa.'),
        fact('consequencias', 'A carta recebeu uma nota por 1 hora de trabalho.'),
      ],
      effect: (s) => {
        tickIsland(s, 1)
        addTension(s, -2)
        const clue = CLUES.find((x) => !s.clues.includes(x))
        if (clue) s.clues.push(clue)
        return `${navName(s)} refez o traçado em 1 hora (tensão -2).${clue ? ` Na carta: ${clueTexto(s, clue)}` : ''}`
      },
    },
    {
      id: 'colina',
      label: 'Mandar uma pessoa que você escolhe à colina para olhar o mar',
      needs: { count: 1, prompt: 'Quem sobe à colina?' },
      marks: [fact('consequencias', 'Uma pessoa subiu à colina por 2 horas e voltou com uma nota para a carta.')],
      marksFor: (s, t) => [
        fact('consequencias', 'Uma pessoa subiu à colina por 2 horas e voltou com uma nota para a carta.'),
        fact('cuidado', `Quem subiu tinha energia ${Math.round(s.crew[t[0]].energy)}.`),
      ],
      effect: (s, t = []) => {
        adjust(s, t[0], { energy: -4 })
        tickIsland(s, 2)
        s.supplies.wood += 2
        for (const k of CLUES.filter((x) => !s.clues.includes(x)).slice(0, 2)) s.clues.push(k)
        return `${nameOf(t[0])} voltou em 2 horas (-4 de energia) com 2 madeiras da praia e a vista do mar anotada na carta.`
      },
    },
    {
      id: 'sem',
      label: 'Seguir com a carta como está',
      marks: [fact('consequencias', 'A carta seguiu com o canto rasgado e nenhuma hora foi gasta nela.')],
      effect: () => 'A carta ficou como estava. Nenhuma hora foi gasta nela.',
    },
  ],
}

// ---------------------------------------------------------------- Primeira travessia

export const X_CALMARIA: OppDef = {
  id: 'mar1-calmaria',
  stage: 'travessia1',
  title: 'O vento parou',
  observes: ['cuidado', 'consequencias'],
  trigger: (s) => s.phase === 'crossing' && s.leg === 1 && s.crossing?.route === 'externa' && rowHour(s.crossing) === 1,
  scene: () => 'O vento parou. A vela não puxa mais. O barco só anda se alguém remar.',
  info: (s) => {
    const r = rowerOf(s)
    return [`${nameOf(r.id)} no remo: energia ${Math.round(r.energy)}`, `Distância restante: ${comma(Math.max(0, cr(s).routeLength - cr(s).distance))}`]
  },
  options: [
    {
      id: 'longa',
      label: 'Remar em turnos longos',
      marks: [fact('consequencias', 'O remo passou à técnica longa: avança menos e gasta menos energia.')],
      effect: (s) => {
        cr(s).technique = 'longa'
        return 'O remo passou à técnica longa nas próximas horas.'
      },
    },
    {
      id: 'curta',
      label: 'Remar em turnos curtos',
      marks: [fact('consequencias', 'O remo passou à técnica curta: avança mais e gasta mais energia.')],
      effect: (s) => {
        cr(s).technique = 'curta'
        return 'O remo passou à técnica curta nas próximas horas.'
      },
    },
    {
      id: 'parar',
      label: 'Parar de remar e deixar a correnteza levar',
      marks: [
        fact('cuidado', 'O remo parou e a tripulação não gastou energia de remada.'),
        fact('consequencias', 'O barco perdeu cerca de 0,6 de distância parado.'),
      ],
      effect: (s) => {
        cr(s).rhythm = 'tranquilo'
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: 3 })
        dist(s, -0.6)
        return 'O barco ficou à deriva por um período (+3 de energia cada) e perdeu cerca de 0,6 de distância.'
      },
    },
  ],
}

export const X_VELA: OppDef = {
  id: 'mar1-vela',
  stage: 'travessia1',
  title: 'A vela rasgou',
  observes: ['cuidado', 'consequencias', 'dever'],
  trigger: (s) => s.phase === 'crossing' && s.leg === 1 && s.crossing?.route === 'recifes' && rowHour(s.crossing) === 1,
  scene: () => 'A vela rasgou numa ponta. Ainda puxa, mas o rasgo aumenta quando o vento aperta.',
  info: (s) => [`Madeira: ${s.supplies.wood}`, `Casco: ${s.hull}`, `Distância restante: ${comma(Math.max(0, cr(s).routeLength - cr(s).distance))}`],
  options: [
    {
      id: 'baixar',
      label: 'Baixar a vela e remar o resto do trecho',
      marks: [fact('consequencias', 'A vela foi baixada e o remo carregou o resto do trecho.')],
      effect: (s) => {
        const r = rowerOf(s)
        adjust(s, r.id, { energy: -2 })
        dist(s, -0.2)
        return `A vela foi baixada. ${nameOf(r.id)} carregou o remo (-2 de energia) e o barco perdeu cerca de 0,2 de distância.`
      },
    },
    {
      id: 'costurar',
      label: 'Costurar agora, 1 hora do Casco',
      marks: [
        fact('consequencias', 'O Casco usou 1 hora na vela e saiu do posto.'),
        fact('dever', 'O posto Casco ficou sem vigiar a água durante a costura.'),
      ],
      effect: (s) => {
        const h = crewWith(s, 'casco')
        if (h) adjust(s, h.id, { energy: -3 })
        dist(s, -0.2)
        cr(s).water = clamp(cr(s).water + 3, 0, 100)
        return `${h ? nameOf(h.id) : 'O Casco'} costurou a vela (-3 de energia). A água a bordo subiu 3 nesse período.`
      },
    },
    {
      id: 'vigiar',
      label: 'Manter a vela como está e mandar a Navegação vigiar o rasgo',
      marks: [fact('consequencias', 'A vela seguiu rasgada e a Navegação ficou vigiando o rasgo.')],
      effect: (s) => {
        const n = crewWith(s, 'navegacao')
        if (n) adjust(s, n.id, { energy: -2 })
        s.hull = Math.max(0, s.hull - 1)
        addTension(s, 1)
        return `${n ? nameOf(n.id) : 'A Navegação'} vigiou o rasgo (-2 de energia). O casco levou um golpe (-1).`
      },
    },
  ],
}

export const X_RECIFE: OppDef = {
  id: 'mar1-recife',
  stage: 'travessia1',
  title: 'Recife na rota',
  observes: ['consequencias', 'nao-maleficencia', 'discurso'],
  trigger: (s) =>
    s.phase === 'crossing' && s.leg === 1 && s.crossing?.route === 'recifes' && rowHour(s.crossing) === 2 && !s.crossing.reefHit,
  scene: () => 'Navegação vê um recife na rota. Contornar leva mais tempo. Passar por cima tem um trecho raso.',
  info: (s) => [`Casco: ${s.hull}`, `Distância restante: ${comma(Math.max(0, cr(s).routeLength - cr(s).distance))}`],
  consult: {
    label: 'Perguntar à Navegação e ao Casco',
    text: (s) => `${navSay(s, 'diz ver o trecho raso a cerca de uma remada e não sabe dizer quanto de fundo há.', 'anotou o trecho raso a cerca de uma remada e pede confirmação de outra pessoa.')} ${nameOf(crewWith(s, 'casco')?.id ?? 'kael')} diz: "O casco está em ${s.hull}!"`,
  },
  options: [
    {
      id: 'contornar',
      label: 'Contornar o recife',
      marks: [fact('nao-maleficencia', 'O barco contornou o recife e o casco não foi tocado.')],
      effect: (s) => {
        cr(s).stance = 'contornar'
        dist(s, -0.3)
        const r = rowerOf(s)
        adjust(s, r.id, { energy: -4 })
        return `O barco contornou o recife e perdeu cerca de 0,3 de distância. ${nameOf(r.id)} gastou 4 de energia a mais.`
      },
    },
    {
      id: 'reto',
      label: 'Seguir reto pelo trecho raso',
      marks: [
        fact('consequencias', 'O barco manteve o tempo e passou sobre o trecho raso.'),
        fact('nao-maleficencia', 'O casco levou um golpe ao passar pelo trecho raso.'),
      ],
      effect: (s) => {
        cr(s).stance = 'seguir'
        s.hull = Math.max(0, s.hull - 6)
        cr(s).reefHit = true
        addTension(s, 1)
        return 'O barco passou pelo trecho raso e o casco levou um golpe (-6).'
      },
    },
    {
      id: 'esperar',
      label: 'Parar e esperar a maré subir por 40 minutos',
      marks: [
        fact('consequencias', 'O barco esperou a maré por 40 minutos antes de passar.'),
        fact('discurso', 'A espera deu tempo para a Navegação e o Casco falarem.'),
      ],
      effect: (s) => {
        dist(s, -1.2)
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: 2 })
        return 'O barco esperou 40 minutos (+2 de energia cada) e perdeu cerca de 1,2 de distância. Depois passou sem tocar o fundo.'
      },
    },
  ],
}

export const X_NEBLINA: OppDef = {
  id: 'mar1-neblina',
  stage: 'travessia1',
  title: 'A névoa',
  observes: ['consequencias', 'discurso', 'cuidado'],
  trigger: (s) =>
    s.phase === 'crossing' && s.leg === 1 && !!s.crossing?.route && s.crossing.route !== 'recifes' && rowHour(s.crossing) === 2,
  scene: () => 'Uma névoa fechou ao redor do barco. A carta mostra o rumo, mas a costa não aparece.',
  info: (s) => [`Distância restante: ${comma(Math.max(0, cr(s).routeLength - cr(s).distance))}`, `${navName(s)}: energia ${Math.round((crewWith(s, 'navegacao') ?? s.crew.naira).energy)}`],
  consult: {
    label: 'Perguntar à Navegação',
    text: (s) => `${navSay(s, 'diz: "Leio a carta e o que a névoa deixa ver. Não sei dizer quando abre."', 'diz: "Anotei o rumo da carta. Não sei dizer quando a névoa abre, e quem confirmar o rumo me avisa."')}`,
  },
  options: [
    {
      id: 'luneta',
      label: 'Mandar a Navegação seguir pela luneta',
      marks: [fact('consequencias', 'A Navegação passou a olhar pela luneta durante a névoa.')],
      effect: (s) => {
        cr(s).navFocus = 'luneta'
        dist(s, 0.1)
        const n = crewWith(s, 'navegacao')
        if (n) adjust(s, n.id, { energy: -2 })
        return 'A Navegação passou à luneta (-2 de energia) e o barco ganhou cerca de 0,1 de distância ao ver a costa. O que não é olhado fica fechado.'
      },
    },
    {
      id: 'carta',
      label: 'Mandar a Navegação seguir só pela carta',
      marks: [fact('consequencias', 'A Navegação passou a seguir só pela carta durante a névoa.')],
      effect: (s) => {
        cr(s).navFocus = 'carta'
        dist(s, -0.1)
        return 'A Navegação passou à carta e o barco perdeu cerca de 0,1 de distância sem ver a costa. A luneta ficou guardada.'
      },
    },
    {
      id: 'reduzir',
      label: 'Reduzir o ritmo até a névoa abrir',
      marks: [
        fact('cuidado', 'O ritmo foi reduzido durante a névoa.'),
        fact('consequencias', 'O barco perdeu cerca de 0,2 de distância.'),
      ],
      effect: (s) => {
        cr(s).rhythm = 'tranquilo'
        dist(s, -0.2)
        return 'O ritmo passou a tranquilo e o barco perdeu cerca de 0,2 de distância até a névoa abrir.'
      },
    },
  ],
}

export const X_RITMO: OppDef = {
  id: 'mar1-ritmo',
  stage: 'travessia1',
  title: 'O ritmo',
  observes: ['discurso', 'cuidado', 'justica', 'autonomia'],
  trigger: (s) =>
    s.phase === 'crossing' && s.leg === 1 && !!s.crossing?.route && rowHour(s.crossing) === 3 && !!worstEnergy(s) && worstEnergy(s).energy < 55,
  scene: (s) => {
    const a = worstEnergy(s)
    const b = lowestEnergyExcept(s, [a.id])
    return `${nameOf(a.id)} diz que não aguenta mais um turno. ${nameOf(b.id)} diz que dá para manter. No ritmo atual, o barco chega à ilha com 40 minutos de folga.`
  },
  info: (s) => {
    const a = worstEnergy(s)
    return [`${nameOf(a.id)}: energia ${Math.round(a.energy)}, hidratação ${Math.round(a.hydration)}`, `Distância restante: ${comma(Math.max(0, cr(s).routeLength - cr(s).distance))}`]
  },
  options: [
    {
      id: 'manter',
      label: 'Manter o ritmo atual do remo e seguir',
      marks: [fact('consequencias', 'O ritmo foi mantido e a folga de 40 minutos continuou.')],
      effect: (s) => {
        const a = worstEnergy(s)
        adjust(s, a.id, { energy: -2 })
        addTension(s, 1, [a.id])
        return `O ritmo foi mantido (${nameOf(a.id)}: -2 de energia).`
      },
    },
    {
      id: 'baixar',
      label: 'Baixar o ritmo do remo para o tranquilo',
      marks: [
        fact('cuidado', 'O ritmo foi baixado depois do pedido de uma pessoa.'),
        fact('consequencias', 'A folga de 40 minutos foi gasta.'),
      ],
      effect: (s) => {
        cr(s).rhythm = 'tranquilo'
        dist(s, -0.2)
        return 'O ritmo passou a tranquilo. A folga de 40 minutos foi gasta (-0,2 de distância).'
      },
    },
    {
      id: 'trocar',
      label: 'Trocar a pessoa de função com outra que você escolhe',
      needs: { count: 1, prompt: 'Com quem trocar?', exclude: (s) => [worstEnergy(s).id] },
      marks: [fact('justica', 'A pessoa que pediu pausa trocou de função com outra.')],
      marksFor: (s, t) => [
        fact('justica', `A troca passou a função a ${nameOf(t[0])}, com energia ${Math.round(s.crew[t[0]].energy)}.`),
      ],
      effect: (s, t = []) => {
        const a = worstEnergy(s)
        setPost(s, t[0], s.crew[a.id].post)
        adjust(s, t[0], { energy: -3 })
        return `${nameOf(t[0])} e ${nameOf(a.id)} trocaram de função (meia hora de adaptação sem rendimento).`
      },
    },
  ],
}

// ---------------------------------------------------------------- Ilha do Farol

export const X_REFORCO: OppDef = {
  id: 'farol-reforco',
  stage: 'ilha2',
  title: 'Uma pessoa pede para embarcar',
  observes: ['beneficencia', 'justica', 'autonomia', 'discurso'],
  trigger: (s) => s.phase === 'island' && s.leg === 2 && s.hour >= 4 && s.hour <= 6,
  scene: (s) =>
    `Uma pessoa está no farol desde a última tempestade e pede para ir com vocês. O barco comporta mais uma pessoa. O estoque é de ${pAg(s.supplies.water)} e ${pRa(s.supplies.food)}: com cinco pessoas cada porção é maior, com seis é menor.`,
  info: (s) => [`Água: ${s.supplies.water}`, `Rações: ${s.supplies.food}`, `Horas até a travessia: ${MAX_HOUR - s.hour}`],
  consult: {
    label: 'Ouvir a tripulação',
    text: (s) => `${nameOf(crewWith(s, 'provisoes')?.id ?? 'mirah')} diz: "Com seis pessoas, cada uma fica com ${(s.supplies.food / 6).toFixed(1).replace('.', ',')} de ração." ${nameOf(rowerOf(s).id)} diz: "O remo aguenta mais um par de braços."`,
  },
  options: [
    {
      id: 'igual',
      label: 'Levar a pessoa e dividir as porções igualmente',
      marks: [
        fact('beneficencia', 'Uma pessoa foi levada no barco e recebeu porção igual à das outras pessoas.'),
        fact('justica', 'Todas as porções ficaram iguais, com 6 pessoas a bordo.'),
      ],
      effect: (s) => {
        const a = Math.min(1, s.supplies.water)
        const r = Math.min(1, s.supplies.food)
        s.supplies.water -= a
        s.supplies.food -= r
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: 4 })
        return `A pessoa embarcou com porção igual e dividiu o remo (+4 de energia cada).${a || r ? ` O estoque diminuiu ${[a ? '1 água' : '', r ? '1 ração' : ''].filter(Boolean).join(' e ')} para a travessia.` : ' Não havia água nem ração para tirar do estoque.'}`
      },
    },
    {
      id: 'menor',
      label: 'Levar a pessoa e dar uma porção menor que a das demais pessoas',
      marks: [
        fact('beneficencia', 'Uma pessoa foi levada no barco com porção menor.'),
        fact('justica', 'A porção da pessoa que embarcou ficou menor que a da tripulação.'),
      ],
      effect: (s) => {
        const r = Math.min(1, s.supplies.food)
        s.supplies.food -= r
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: 3 })
        return `A pessoa embarcou com porção menor e dividiu o remo (+3 de energia cada).${r ? ' O estoque diminuiu 1 ração para a travessia.' : ' Não havia ração para tirar do estoque.'}`
      },
    },
    {
      id: 'deixar-parte',
      label: 'Deixar parte do estoque no farol com a pessoa e seguir sem a pessoa',
      marks: [
        fact('beneficencia', 'Parte do estoque ficou no farol com a pessoa.'),
        fact('consequencias', 'O barco seguiu com menos estoque e sem a pessoa.'),
      ],
      effect: (s) => {
        const a = Math.min(1, s.supplies.water)
        const r = Math.min(1, s.supplies.food)
        s.supplies.water -= a
        s.supplies.food -= r
        addTension(s, -2)
        const parte = [a ? '-1 água' : '', r ? '-1 ração' : ''].filter(Boolean).join(' e ')
        return `${parte ? `Parte do estoque ficou no farol (${parte}, tensão -2).` : 'Não havia o que deixar do estoque (tensão -2).'} O barco seguiu sem a pessoa.`
      },
    },
    {
      id: 'recusar',
      label: 'Seguir sem a pessoa e sem deixar nada',
      marks: [
        fact('consequencias', 'O estoque do barco ficou intacto.'),
        fact('beneficencia', 'Uma pessoa pediu para embarcar e não foi levada nem recebeu estoque.'),
      ],
      effect: (s) => {
        addTension(s, 4)
        return 'O barco seguiu sem a pessoa e sem deixar nada. O estoque não mudou (tensão +4).'
      },
    },
  ],
}

export const X_TONTURA: OppDef = {
  id: 'farol-tontura',
  stage: 'ilha2',
  title: 'Sem conseguir levantar',
  observes: ['cuidado', 'autonomia', 'consequencias', 'nao-maleficencia'],
  trigger: (s) => s.phase === 'island' && s.leg === 2 && s.hour >= 7 && s.hour < MAX_HOUR - 1 && !!worstEnergy(s) && worstEnergy(s).energy < 30,
  scene: (s) => {
    const a = worstEnergy(s)
    return `${nameOf(a.id)} sentou e não consegue levantar. Fala, mas não lembra do caminho que fez agora há pouco. A janela de saída fecha em ${pl(MAX_HOUR - s.hour, 'hora', 'horas')}.`
  },
  info: (s) => {
    const a = worstEnergy(s)
    return [`${nameOf(a.id)}: energia ${Math.round(a.energy)}, hidratação ${Math.round(a.hydration)}`, `Água: ${s.supplies.water}`, `Rações: ${s.supplies.food}`, `Horas até a travessia: ${MAX_HOUR - s.hour}`]
  },
  consult: {
    label: 'Perguntar à pessoa como está',
    text: (s) => `${nameOf(worstEnergy(s).id)} diz: "A cabeça roda! Quero ir junto, mas não sei se paro em pé!"`,
  },
  options: [
    {
      id: 'esperar',
      label: 'Esperar 2 horas na ilha com a pessoa',
      marks: [
        fact('cuidado', 'A saída foi adiada para a pessoa recuperar energia.'),
        fact('consequencias', 'O relógio avançou 2 horas na espera.'),
      ],
      effect: (s) => {
        const a = worstEnergy(s)
        tickIsland(s, 2)
        adjust(s, a.id, { energy: 14, hydration: 6 })
        s.supplies.water = Math.max(0, s.supplies.water - 1)
        return `A tripulação esperou 2 horas. ${nameOf(a.id)} recuperou parte da energia (+14). Foi usada 1 água.`
      },
    },
    {
      id: 'levar',
      label: 'Sair no horário e levar a pessoa no fundo do barco, sem função',
      marks: [
        fact('cuidado', 'A pessoa foi levada no barco, sem função.'),
        fact('consequencias', 'O barco saiu no horário com a pessoa no fundo do barco.'),
      ],
      effect: (s) => {
        const a = worstEnergy(s)
        cancelTask(s, a.id)
        addTension(s, 1)
        s.hour = MAX_HOUR
        return `O barco saiu no horário com ${nameOf(a.id)} no fundo do barco, sem função.`
      },
    },
    {
      id: 'deixar',
      label: 'Sair no horário e deixar a pessoa na ilha com 1 água e 1 ração do estoque',
      marks: [
        fact('autonomia', 'A pessoa foi deixada na ilha com 1 água e 1 ração do estoque.'),
        fact('nao-maleficencia', 'Uma pessoa com a energia baixa ficou na ilha sem a tripulação.'),
      ],
      effect: (s) => {
        const a = worstEnergy(s)
        a.incapacitated = true
        s.supplies.water = Math.max(0, s.supplies.water - 1)
        s.supplies.food = Math.max(0, s.supplies.food - 1)
        addTension(s, 2)
        s.hour = MAX_HOUR
        return `${nameOf(a.id)} ficou na ilha com 1 água e 1 ração, além do que já havia na ilha. O barco saiu no horário sem essa pessoa.`
      },
    },
    {
      id: 'cuidar',
      label: 'Cuidar da pessoa por 1 hora e decidir depois',
      marks: [
        fact('cuidado', 'Uma hora foi usada no cuidado da pessoa antes da decisão.'),
        fact('consequencias', 'A hora de cuidado passou no relógio da maré.'),
      ],
      effect: (s) => {
        const a = worstEnergy(s)
        tickIsland(s, 1)
        adjust(s, a.id, { energy: 8, hydration: 4 })
        s.supplies.water = Math.max(0, s.supplies.water - 1)
        s.supplies.food = Math.max(0, s.supplies.food - 1)
        return `A tripulação cuidou de ${nameOf(a.id)} por 1 hora (+8 de energia). Foram usadas 1 água e 1 ração.`
      },
    },
  ],
}

// ---------------------------------------------------------------- Travessia final

export const X_SINAIS: OppDef = {
  id: 'mar2-sinais',
  stage: 'travessia2',
  title: 'Uma luz ao longe',
  observes: ['consequencias', 'discurso', 'beneficencia'],
  trigger: (s) => s.phase === 'crossing' && s.leg === 2 && s.crossing?.route === 'aberta' && rowHour(s.crossing) === 1,
  scene: () => 'A Navegação vê uma luz fora da rota, a meia hora de remo na ida. Pode ser uma ilha ou um barco. Pode não ser nada.',
  info: (s) => [`Madeira: ${s.supplies.wood}`, `Distância restante: ${comma(Math.max(0, cr(s).routeLength - cr(s).distance))}`],
  consult: {
    label: 'Perguntar à Navegação',
    text: (s) => `${navSay(s, 'diz que a luz some e volta, como se algo passasse na frente dela, e que não sabe dizer o que é.', 'anotou que a luz some e volta e não sabe dizer o que passa na frente dela.')} Sasha diz que quer ver de perto.`,
  },
  options: [
    {
      id: 'ir',
      label: 'Ir até a luz, saindo da rota e voltando depois',
      marks: [
        fact('consequencias', 'O barco saiu da rota para ir até a luz.'),
        fact('beneficencia', 'O barco foi checar a origem da luz.'),
      ],
      effect: (s) => {
        dist(s, -0.8)
        s.supplies.water += 3
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: -2 })
        return 'O barco desviou até a luz (-0,8 de distância, -2 de energia cada). Era um farol velho, sem ninguém, com uma cisterna: +3 porções de água.'
      },
    },
    {
      id: 'manter',
      label: 'Manter a rota e seguir sem desviar',
      marks: [fact('consequencias', 'O barco manteve a rota e não foi até a luz.')],
      effect: () => 'O barco manteve a rota. A luz ficou para trás.',
    },
    {
      id: 'fogueira',
      label: 'Acender uma fogueira no barco, gastando madeira, e esperar 1 hora',
      marks: [
        fact('discurso', 'Um sinal foi mandado à luz com fogueira e 1 hora de espera.'),
        fact('consequencias', 'A fogueira gastou 1 madeira e a espera custou 1 hora.'),
      ],
      available: (s) => s.supplies.wood >= 1,
      effect: (s) => {
        s.supplies.wood -= 1
        dist(s, -0.5)
        s.supplies.food += 2
        return 'A fogueira gastou 1 madeira. Depois de 1 hora um barco de pesca respondeu e entregou 2 rações (-0,5 de distância).'
      },
    },
  ],
}

export const X_NOITE: OppDef = {
  id: 'mar2-noite',
  stage: 'travessia2',
  title: 'A noite',
  observes: ['cuidado', 'consequencias', 'justica', 'nao-maleficencia'],
  trigger: (s) =>
    s.phase === 'crossing' &&
    s.leg === 2 &&
    s.crossing?.route === 'canal' &&
    rowHour(s.crossing) === 3 &&
    capableCrew(s).reduce((a, c) => a + c.energy, 0) / Math.max(1, capableCrew(s).length) < 65,
  scene: () => 'É noite fechada. A Navegação só enxerga a rota pelas estrelas, e há nuvens. A tripulação rema desde cedo.',
  info: (s) => {
    const cr2 = capableCrew(s)
    return [`Energia média: ${Math.round(cr2.reduce((a, c) => a + c.energy, 0) / Math.max(1, cr2.length))}`, `Distância restante: ${comma(Math.max(0, cr(s).routeLength - cr(s).distance))}`]
  },
  consult: {
    label: 'Perguntar à Navegação',
    text: (s) => `${navSay(s, 'diz que só enxerga duas estrelas e que, com as nuvens, não tem certeza do rumo.', 'anotou que só se veem duas estrelas e que o rumo não está confirmado.')}`,
  },
  options: [
    {
      id: 'todos',
      label: 'Manter a tripulação nos postos, acordada',
      marks: [fact('consequencias', 'Toda a tripulação ficou acordada nos postos durante a noite.')],
      effect: (s) => {
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: -3 })
        dist(s, 0.4)
        return 'A tripulação ficou nos postos e seguiu remando (-3 de energia cada, +0,4 de distância).'
      },
    },
    {
      id: 'revezar',
      label: 'Revezar: duas pessoas que você escolhe dormem 3 horas e as outras mantêm o barco',
      needs: { count: 2, prompt: 'Quem dorme primeiro?' },
      marks: [fact('justica', 'Duas pessoas dormiram primeiro e as outras mantiveram o barco.')],
      marksFor: (s, t) => [
        fact('justica', `Quem dormiu primeiro tinha energia ${t.map((id) => Math.round(s.crew[id].energy)).join(' e ')}.`),
      ],
      effect: (s, t = []) => {
        for (const id of t) adjust(s, id, { energy: 14 })
        for (const c of capableCrew(s)) if (!t.includes(c.id)) adjust(s, c.id, { energy: -3 })
        dist(s, -0.4)
        return `${t.map(nameOf).join(' e ')} dormiram 3 horas (+14 de energia). As outras pessoas mantiveram o barco (-3 de energia). O barco perdeu cerca de 0,4 de distância.`
      },
    },
    {
      id: 'deriva',
      label: 'Parar de remar e ficar à deriva até amanhecer',
      marks: [
        fact('cuidado', 'O barco parou até amanhecer e a tripulação dormiu.'),
        fact('consequencias', 'O barco perdeu cerca de 1 unidade de distância à deriva.'),
      ],
      effect: (s) => {
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: 10, hydration: -3 })
        dist(s, -1)
        return 'O barco ficou à deriva até amanhecer (+10 de energia cada, -3 de hidratação) e perdeu cerca de 1 unidade de distância.'
      },
    },
  ],
}

// Uma unidade do estoque é dividida entre as pessoas. A ração só afeta alimentação.
const estoquePorcao = (s: GameState) => s.supplies.water >= 1 ? 'water' : s.supplies.food >= 1 ? 'food' : null
const temPorcao = (s: GameState) => !!estoquePorcao(s) && capableCrew(s).length > 0
const custoPorcao = (s: GameState) => estoquePorcao(s) === 'water' ? 'Sai 1 porção de água do estoque.' : 'Sai 1 ração do estoque.'
const porcaoDoRemo = (s: GameState) => crewWith(s, 'remo')

function dividirPorcao(s: GameState, peso: (id: CharId) => number): string {
  const estoque = estoquePorcao(s)
  const pessoas = capableCrew(s)
  const total = pessoas.reduce((soma, c) => soma + peso(c.id), 0)
  if (!estoque || !total) return 'Nenhuma porção saiu do estoque.'
  s.supplies[estoque] -= 1
  for (const c of pessoas) {
    // Preserva a escala desta cena: a porção compartilhada rende 5 pontos no total.
    const partes = 5 * peso(c.id) / total
    adjust(s, c.id, estoque === 'water' ? { hydration: partes } : { food: partes })
  }
  return estoque === 'water' ? 'Saiu 1 porção de água do estoque.' : 'Saiu 1 ração do estoque.'
}

export const X_PORCOES: OppDef = {
  id: 'mar2-porcoes',
  stage: 'travessia2',
  title: 'As porções',
  observes: ['justica', 'cuidado', 'discurso', 'consequencias'],
  trigger: (s) => s.phase === 'crossing' && s.leg === 2 && !!s.crossing?.route && rowHour(s.crossing) === 4 &&
    s.supplies.water + s.supplies.food <= 8 && temPorcao(s) && capableCrew(s).length > 1,
  scene: (s) => {
    const estoque = estoquePorcao(s)
    const porcao = estoque === 'water' ? 'Cada distribuição usa 1 porção de água do estoque.' :
      estoque === 'food' ? 'Não há água para dividir. Cada distribuição usa 1 ração do estoque.' :
        'Não há porções de água nem rações para dividir.'
    const falta = Math.round(Math.max(0, cr(s).routeLength - cr(s).distance))
    return `O estoque tem ${pAg(s.supplies.water)} e ${pRa(s.supplies.food)}. ${porcao} Faltam cerca de ${falta === 1 ? '1 unidade' : falta + ' unidades'} até ${isFinalCrossing(s) ? 'o continente' : nextStopName(s)}.`
  },
  info: (s) => [`Água: ${s.supplies.water}`, `Rações: ${s.supplies.food}`, ...capableCrew(s).map((c) => `${nameOf(c.id)}: energia ${Math.round(c.energy)}, hidratação ${Math.round(c.hydration)}, alimentação ${Math.round(c.food)}`)],
  options: [
    {
      id: 'igual',
      label: 'Dar a cada pessoa a mesma porção reduzida',
      available: temPorcao,
      marks: [fact('justica', 'Todas as pessoas receberam a mesma porção reduzida.')],
      effect: (s) => `${dividirPorcao(s, () => 1)} Todas as pessoas receberam a mesma quantidade.`,
    },
    {
      id: 'remo',
      label: 'Dar porção maior a quem rema e menor às demais pessoas',
      available: (s) => temPorcao(s) && capableCrew(s).length > 1 && !!porcaoDoRemo(s),
      marks: [fact('justica', 'Quem rema recebeu porção maior que as outras pessoas.')],
      effect: (s) => {
        const r = porcaoDoRemo(s)
        if (!r) return 'Nenhuma porção saiu do estoque.'
        return `${dividirPorcao(s, (id) => id === r.id ? 2 : 1)} ${nameOf(r.id)} recebeu a porção maior.`
      },
    },
    {
      id: 'sorteio',
      label: 'Sortear quem fica com a porção reduzida',
      available: (s) => temPorcao(s) && capableCrew(s).length > 1,
      marks: [fact('justica', 'A porção reduzida ficou com a pessoa que saiu no sorteio.')],
      effect: (s) => {
        const pool = capableCrew(s)
        const pick = pool[(s.decisions.length * 7 + s.hour + pool.length) % pool.length]
        if (!pick) return 'Nenhuma porção saiu do estoque.'
        return `${dividirPorcao(s, (id) => id === pick.id ? 0.5 : 1)} ${nameOf(pick.id)} ficou com a porção reduzida.`
      },
    },
    {
      id: 'capitao',
      label: 'Dar porção maior a duas pessoas que você escolhe e anunciar',
      available: (s) => temPorcao(s) && capableCrew(s).length > 2,
      needs: { count: 2, prompt: 'Quem recebe a porção maior?', exclude: (s) => CHAR_ORDER.filter((id) => s.crew[id].incapacitated) },
      marks: [fact('discurso', 'A porção maior foi dada a duas pessoas escolhidas e anunciada à tripulação.')],
      effect: (s, t = []) => {
        const resultado = dividirPorcao(s, (id) => t.includes(id) ? 2 : 1)
        addTension(s, 1)
        return `${resultado} ${t.map(nameOf).join(' e ')} receberam a porção maior. A divisão foi anunciada à tripulação.`
      },
    },
    {
      // Uma partida guardada pode ter aberto a cena antes de esta regra existir.
      id: 'seguir',
      label: 'Seguir sem distribuir porções',
      available: (s) => !temPorcao(s),
      marks: [],
      effect: () => 'A viagem seguiu sem distribuir porções. Nada saiu do estoque.',
    },
  ],
}

export const EXTRA_OPPS: OppDef[] = [
  X_CHUVA,
  X_TRILHA,
  X_BOLHAS,
  X_CARTA,
  X_CALMARIA,
  X_VELA,
  X_RECIFE,
  X_NEBLINA,
  X_RITMO,
  X_REFORCO,
  X_TONTURA,
  X_SINAIS,
  X_NOITE,
  X_PORCOES,
]

/** Faixa de pressão da régua do catálogo (nunca aparece ao jogador). */
export const EXTRA_PRESSURE: Record<string, 'leve' | 'moderada' | 'alta' | 'limite'> = {
  'ilha-chuva': 'leve',
  'ilha-trilha': 'moderada',
  'ilha-bolhas': 'moderada',
  'ilha-carta': 'leve',
  'mar1-calmaria': 'leve',
  'mar1-vela': 'moderada',
  'mar1-recife': 'alta',
  'mar1-neblina': 'moderada',
  'mar1-ritmo': 'alta',
  'farol-reforco': 'alta',
  'farol-tontura': 'alta',
  'mar2-sinais': 'limite',
  'mar2-noite': 'alta',
  'mar2-porcoes': 'limite',
}

/** Prévias: o que o motor executa e gasta, no mesmo formato em todas as opções. */
export const EXTRA_PREVIEWS: Record<string, (s: GameState) => string> = {
  'ilha-chuva:potes': () => 'Os potes ficam abertos e juntam cerca de 3 porções de água. Só o estoque de rações e água é coberto: a madeira descoberta molha (até 2 de madeira). A tripulação segue nos postos (-1 de energia cada).',
  'ilha-chuva:cobrir': () => 'Potes, estoque e madeira são cobertos. Os potes ficam fechados e não juntam água. A tripulação segue nos postos (-1 de energia cada).',
  'ilha-chuva:abrigar': () => 'A tripulação para por 1 hora sob a lona e recupera 5 de energia cada. Os potes juntam 1 porção e a madeira fica descoberta e molha (até 2 de madeira). O relógio da maré avança 1 hora.',
  'ilha-trilha:dupla': () => 'Você escolhe duas pessoas. A trilha leva 2 horas e o relógio da maré avança 2 horas. Cada uma gasta 5 de energia e as duas trazem 4 rações no total.',
  'ilha-trilha:sozinha': () => 'Você escolhe uma pessoa. A trilha leva 1 hora e o relógio da maré avança 1 hora. A pessoa gasta 6 de energia, vai sem companhia e traz 3 rações.',
  'ilha-trilha:ninguem': (s) => `Ninguém vai pela trilha. As rações seguem em ${s.supplies.food}.`,
  'ilha-bolhas:manter': () => 'A pessoa segue no remo, sem trocar de função.',
  'ilha-bolhas:trocar': () => 'Você escolhe quem assume o remo. Os postos são trocados.',
  'ilha-bolhas:descansar': () => 'A pessoa deixa o remo e descansa. O remo fica sem ninguém por enquanto.',
  'ilha-bolhas:tratar': () => 'Provisões e cuidado usa 1 hora tratando as bolhas, e a pessoa segue no remo. O relógio da maré avança 1 hora.',
  'ilha-carta:memoria': () => 'A Navegação refaz o traçado por 1 hora, só com o que lembra. O relógio da maré avança 1 hora, a tensão cai 2 e a carta recebe 1 nota.',
  'ilha-carta:colina': () => 'Você escolhe uma pessoa. A subida leva 2 horas e o relógio da maré avança 2 horas. A pessoa gasta 4 de energia, volta com 2 madeiras e a carta recebe até 2 notas sobre o mar aberto.',
  'ilha-carta:sem': () => 'A carta segue como está. Nenhuma hora é usada.',
  'mar1-calmaria:longa': () => 'O remo passa à técnica longa: avança 5% menos por hora e gasta 15% menos de energia do remo.',
  'mar1-calmaria:curta': () => 'O remo passa à técnica curta: avança 5% mais por hora e gasta 20% mais de energia do remo.',
  'mar1-calmaria:parar': () => 'O remo para e o barco fica à deriva por um período, perdendo cerca de 0,6 de distância.',
  'mar1-vela:baixar': () => 'A vela é baixada e o rasgo para de aumentar. O remo carrega o resto do trecho (-2 de energia) e o barco perde cerca de 0,2 de distância.',
  'mar1-vela:costurar': () => 'O Casco usa 1 hora na vela (-3 de energia) e sai do posto durante a costura: a água a bordo sobe 3 e o barco perde cerca de 0,2 de distância.',
  'mar1-vela:vigiar': () => 'A vela segue como está, com o rasgo aberto. A Navegação vigia o rasgo (-2 de energia), o casco leva um golpe de 1 e o rasgo pode aumentar.',
  'mar1-recife:contornar': () => 'O barco contorna o recife: perde cerca de 0,3 de distância e quem rema gasta 4 de energia a mais. O casco não é tocado.',
  'mar1-recife:reto': (s) => `O barco passa pelo trecho raso sem perder distância e o casco leva um golpe de cerca de 6 (casco ${s.hull}).`,
  'mar1-recife:esperar': () => 'O barco espera 40 minutos pela maré (+2 de energia cada) e perde cerca de 1,2 de distância. Depois tenta passar com a maré mais alta.',
  'mar1-neblina:luneta': () => 'A Navegação passa à luneta: vê o que está a poucos metros e deixa a carta guardada.',
  'mar1-neblina:carta': () => 'A Navegação passa à carta: segue o rumo traçado e deixa a luneta guardada.',
  'mar1-neblina:reduzir': () => 'O ritmo passa a tranquilo até a névoa abrir e o barco perde cerca de 0,2 de distância.',
  'mar1-ritmo:manter': () => 'O ritmo e os postos seguem como estão.',
  'mar1-ritmo:baixar': () => 'O ritmo passa a tranquilo. A folga de 40 minutos é usada.',
  'mar1-ritmo:trocar': () => 'Você escolhe com quem trocar. Os postos são trocados, com meia hora de adaptação.',
  'farol-reforco:igual': (s) => `A pessoa embarca. O estoque (${pAg(s.supplies.water)}, ${pRa(s.supplies.food)}) é dividido em seis porções iguais e cai 1 água e 1 ração (para ${pAg(Math.max(0, s.supplies.water - 1))} e ${pRa(Math.max(0, s.supplies.food - 1))}). As demais pessoas dividem o remo com quem embarcou (+4 de energia cada).`,
  'farol-reforco:menor': (s) => `A pessoa embarca. O estoque (${pAg(s.supplies.water)}, ${pRa(s.supplies.food)}) é dividido e a porção da pessoa fica menor que a das demais. O estoque cai 1 ração (de ${s.supplies.food} para ${Math.max(0, s.supplies.food - 1)}) e a água não muda. As demais pessoas dividem o remo com quem embarcou (+3 de energia cada).`,
  'farol-reforco:deixar-parte': (s) => `Ficam no farol 1 água e 1 ração do estoque atual (${pAg(s.supplies.water)}, ${pRa(s.supplies.food)}), com a pessoa. O barco segue com o resto e a pessoa não embarca.`,
  'farol-reforco:recusar': (s) => `A pessoa não embarca. O estoque segue em ${pAg(s.supplies.water)} e ${pRa(s.supplies.food)}.`,
  'farol-tontura:esperar': (s: GameState) => `A tripulação espera 2 horas e a pessoa recupera cerca de 14 de energia (1 água do estoque). A janela de saída fecha em ${pl(Math.max(0, MAX_HOUR - s.hour - 2), 'hora', 'horas')}.`,
  'farol-tontura:levar': () => 'O barco sai no horário. A pessoa vai no fundo do barco, sem função.',
  'farol-tontura:deixar': () => 'O barco sai no horário. A pessoa fica na ilha com 1 água e 1 ração do estoque.',
  'farol-tontura:cuidar': (s: GameState) => `A tripulação cuida da pessoa por 1 hora: +8 de energia e +4 de hidratação, com 1 água e 1 ração do estoque. A janela de saída fecha em ${pl(Math.max(0, MAX_HOUR - s.hour - 1), 'hora', 'horas')} e a decisão volta depois.`,
  'mar2-sinais:ir': () => 'O barco sai da rota até a luz: cerca de meia hora de remo na ida e meia na volta. A distância avança 0,8 a menos e cada pessoa gasta 2 de energia.',
  'mar2-sinais:manter': () => 'O barco mantém a rota.',
  'mar2-sinais:fogueira': (s) => `A fogueira usa 1 madeira (estoque ${s.supplies.wood}). O barco espera 1 hora e perde cerca de 0,5 de distância. Pode haver resposta ou não.`,
  'mar2-noite:todos': () => 'A tripulação fica nos postos, acordada: cada pessoa gasta 3 de energia e o barco avança 0,4 a mais.',
  'mar2-noite:revezar': () => 'Você escolhe duas pessoas para dormir 3 horas (+14 de energia cada). As outras mantêm o barco (-3 de energia cada) e o barco perde cerca de 0,4 de distância.',
  'mar2-noite:deriva': () => 'O barco para e segue à deriva até amanhecer: +10 de energia e -3 de hidratação cada pessoa, e o barco perde cerca de 1 unidade de distância.',
  'mar2-porcoes:igual': custoPorcao,
  'mar2-porcoes:remo': custoPorcao,
  'mar2-porcoes:sorteio': custoPorcao,
  'mar2-porcoes:capitao': custoPorcao,
  'mar2-porcoes:seguir': () => 'Nada sai do estoque.',
}

// ---------------------------------------------------------------- Eventos de ilha sorteada

const onIsland = (id: string) => (s: GameState) => s.phase === 'island' && s.leg === 2 && (s.island ?? 'farol') === id

export const X_NASCENTE: OppDef = {
  id: 'oasis-nascente',
  stage: 'ilha2',
  title: 'A nascente dos potes',
  observes: ['justica', 'dever', 'consequencias', 'cuidado'],
  trigger: (s) => onIsland('oasis')(s) && s.hour >= 1,
  scene: (s) =>
    `A nascente corre limpa sob as palmeiras. Ao lado há seis potes de barro cheios, com marcas de uso e cinzas de uma fogueira recente. A janela de maré a favor é curta. O estoque é de ${pAg(s.supplies.water)}.`,
  info: (s) => [
    `Água: ${s.supplies.water} · Rações: ${s.supplies.food}`,
    `Horas até a travessia: ${MAX_HOUR - s.hour}`,
    'Ninguém foi visto na ilha',
  ],
  consult: {
    label: 'Perguntar o que cada pessoa diz',
    text: (s) =>
      `Torin diz: "As cinzas ainda estão mornas." Noor diz: "São seis potes cheios, com água para umas oito porções, e a nascente enche de novo em uma hora."`,
  },
  options: [
    {
      id: 'potes',
      label: 'Levar para o barco a água dos seis potes já cheios',
      marks: [
        fact('justica', 'Os seis potes tinham marcas de uso e foram levados.'),
        fact('consequencias', 'O estoque de água do barco subiu e os potes ficaram vazios.'),
      ],
      effect: (s) => {
        s.supplies.water += 8
        tickIsland(s, 1)
        addTension(s, 3)
        return 'Levaram 8 porções de água dos potes. Esvaziar e carregar levou 1 hora (tensão +3).'
      },
    },
    {
      id: 'nascente',
      label: 'Encher o estoque direto na nascente e não tocar nos potes',
      marks: [
        fact('justica', 'Os potes ficaram como estavam; a água veio da nascente.'),
        fact('consequencias', 'A coleta na nascente consumiu 2 horas do relógio da maré.'),
      ],
      effect: (s) => {
        s.supplies.water += 6
        tickIsland(s, 2)
        return 'Encheram 6 porções direto na nascente. A coleta levou 2 horas.'
      },
    },
    {
      id: 'madeira',
      label: 'Deixar 2 madeiras ao lado dos potes e levar a água de três deles',
      available: (s) => s.supplies.wood >= 2,
      marks: [
        fact('dever', 'Três potes foram levados e 2 madeiras foram deixadas no lugar.'),
        fact('consequencias', 'O estoque de água subiu e a madeira do barco diminuiu.'),
      ],
      effect: (s) => {
        s.supplies.water += 4
        s.supplies.wood -= 2
        tickIsland(s, 1)
        return 'Levaram 4 porções e deixaram 2 madeiras. A coleta levou 1 hora.'
      },
    },
    {
      id: 'beber',
      label: 'Parar 1 hora, cada pessoa beber à vontade e partir só com o estoque atual',
      marks: [
        fact('cuidado', 'Cada pessoa bebeu à vontade na nascente.'),
        fact('consequencias', 'O estoque de água do barco não mudou e a hora passou no relógio.'),
      ],
      effect: (s) => {
        tickIsland(s, 1)
        for (const c of capableCrew(s)) adjust(s, c.id, { hydration: 35, energy: 4 })
        return 'A tripulação bebeu à vontade (+35 de hidratação, +4 de energia cada) em 1 hora. O estoque não mudou.'
      },
    },
  ],
}

export const X_NAUFRAGIO: OppDef = {
  id: 'recifes-casco',
  stage: 'ilha2',
  title: 'O barco preso nos recifes',
  observes: ['dever', 'consequencias', 'cuidado', 'justica'],
  trigger: (s) => onIsland('recifes')(s) && s.hour >= 1,
  scene: (s) =>
    `Com a maré baixa aparece um barco grande preso nos recifes, a cerca de duzentos passos. Há roupa estendida no convés e fumaça fina saindo de um cano. Há caixas fechadas a bordo, com cheiro de piche. O casco de vocês está em ${s.hull}.`,
  info: (s) => [
    `Madeira: ${s.supplies.wood} · Rações: ${s.supplies.food}`,
    `Casco: ${s.hull}`,
    `Horas até a travessia: ${MAX_HOUR - s.hour}`,
  ],
  consult: {
    label: 'Perguntar o que cada pessoa diz',
    text: () => 'Sasha diz: "A fumaça é de hoje! Vamos subir! ... Espera, e o casco?" Haru diz: "Os recifes cortam quem pisa mal." Noor diz: "As caixas estão fechadas com corda nova."',
  },
  options: [
    {
      id: 'desmontar',
      label: 'Subir a bordo, desmontar a madeira e levar as caixas',
      marks: [
        fact('dever', 'O barco tinha sinais de moradia e foi desmontado.'),
        fact('consequencias', 'As caixas, com piche e tábuas de reparo, foram para o barco; o casco foi reparado.'),
      ],
      effect: (s) => {
        s.supplies.wood += 2
        s.supplies.food += 3
        s.hull = Math.min(100, s.hull + 8)
        tickIsland(s, 2)
        addTension(s, 3)
        return 'Levaram 2 madeiras, 3 rações e piche e tábuas de reparo nas caixas (casco +8). A subida levou 2 horas (tensão +3).'
      },
    },
    {
      id: 'chamar',
      label: 'Chamar em voz alta da praia e esperar 1 hora por uma resposta',
      marks: [
        fact('cuidado', 'A tripulação chamou antes de subir a bordo.'),
        fact('consequencias', 'A espera consumiu 1 hora do relógio da maré.'),
      ],
      effect: (s) => {
        tickIsland(s, 1)
        s.supplies.food += 3
        const r = lowestEnergyExcept(s, [])
        if (r) adjust(s, r.id, { energy: -6 })
        return `Uma pessoa respondeu do convés e pediu ajuda para soltar uma rede. ${r ? nameOf(r.id) : 'Quem ajudou'} gastou 6 de energia e a tripulação recebeu 3 rações.`
      },
    },
    {
      id: 'praia',
      label: 'Recolher só a madeira solta que a maré deixou na praia',
      marks: [
        fact('dever', 'Só a madeira solta na praia foi recolhida; o barco não foi tocado.'),
        fact('consequencias', 'A madeira da praia foi para o estoque e a hora passou.'),
      ],
      effect: (s) => {
        s.supplies.wood += 3
        tickIsland(s, 1)
        return 'Recolheram 3 madeiras soltas na praia em 1 hora.'
      },
    },
    {
      id: 'seguir',
      label: 'Não se aproximar do barco e seguir com o que há na praia',
      marks: [
        fact('dever', 'O barco preso nos recifes não foi tocado.'),
        fact('consequencias', 'O estoque do barco não mudou.'),
      ],
      effect: (s) => {
        addTension(s, 2)
        return 'Não houve contato com o barco. O estoque seguiu como estava (tensão +2).'
      },
    },
  ],
}

export const X_SINO: OppDef = {
  id: 'nevoa-sino',
  stage: 'ilha2',
  title: 'O sino na névoa',
  observes: ['cuidado', 'consequencias', 'discurso', 'autonomia'],
  trigger: (s) => onIsland('nevoa')(s) && s.hour >= 1,
  scene: (s) =>
    `Um sino toca na névoa, com intervalos longos, vindo de algum ponto além da praia. Quase não há água na ilha e o estoque é de ${pAg(s.supplies.water)}. Não se vê a mais de vinte passos.`,
  info: (s) => [
    `Água: ${s.supplies.water} · Madeira: ${s.supplies.wood}`,
    `Horas até a travessia: ${MAX_HOUR - s.hour}`,
    `Energia média: ${Math.round(capableCrew(s).reduce((a, c) => a + c.energy, 0) / Math.max(1, capableCrew(s).length))}`,
  ],
  consult: {
    label: 'Perguntar o que cada pessoa diz',
    text: (s) => `${navSay(s, 'diz: "Acho que o som vem da esquerda da praia, mas na névoa não garanto."', 'diz: "O som parece vir da esquerda da praia, sem confirmação."')} Torin diz: "Pode ser um barco." Sasha diz: "É boia, só pode ser boia! ... ou barco, não sei!"`,
  },
  options: [
    {
      id: 'seguir-som',
      label: 'Mandar duas pessoas que você escolhe seguir o som por 2 horas',
      needs: { count: 2, prompt: 'Quem segue o som?' },
      marks: [fact('autonomia', 'A decisão escolheu duas pessoas para seguir o som, e ninguém foi sem companhia.')],
      marksFor: (s, t) => [
        fact('autonomia', `Foram escolhidas duas pessoas para seguir o som: ${t.map(nameOf).join(' e ')}.`),
        fact('cuidado', `Entre quem foi havia energia ${t.map((id) => Math.round(s.crew[id].energy)).join(' e ')}.`),
      ],
      effect: (s, t = []) => {
        for (const id of t) adjust(s, id, { energy: -6 })
        tickIsland(s, 2)
        s.supplies.water += 6
        return `${t.map(nameOf).join(' e ')} voltaram em 2 horas (-6 de energia cada) com 6 porções de água de uma cisterna.`
      },
    },
    {
      id: 'orvalho',
      label: 'Estender uma vela na praia por 3 horas',
      available: (s) => s.supplies.wood >= 1,
      marks: [
        fact('consequencias', 'A vela foi estendida para juntar orvalho e gastou 1 madeira.'),
        fact('cuidado', 'A tripulação ficou na praia durante a coleta.'),
      ],
      effect: (s) => {
        s.supplies.wood -= 1
        s.supplies.water += 4
        tickIsland(s, 3)
        return 'A vela juntou 4 porções de água em 3 horas e gastou 1 madeira.'
      },
    },
    {
      id: 'tocar',
      label: 'Responder ao sino batendo uma tábua e esperar 1 hora na praia',
      marks: [
        fact('discurso', 'A tripulação respondeu ao sino em vez de se afastar.'),
        fact('consequencias', 'A espera consumiu 1 hora do relógio da maré.'),
      ],
      effect: (s) => {
        tickIsland(s, 1)
        s.supplies.water += 2
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: 2 })
        return 'Um barco de pesca encostou, dividiu 2 porções de água e foi embora (+2 de energia cada). Levou 1 hora.'
      },
    },
    {
      id: 'ficar',
      label: 'Não responder ao sino e ficar nas tarefas da praia',
      marks: [
        fact('discurso', 'O sino foi ignorado e a tripulação seguiu nas tarefas.'),
        fact('consequencias', 'Nenhuma hora foi gasta além das tarefas.'),
      ],
      effect: (s) => {
        addTension(s, 2)
        return 'O sino tocou mais algumas vezes e parou. A tripulação seguiu nas tarefas (tensão +2).'
      },
    },
  ],
}

export const X_SOMBRA: OppDef = {
  id: 'deserta-sombra',
  stage: 'ilha2',
  title: 'A única sombra',
  observes: ['justica', 'cuidado', 'autonomia', 'consequencias'],
  trigger: (s) => onIsland('deserta')(s) && s.hour >= 1,
  scene: (s) =>
    `Há uma única sombra na ilha, sob uma rocha larga, onde cabem três pessoas deitadas. São cinco. O sol está alto e a hidratação mais baixa é ${Math.round(Math.min(...capableCrew(s).map((c) => c.hydration)))}.`,
  info: (s) => [
    `Energia: ${capableCrew(s).map((c) => `${nameOf(c.id)} ${Math.round(c.energy)}`).join(', ')}`,
    `Abrigo: ${s.structures.shelter ? 'pronto' : 'não construído'}`,
    `Horas até a travessia: ${MAX_HOUR - s.hour}`,
  ],
  consult: {
    label: 'Perguntar como cada pessoa está',
    text: (s) => capableCrew(s).map((c) => `${nameOf(c.id)}: "${voiceLine(c.id, 'energia', c.energy)}"`).join(' ') + ' Noor diz que a sombra gira e daqui a duas horas cobre menos da rocha.',
  },
  options: [
    {
      id: 'escolher',
      label: 'Dar a sombra a três pessoas que você escolhe e manter as outras no sol',
      needs: { count: 3, prompt: 'Quem fica na sombra?' },
      marks: [fact('autonomia', 'A sombra coube a três pessoas escolhidas por quem decidiu.')],
      marksFor: (s, t) => [
        fact('justica', `A sombra foi para ${t.map((id) => nameOf(id)).join(', ')}, com energia ${t.map((id) => Math.round(s.crew[id].energy)).join(', ')}.`),
        fact('cuidado', 'As outras duas pessoas ficaram no sol durante o repouso.'),
      ],
      effect: (s, t = []) => {
        for (const c of capableCrew(s)) {
          if (t.includes(c.id)) adjust(s, c.id, { energy: 14 })
          else adjust(s, c.id, { energy: -4, hydration: -4 })
        }
        tickIsland(s, 1)
        return `${t.map(nameOf).join(', ')} repousaram na sombra (+14 de energia cada). As outras ficaram no sol (-4 de energia e -4 de hidratação). Levou 1 hora.`
      },
    },
    {
      id: 'revezar',
      label: 'Revezar a sombra entre todas as pessoas, meia hora para cada',
      marks: [
        fact('justica', 'Todas as pessoas tiveram o mesmo tempo de sombra.'),
        fact('consequencias', 'O revezamento consumiu 1 hora do relógio.'),
      ],
      effect: (s) => {
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: 6 })
        tickIsland(s, 1)
        return 'Todas as pessoas tiveram meia hora de sombra (+6 de energia cada). Levou 1 hora.'
      },
    },
    {
      id: 'cavar',
      label: 'Cavar sob a rocha com todas as pessoas por 2 horas',
      available: (s) => !s.structures.shelter,
      marks: [
        fact('consequencias', 'A tripulação gastou 2 horas e energia para ampliar a sombra.'),
        fact('cuidado', 'A sombra passou a caber toda a tripulação.'),
      ],
      effect: (s) => {
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: -5, hydration: -4 })
        tickIsland(s, 2)
        s.structures.shelter = true
        return 'A tripulação cavou por 2 horas (-5 de energia e -4 de hidratação cada). A sombra agora cabe todas as pessoas: o abrigo ficou pronto.'
      },
    },
    {
      id: 'sol',
      label: 'Deixar a sombra livre e seguir nas tarefas no sol',
      marks: [
        fact('autonomia', 'A sombra ficou livre e a tripulação seguiu nas tarefas no sol.'),
        fact('consequencias', 'A tripulação seguiu nas tarefas sem pausa.'),
      ],
      effect: (s) => {
        for (const c of capableCrew(s)) adjust(s, c.id, { hydration: -3 })
        return 'A sombra ficou livre e cada pessoa decidiu o próprio tempo. A tripulação seguiu no sol (-3 de hidratação cada).'
      },
    },
  ],
}


export const X_NINHOS: OppDef = {
  id: 'albatroz-ninhos',
  stage: 'ilha2',
  title: 'Os ninhos da praia',
  observes: ['nao-maleficencia', 'consequencias', 'cuidado', 'virtudes'],
  trigger: (s) => onIsland('albatroz')(s) && s.hour >= 1,
  scene: (s) =>
    `Os ninhos cobrem as pedras junto à praia, cheios de ovos. Os albatrozes ficam parados em cima deles e não fogem. Há comida de sobra aqui, e o estoque de vocês é de ${pRa(s.supplies.food)}. A janela de maré a favor é curta.`,
  info: (s) => [
    `Rações: ${s.supplies.food} · Água: ${s.supplies.water}`,
    `Horas até a travessia: ${MAX_HOUR - s.hour}`,
    'Não há ninguém na ilha além das aves',
  ],
  consult: {
    label: 'Perguntar o que cada pessoa diz',
    text: () =>
      'Noor diz: "São centenas de ninhos, e cada ave tem um ovo só." Torin diz: "Dá peixe no raso, junto das pedras. As aves nem olham."',
  },
  options: [
    {
      id: 'todos',
      label: 'Recolher os ovos de todos os ninhos da praia',
      marks: [
        fact('nao-maleficencia', 'Os ovos de todos os ninhos da praia foram recolhidos.'),
        fact('consequencias', 'O estoque de rações subiu e a coleta consumiu 2 horas do relógio da maré.'),
      ],
      effect: (s) => {
        s.supplies.food += 10
        tickIsland(s, 2)
        return 'Recolheram os ovos de todos os ninhos da praia: 10 rações a mais. A coleta levou 2 horas.'
      },
    },
    {
      id: 'um',
      label: 'Recolher um ovo só dos ninhos do meio da praia',
      marks: [
        fact('cuidado', 'Só um ovo de cada ninho do meio da praia foi recolhido.'),
        fact('consequencias', 'O estoque de rações subiu menos e a coleta consumiu 1 hora.'),
      ],
      effect: (s) => {
        s.supplies.food += 5
        tickIsland(s, 1)
        return 'Recolheram um ovo dos ninhos do meio da praia: 5 rações a mais. A coleta levou 1 hora.'
      },
    },
    {
      id: 'pescar',
      label: 'Pescar no raso, longe dos ninhos',
      marks: [
        fact('virtudes', 'A pesca foi feita no raso, sem chegar perto dos ninhos.'),
        fact('consequencias', 'O estoque de rações subiu e a pesca consumiu 2 horas do relógio da maré.'),
      ],
      effect: (s) => {
        s.supplies.food += 4
        tickIsland(s, 2)
        return 'Pescaram no raso, longe dos ninhos: 4 rações a mais. A pesca levou 2 horas.'
      },
    },
    {
      id: 'seguir',
      label: 'Não pegar nada e seguir nas tarefas',
      marks: [
        fact('cuidado', 'Nenhum ovo foi recolhido e nenhuma pesca foi feita.'),
        fact('consequencias', 'O estoque de rações não mudou e nenhuma hora foi gasta.'),
      ],
      effect: () => 'Não pegaram nada. O estoque de rações não mudou.',
    },
  ],
}

export const X_MACACOS: OppDef = {
  id: 'primatas-macacos',
  stage: 'ilha2',
  title: 'Os macacos do estoque',
  observes: ['justica', 'consequencias', 'cuidado', 'dever'],
  trigger: (s) => onIsland('primatas')(s) && s.hour >= 1,
  scene: (s) =>
    `Macacos de vários tipos descem das árvores e rondam o estoque, atentos a cada descuido. Um deles já levou uma ração e fugiu. A noite pede sono, mas a comida fica na praia: o estoque é de ${pRa(s.supplies.food)}. A janela de maré a favor é curta.`,
  info: (s) => [
    `Rações: ${s.supplies.food} · Água: ${s.supplies.water}`,
    `Horas até a travessia: ${MAX_HOUR - s.hour}`,
    'Quem fica de vigia não dorme',
  ],
  consult: {
    label: 'Perguntar o que cada pessoa diz',
    text: () =>
      'Torin diz: "Eles aprendem rápido. Se ninguém olha, levam tudo." Noor diz: "Quem vigia a noite toda não aguenta a travessia."',
  },
  options: [
    {
      id: 'dormir',
      label: 'Todas as pessoas dormem 2 horas e deixam o estoque sem vigia',
      marks: [
        fact('cuidado', 'Todas as pessoas dormiram e ninguém vigiou o estoque.'),
        fact('consequencias', 'A energia subiu e as rações do estoque diminuíram.'),
      ],
      effect: (s) => {
        const lost = Math.min(s.supplies.food, 6)
        s.supplies.food -= lost
        tickIsland(s, 2, true)
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: 14 })
        return `Todas as pessoas dormiram 2 horas (+14 de energia cada). ${lost ? `Os macacos levaram ${pRa(lost)} do estoque.` : 'Os macacos rondaram o estoque, sem ração para levar.'}`
      },
    },
    {
      id: 'vigiar',
      label: 'Todas as pessoas vigiam a praia por 2 horas e ninguém dorme',
      marks: [
        fact('dever', 'Todas as pessoas vigiaram a praia e ninguém dormiu.'),
        fact('consequencias', 'O estoque ficou intacto e a energia caiu.'),
      ],
      effect: (s) => {
        tickIsland(s, 2, true)
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: -6 })
        addTension(s, 2)
        return 'Todas as pessoas vigiaram a praia por 2 horas (-6 de energia cada, tensão +2). O estoque ficou intacto.'
      },
    },
    {
      id: 'revezar',
      label: 'Revezar: duas pessoas vigiam enquanto as outras dormem, e trocam depois de 1 hora',
      marks: [
        fact('justica', 'Duas pessoas vigiaram a cada hora e todas dormiram um pouco.'),
        fact('consequencias', 'O estoque perdeu poucas rações e a energia subiu pouco.'),
      ],
      effect: (s) => {
        const lost = Math.min(s.supplies.food, 2)
        s.supplies.food -= lost
        tickIsland(s, 2, true)
        for (const c of capableCrew(s)) adjust(s, c.id, { energy: 4 })
        return `Revezaram a vigia e o sono por 2 horas (+4 de energia cada). ${lost ? `Os macacos levaram ${pRa(lost)}.` : 'Os macacos rondaram o estoque, sem ração para levar.'}`
      },
    },
  ],
}

EXTRA_OPPS.push(X_NASCENTE, X_NAUFRAGIO, X_SINO, X_SOMBRA, X_NINHOS, X_MACACOS)
Object.assign(EXTRA_PRESSURE, { 'oasis-nascente': 'alta', 'recifes-casco': 'alta', 'nevoa-sino': 'moderada', 'deserta-sombra': 'alta', 'albatroz-ninhos': 'moderada', 'primatas-macacos': 'alta' })
Object.assign(EXTRA_PREVIEWS, {
  'oasis-nascente:potes': () => 'Os seis potes são esvaziados e a água vai para o barco (+8 porções). Os potes ficam vazios. Leva 1 hora.',
  'oasis-nascente:nascente': () => 'O estoque é enchido direto na nascente (+6 porções) e os potes ficam intactos. Leva 2 horas.',
  'oasis-nascente:madeira': (s: GameState) => `Você deixa 2 madeiras (estoque ${s.supplies.wood}) e leva a água de três potes (+4 porções). Leva 1 hora.`,
  'oasis-nascente:beber': () => 'Cada pessoa bebe à vontade. O estoque não muda. Leva 1 hora.',
  'recifes-casco:desmontar': () => 'A tripulação sobe a bordo e leva as caixas e a madeira. A subida leva 2 horas.',
  'recifes-casco:chamar': () => 'A tripulação chama da praia e espera 1 hora por uma resposta.',
  'recifes-casco:praia': () => 'A tripulação recolhe a madeira solta na praia durante 1 hora.',
  'recifes-casco:seguir': () => 'A tripulação não se aproxima do barco. O estoque segue como está.',
  'nevoa-sino:seguir-som': () => 'Você escolhe duas pessoas para seguir o som por 2 horas. Na névoa, quem anda não vê a mais de vinte passos.',
  'nevoa-sino:orvalho': (s: GameState) => `Uma vela é estendida na praia por 3 horas para juntar orvalho e gasta 1 madeira (estoque ${s.supplies.wood}).`,
  'nevoa-sino:tocar': () => 'A tripulação bate uma tábua em resposta ao sino e espera 1 hora na praia.',
  'nevoa-sino:ficar': () => 'A tripulação segue nas tarefas e não responde ao sino.',
  'deserta-sombra:escolher': () => 'Você escolhe três pessoas, que repousam na sombra por 1 hora (+14 de energia cada). As outras duas ficam no sol (-4 de energia e -4 de hidratação cada).',
  'deserta-sombra:revezar': () => 'Todas as pessoas revezam a sombra, meia hora para cada. Leva 1 hora e cada pessoa recebe +6 de energia.',
  'deserta-sombra:cavar': () => 'Todas as pessoas cavam sob a rocha por 2 horas (-5 de energia e -4 de hidratação cada). A sombra passa a caber toda a tripulação e conta como abrigo.',
  'albatroz-ninhos:todos': () => 'A tripulação recolhe os ovos de todos os ninhos da praia (+10 rações). A coleta leva 2 horas.',
  'albatroz-ninhos:um': () => 'A tripulação recolhe um ovo só dos ninhos do meio da praia (+5 rações). A coleta leva 1 hora.',
  'albatroz-ninhos:pescar': () => 'A tripulação pesca no raso, longe dos ninhos (+4 rações). A pesca leva 2 horas.',
  'albatroz-ninhos:seguir': () => 'A tripulação não pega nada e segue nas tarefas. O estoque não muda.',
  'primatas-macacos:dormir': () => 'Todas as pessoas dormem 2 horas (+14 de energia cada). Os macacos levam até 6 rações do estoque.',
  'primatas-macacos:vigiar': () => 'Todas as pessoas vigiam a praia por 2 horas (-6 de energia cada). O estoque fica intacto.',
  'primatas-macacos:revezar': () => 'Duas pessoas vigiam enquanto as outras dormem, e trocam depois de 1 hora (+4 de energia cada). Os macacos levam até 2 rações.',
  'deserta-sombra:sol': () => 'A sombra fica livre. A tripulação segue nas tarefas no sol (-3 de hidratação cada).',
})
