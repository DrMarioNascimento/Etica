import { pl } from './plural'
import { OPPORTUNITIES, voteRule } from './opportunities'
import { stormForecast, tideAt } from './rules'
import type { GameState } from './types'
import { routeLengths, isFinalCrossing } from './rules'

import { EXTRA_PREVIEWS } from './opportunities-extra'

/**
 * Prévias de opção: o que o motor executa e o que consome (tempo, estoque, quem participa).
 * Não anunciam ganhos, alívios ou resultados futuros, e têm o mesmo formato em todas as opções.
 * Regras: docs/BASE_ETICA_E_ESCRITA.md.
 */
type Preview = (s: GameState) => string

const water = (s: GameState) => s.supplies.water
const food = (s: GameState) => s.supplies.food
const hh = (hour: number) => `${String(6 + hour).padStart(2, '0')}:00`
const vote =
  (oppId: string): Preview =>
  (s) =>
    voteRule(OPPORTUNITIES[oppId], s)

const PREVIEWS: Record<string, Preview> = {
  ...EXTRA_PREVIEWS,
  'i1-combinado:manter': () => 'Sasha e Haru cortam madeira ao mesmo tempo. Noor faz a trilha depois, sem companhia.',
  'i1-combinado:ajudar': () => 'Sasha acompanha Noor na trilha agora. Haru corta madeira sem ajuda.',
  'i1-combinado:reunir': () =>
    'Sasha, Haru e Noor conversam por 1 hora. O relógio da maré avança 1 hora. Depois seguem o plano refeito.',

  'i2-pausa:repouso': () => 'A pessoa sai do posto durante o intervalo. As tarefas dos demais continuam.',
  'i2-pausa:mais-uma': () => 'A pessoa trabalha na coleta. O relógio da maré avança uma hora.',
  'i2-pausa:conversar': () => 'A pessoa e o comando interrompem suas tarefas por uma hora.',

  'i3-racoes:fragil': () => 'Escolha quem recebe. Saem duas porções do estoque.',
  'i3-racoes:igual': () => 'A distribuição segue a ordem da tripulação enquanto houver rações.',
  'i3-racoes:produtivo': () => 'Escolha quem recebe. Saem três porções do estoque.',
  'i3-racoes:guardar': () => 'Nesta distribuição ninguém recebe uma porção.',

  'i4-mare:zarpar': (s) =>
    `Segue para a conferência de carga. Maré às ${hh(s.hour)}: ${tideAt(s.hour, s.leg, s).label.toLowerCase()}.`,
  'i4-mare:esperar': (s) =>
    `O relógio avança 1 hora, para ${hh(s.hour + 1)}. Maré então: ${tideAt(s.hour + 1, s.leg, s).label.toLowerCase()}.`,
  'i4-mare:votar': vote('i4-mare'),

  'i5-noite:vigia-uma': () => 'Uma pessoa permanece acordada. Você escolhe quem vigia.',
  'i5-noite:revezar': () => 'Duas pessoas ficam de vigia em turnos. Você escolhe a dupla.',
  'i5-noite:abrigo-vigia': () => 'São necessárias duas madeiras. Você escolhe quem vigia.',
  'i5-noite:abrigo-noite': () => 'São necessárias duas madeiras. A noite fica sem vigia.',
  'i5-noite:todos-dormem': () => 'O estoque permanece na praia. A noite fica sem vigia.',

  'm1-motim:votar-manter': (s) =>
    `Seu voto é por manter. A votação usa 1 hora (${s.phase === 'crossing' ? 'o barco segue à deriva' : 'o relógio da ilha corre'}). Trocar exige 3 votos de 5.`,
  'm1-motim:votar-trocar': (s) =>
    `Seu voto é por passar o comando e conta como um dos 3 necessários. A votação usa 1 hora (${s.phase === 'crossing' ? 'o barco segue à deriva' : 'o relógio da ilha corre'}).`,
  'm1-motim:conversar': () =>
    'Usa 1 hora antes de votar. Depois da conversa, a votação acontece com o que cada pessoa pensar então. O seu voto conta por manter.',

  't1-rota:recifes': (s) =>
    `10 unidades. Recifes possíveis a leste (notas na carta: ${s.clues.length}). Casco: ${s.hull}.`,
  't1-rota:externa': (s) => `12 unidades. Mar grosso possível nas horas 3 e 4. Casco: ${s.hull}.`,
  't1-rota:votar': vote('t1-rota'),

  't2-fissura:remo-segue': () => 'A vedação usa uma madeira. A equipe mantém os postos atuais.',
  't2-fissura:trocar': () => 'A vedação usa uma madeira. Escolha quem assume o remo, com meia hora de adaptação.',
  't2-fissura:reduzir': () => 'A vedação usa uma madeira. Provisões ajuda a retirar a água, com gasto de 4 de energia.',
  't2-fissura:remo-segue-esgotar': () => 'A equipe mantém os postos. O Casco retira água na próxima hora, sem usar madeira.',
  't2-fissura:trocar-esgotar': () => 'Escolha quem assume o remo, com meia hora de adaptação. O Casco retira água na próxima hora.',
  't2-fissura:reduzir-esgotar': () => 'Provisões ajuda agora, com gasto de 4 de energia. O Casco retira água na próxima hora.',

  't3-agua:remador': () => 'Sai uma porção do estoque. Quem rema continua no posto.',
  't3-agua:tres': () => 'Saem três porções do estoque. Você escolhe quem recebe.',
  't3-agua:guardar': () => 'O estoque permanece a bordo. Os postos continuam como estão.',
  't3-agua:pausa': () => 'Sai uma porção do estoque. Só quem está em Provisões e cuidado precisa permanecer no posto.',

  't4-vela:uma': () => 'Sai uma porção do estoque. A manobra interrompe o avanço do barco.',
  't4-vela:dar': () => 'Saem duas porções do estoque. A manobra interrompe o avanço do barco.',
  't4-vela:trocar': () => 'Sai uma porção do estoque. O barco fica parado durante a conversa.',
  't4-vela:seguir': () => 'A tripulação mantém a marcha e a água fica a bordo.',

  'c1-capitao:votar-troca': vote('c1-capitao'),
  'c2-quem:votar-quem': vote('c2-quem'),
  'c3-segundo-turno:votar-final': vote('c3-segundo-turno'),

  'f1-paiol:tudo': () => 'O cadeado é forçado e todo o conteúdo (6 águas, 6 rações, 4 madeiras) vai para o barco. O paiol fica vazio. Leva 2 horas.',
  'f1-paiol:metade': () =>
    'O cadeado é aberto. Metade do conteúdo (3 águas, 3 rações, 2 madeiras) vai para o barco e fica um bilhete com o nome de vocês. Leva 1 hora.',
  'f1-paiol:procurar': () => 'A tripulação procura pela ilha por 2 horas. O paiol continua fechado enquanto isso.',
  'f1-paiol:deixar': (s) => `O paiol continua fechado. O estoque segue em ${pl(water(s), 'água', 'águas')} e ${pl(food(s), 'ração', 'rações')}.`,

  'f2-subida:voluntaria': () => 'Noor sobe ao farol sem companhia e gasta 14 de energia.',
  'f2-subida:disposta': () => 'Você escolhe quem assume a subida. O esforço custa 14 de energia.',
  'f2-subida:revezar': () => 'A subida leva uma hora. O esforço custa 7 de energia por pessoa.',

  't5-rota:canal': (s) => `${routeLengths(s).canal} unidades. Corrente na hora 3 e sem espaço para virar. ${isFinalCrossing(s) ? stormForecast(s) : 'Céu firme neste trecho.'} Casco: ${s.hull}.`,
  't5-rota:aberta': (s) =>
    `${routeLengths(s).aberta} unidades. Passa mais perto da costa, com espaço para virar. Mar grosso possível nas horas 4 e 5. ${isFinalCrossing(s) ? stormForecast(s) : 'Céu firme neste trecho.'} Casco: ${s.hull}.`,
  't5-rota:votar': vote('t5-rota'),

  't6-tempestade:cortar-vela': () => 'A vela é cortada. A tripulação interrompe o avanço até a frente passar.',
  't6-tempestade:esgotar-todos': () => 'Uma pessoa assume o rumo. Cada pessoa na retirada de água gasta 8 de energia.',
  't6-tempestade:forcar': () => 'O barco segue contra a frente. Quem rema gasta 10 de energia.',
}

/** As cenas da segunda ilha reutilizam as da primeira com outro id (i4b-mare, t2b-fissura...). */
const baseId = (id: string) => id.replace(/^([a-z]\d)b-/, '$1-')

export function previewFor(oppId: string, optionId: string, s: GameState): string | null {
  const fn = PREVIEWS[`${baseId(oppId)}:${optionId}`]
  return fn ? fn(s) : null
}
