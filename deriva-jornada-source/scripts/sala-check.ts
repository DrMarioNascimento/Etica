/**
 * Checagem da partida da tripulação sem navegador. Uso: npx tsx scripts/sala-check.ts [pessoas] [pontos]
 * Monta uma sala, forma o barco, elege o capitão e joga a viagem inteira só com ações de pessoas
 * (cada uma pelo próprio id), conferindo o que cada pessoa pode e não pode fazer.
 */
import { CHAR_ORDER } from '../lib/engine/data'
import { OPPORTUNITIES } from '../lib/engine/opportunities'
import { entrar, novaSala, sortear, tirarDaPartida, voltarParaPartida } from '../lib/sala/lobby'
import { cargoRequests } from '../lib/engine/sim'
import { frasesDeAviso } from '../lib/engine/funcoes'
import { visaoDe, abrirEleicao, aplicarAcao, eleicaoAberta, iniciarPartida, repetirVotacao, sincronizar } from '../lib/sala/partida'

const n = Number(process.argv[2]) || 5
const pontos = (Number(process.argv[3]) as 3 | 4 | 5) || 4

let l = novaSala('TESTE')
for (let i = 1; i <= n; i++) l = entrar(l, `Pessoa ${i}`, false).lobby
l = { ...l, tamanho: n, pontos, semente: 12345 }
l = sortear(l)
const p = iniciarPartida(l)
const b = p.barcos[1]
const ids = Object.keys(b.quem)
const falhas: string[] = []
const espera = (cond: boolean, msg: string) => {
  if (!cond) falhas.push(msg)
}

// 0. a votação só abre depois que todos acharam o barco
espera(!aplicarAcao(p, 1, ids[0], { tipo: 'ELEICAO', voto: b.quem[ids[0]] }).ok, 'votou antes de todos acharem o barco')
ids.forEach((id) => aplicarAcao(p, 1, id, { tipo: 'ACHEI' }))

// 1. eleição: voto fora da lista é recusado; todos votam; empate é sorteado
espera(!aplicarAcao(p, 1, ids[0], { tipo: 'ELEICAO', voto: 'zzz' }).ok, 'voto em nome que não concorre foi aceito')
espera(b.estado.phase === 'captain', 'a partida deveria começar na eleição')
ids.forEach((id, i) => aplicarAcao(p, 1, id, { tipo: 'ELEICAO', voto: b.quem[ids[i % ids.length]] }))
espera(b.estado.phase === 'island', 'depois da eleição a fase deveria ser ilha')
const cap = b.estado.captain!
const capId = ids.find((id) => b.quem[id] === cap)!
const outro = ids.find((id) => id !== capId)!
console.log(`eleição: ${cap} (sorteio: ${b.eleicao?.resultado?.sorteio})`)

// 2. permissões
espera(!aplicarAcao(p, 1, outro, { type: 'ADVANCE' }).ok, 'quem não é capitão avançou a hora')
espera(!aplicarAcao(p, 1, outro, { type: 'PICK_CAPTAIN', id: 'naira' }).ok, 'PICK_CAPTAIN passou pela rede')
espera(!aplicarAcao(p, 1, outro, { type: 'NEW_GAME' }).ok, 'NEW_GAME passou pela rede')
espera(aplicarAcao(p, 1, capId, { type: 'ADVANCE' }).ok, 'o capitão não conseguiu avançar')

// 3. viagem completa: o capitão conduz; todos votam no celular; quem tem função decide a própria
let passos = 0
let testouSaida = false
let testouMotim = false
let testouPedido = false
let testouMar = false
let vistoDesvio = false
const MAX = 6000
const humanos = Object.values(b.quem)
while (b.estado.phase !== 'ending' && passos++ < MAX) {
  const s = b.estado
  const capAgora = ids.find((id) => b.quem[id] === s.captain)!
  if (s.opportunity) {
    const op = s.opportunity
    const def = OPPORTUNITIES[op.id]
    if (op.step === 'choose') {
      const opts = def.options.filter((o) => !o.available || o.available(s))
      const pick = opts[0]
      const exclude = pick.needs?.exclude?.(s) ?? []
      const targets = pick.needs ? CHAR_ORDER.filter((x) => !exclude.includes(x)).slice(0, pick.needs.count) : undefined
      const r = aplicarAcao(p, 1, capAgora, { type: 'CHOOSE', optionId: pick.id, targets })
      espera(r.ok, `CHOOSE recusado em ${op.id}: ${r.motivo}`)
    } else if (op.vote && !op.vote.winner && !testouSaida && ids.length >= 4) {
      // votação de cena aberta: o capitão vota e todas as outras pessoas saem; a votação deve fechar com quem ficou
      testouSaida = true
      aplicarAcao(p, 1, capAgora, { type: 'CAST_VOTE', choice: op.vote.choices[0].id })
      let lx = l
      for (const id of ids.filter((x) => x !== capAgora)) lx = tirarDaPartida(lx, id)
      sincronizar(p, lx)
      espera(!!b.estado.opportunity?.vote?.winner, 'votação não fechou quando saíram as pessoas que faltavam votar')
      for (const id of ids) lx = voltarParaPartida(lx, id)
      sincronizar(p, lx)
      espera(b.estado.humans?.length === Math.min(n, 5), 'humans não voltou depois da saída')
    } else if (op.vote && !op.vote.winner) {
      const faltam = ids.filter((id) => !(b.quem[id] in (op.vote!.ballots ?? {})))
      const id = faltam[0]
      if (!id) {
        falhas.push(`voto travado em ${op.id}`)
        break
      }
      const escolha = op.vote.choices[passos % op.vote.choices.length].id
      const r = aplicarAcao(p, 1, id, { type: 'CAST_VOTE', choice: escolha })
      espera(r.ok, `CAST_VOTE recusado: ${r.motivo}`)
    } else {
      aplicarAcao(p, 1, capAgora, { type: 'RESOLVE_VOTE' })
    }
    continue
  }
  if (s.phase === 'island' && !testouMotim && s.hour >= 2 && ids.length >= 4) {
    testouMotim = true
    const quemAbre = ids.find((id) => b.quem[id] !== s.captain)!
    espera(!aplicarAcao(p, 1, capAgora, { type: 'OPEN_MUTINY' }).ok, 'capitão abriu votação sobre o próprio comando')
    espera(aplicarAcao(p, 1, quemAbre, { type: 'OPEN_MUTINY' }).ok, 'pessoa não abriu votação sobre o comando')
    espera(b.estado.opportunity?.step === 'vote' && b.estado.opportunity.id === 'c1-capitao', 'votação sobre o comando não abriu')
    const antes = JSON.stringify(b.estado.mutinyOpened)
    aplicarAcao(p, 1, quemAbre, { type: 'OPEN_MUTINY' })
    espera(JSON.stringify(b.estado.mutinyOpened) === antes, 'a mesma pessoa abriu duas vezes no mesmo trecho')
    continue
  }
  if (s.phase === 'island') {
    if (s.hour >= 5) {
      aplicarAcao(p, 1, capAgora, { type: 'PREPARE_DEPARTURE' })
      continue
    }
    for (const c of CHAR_ORDER) if (!s.crew[c].task) aplicarAcao(p, 1, capAgora, { type: 'ASSIGN', id: c, task: 'wood-near' })
    // a hora na ilha só passa quando quem trabalha de fato toca "Terminei" (ou o capitão força)
    if (ids.length >= 3 && s.hour === 0) {
      aplicarAcao(p, 1, capAgora, { type: 'ADVANCE' })
      espera(b.estado.hour === 0, 'a hora da ilha passou sem ninguém ter feito a tarefa')
    }
    for (const id of ids) if (b.estado.crew[b.quem[id]].task) aplicarAcao(p, 1, id, { type: 'TAREFA', nota: 0.8 })
    aplicarAcao(p, 1, capAgora, { type: 'ADVANCE' })
  } else if (s.phase === 'boarding') {
    if (!testouPedido) {
      testouPedido = true
      let achou = 0
      for (const id of ids) {
        const c = b.quem[id]
        if (c === s.captain) continue
        const r = cargoRequests(s).find((x) => x.who === c)
        if (!r) continue
        achou++
        const outra = (['remo', 'navegacao', 'casco', 'provisoes'] as const).find((f) => f !== r.fn)!
        espera(!aplicarAcao(p, 1, id, { type: 'SET_REQUEST', fn: outra, load: { water: 1, food: 1, wood: 0 } }).ok, 'pedido de outra função foi aceito')
        espera(aplicarAcao(p, 1, id, { type: 'SET_REQUEST', fn: r.fn, load: { water: 2, food: 3, wood: 1 } }).ok, 'pedido próprio recusado')
        const depois = cargoRequests(b.estado).find((x) => x.who === c)!
        espera(depois.load.water === Math.min(2, s.supplies.water) && depois.load.food === Math.min(3, s.supplies.food), 'pedido não ficou registrado')
      }
      espera(achou > 0, 'ninguém tinha função no embarque')
      espera(!aplicarAcao(p, 1, capAgora, { type: 'SET_REQUEST', fn: 'remo', load: { water: 9, food: 9, wood: 9 } }).ok, 'capitão fez pedido de função')
    }
    for (const k of ['water', 'food', 'wood'] as const)
      aplicarAcao(p, 1, capAgora, { type: 'SET_LOAD', kind: k, value: k === 'wood' ? 2 : 8 })
    aplicarAcao(p, 1, capAgora, { type: 'DEPART' })
  } else if (s.phase === 'summary') aplicarAcao(p, 1, capAgora, { type: 'CONTINUE' })
  else if (s.phase === 'crossing') {
    // quem ocupa o Remo escolhe o ritmo no próprio celular; quem ocupa o Casco, a ação
    for (const id of ids) {
      const c = b.quem[id]
      if (c === s.captain) continue
      const post = s.crew[c].post
      if (post === 'remo') espera(aplicarAcao(p, 1, id, { type: 'SET_RHYTHM', rhythm: 'constante' }).ok || !!s.crew[c].incapacitated, 'Remo não conseguiu escolher o ritmo')
      if (post === 'casco') { const r = aplicarAcao(p, 1, id, { type: 'SET_FN', patch: { cascoAction: 'vedar' } }); espera(r.ok || !!s.crew[c].incapacitated, 'Casco não conseguiu escolher: ' + r.motivo) }
      // escolha de outra função tem que ser recusada
      if (post === 'casco' || post === 'remo') espera(!aplicarAcao(p, 1, id, { type: 'SET_FN', patch: { navFocus: 'luneta' } }).ok, 'Remo e casco mexeu no foco da Navegação')
    }
    if (!testouMar && ids.length >= 5 && s.crossing) {
      testouMar = true
      const de = (post: string) => ids.find((id) => b.estado.crew[b.quem[id]].post === post)!
      const remo = de('remo')
      const casco = de('casco')
      const nav = de('navegacao')
      const prov = de('provisoes')
      espera(!aplicarAcao(p, 1, remo, { type: 'AVISAR', frase: null, para: 'todos' }).ok, 'Remo mandou aviso da Navegação')
      espera(!aplicarAcao(p, 1, nav, { type: 'REMADAS', esq: 16 }).ok, 'Navegação mandou remadas')
      espera(!aplicarAcao(p, 1, remo, { type: 'ATENDER', id: 1, dar: true }).ok, 'Remo atendeu pedido de Provisões')
      espera(!aplicarAcao(p, 1, remo, { type: 'SEGURAR', ativo: true }).ok, 'quem não é capitão mandou segurar')
      espera(!aplicarAcao(p, 1, casco, { type: 'REMO_DIR', tipo: 'curta' }).ok === false, 'Casco não escolheu o remo da direita')
      // pedido de água: vai a Provisões e não aparece para o capitão
      espera(aplicarAcao(p, 1, remo, { type: 'PEDIR', tipo: 'agua' }).ok, 'pedido recusado')
      const ped = b.estado.crossing!.pedidos?.find((x) => x.de === b.quem[remo])
      espera(!!ped, 'pedido não foi registrado')
      const ent = b.estado.diary.filter((d) => d.kind === 'pedido').pop()
      espera(!!ent && !!ent.leitores && !ent.leitores.includes(b.estado.captain!), 'o pedido apareceu no diário do capitão')
      // o capitão manda segurar; Provisões dá mesmo assim: tensão no ar
      aplicarAcao(p, 1, capAgora, { type: 'SEGURAR', ativo: true })
      espera(!!b.estado.crossing!.segurar, 'segurar não ficou ligado')
      const antes = b.estado.diary.length
      if (ped) aplicarAcao(p, 1, prov, { type: 'ATENDER', id: ped.id, dar: true })
      espera(b.estado.diary.slice(antes).some((d) => /tensão no ar/.test(d.text)), 'dar depois do segurar não gerou tensão')
      // o capitão não tem mais botões soltos de dar água no mar
      const h0 = b.estado.supplies.water
      aplicarAcao(p, 1, capAgora, { type: 'SUPPLY', id: b.quem[remo], kind: 'water' })
      espera(b.estado.supplies.water === h0, 'o capitão deu água no mar, fora de Provisões')
      // aviso da Navegação: frase pronta, no diário de quem deve ler
      const f = frasesDeAviso(b.estado)[0]
      espera(aplicarAcao(p, 1, nav, { type: 'AVISAR', frase: f.id, para: 'capitao' }).ok, 'aviso recusado')
      const av = b.estado.diary.filter((d) => d.kind === 'aviso').pop()
      espera(!!av && av.leitores!.includes(b.estado.captain!) && !av.leitores!.includes(b.quem[remo]), 'o aviso ao capitão apareceu para quem não devia')
      // consertar: só um sai por vez, e o outro fica com os dois remos
      aplicarAcao(p, 1, casco, { type: 'CONSERTAR', ativo: true })
      espera(b.estado.crossing!.consertando === b.quem[casco], 'consertar não ligou')
      aplicarAcao(p, 1, remo, { type: 'CONSERTAR', ativo: true })
      espera(b.estado.crossing!.consertando === b.quem[casco], 'dois saíram do remo ao mesmo tempo')
      aplicarAcao(p, 1, casco, { type: 'SET_FN', patch: { cascoAction: 'esgotar' } })
      aplicarAcao(p, 1, capAgora, { type: 'ADVANCE' })
      espera(!!b.estado.crossing!.janela, 'Remar não abriu a janela de remadas')
      aplicarAcao(p, 1, remo, { type: 'REMADAS', esq: 16, dir: 16, regEsq: 0.9, regDir: 0.9, fim: true })
      espera(!!b.estado.crossing?.janela, 'a janela fechou sem quem conserta terminar')
      aplicarAcao(p, 1, casco, { type: 'REMADAS', bomba: 16, fim: true })
      espera(!b.estado.crossing || !b.estado.crossing.janela, 'a janela não fechou quando quem remava terminou')
      aplicarAcao(p, 1, casco, { type: 'CONSERTAR', ativo: false })
      espera(b.estado.crossing!.consertando == null, 'voltar ao remo não desligou o conserto')
      continue
    }
    aplicarAcao(p, 1, capAgora, { type: 'ADVANCE' })
    if (b.estado.crossing?.janela) {
      // cada remo toca no próprio passo; a Navegação só olha
      const lado = (id: string) => b.estado.crew[b.quem[id]].post
      for (const id of ids) {
        if (lado(id) !== 'remo' && lado(id) !== 'casco') continue
        const desigual = !vistoDesvio && lado(id) === 'casco'
        aplicarAcao(p, 1, id, { type: 'REMADAS', esq: 16, dir: desigual ? 10 : 16, regEsq: 0.8, regDir: 0.8, fim: true })
      }
      if (b.estado.crossing?.janela) aplicarAcao(p, 1, capAgora, { type: 'ADVANCE' })
      if (b.estado.crossing?.desvio) vistoDesvio = true
    }
  } else break
}

// 4. tirar quem comanda no meio da partida, repetir votação, recolocar
{
  const q = novaSala('T2')
  let l2 = q
  for (let i = 1; i <= 5; i++) l2 = entrar(l2, `P${i}`, false).lobby
  l2 = sortear({ ...l2, tamanho: 5, pontos: 4, semente: 99 })
  const p2 = iniciarPartida(l2)
  const b2 = p2.barcos[1]
  const ids2 = Object.keys(b2.quem)
  ids2.forEach((id) => aplicarAcao(p2, 1, id, { tipo: 'ACHEI' }))
  ids2.forEach((id, i) => aplicarAcao(p2, 1, id, { tipo: 'ELEICAO', voto: b2.quem[ids2[i % 5]] }))
  const cap2 = ids2.find((id) => b2.quem[id] === b2.estado.captain)!
  espera(b2.estado.phase === 'island', 'T2: não chegou à ilha')
  // tira o capitão: abre nova eleição entre os que sobram e pausa o jogo
  l2 = tirarDaPartida(l2, cap2)
  const mud = sincronizar(p2, l2)
  espera(mud.includes(1), 'T2: sincronizar não percebeu a saída')
  espera(eleicaoAberta(b2), 'T2: não abriu nova eleição ao tirar o capitão')
  espera(b2.estado.humans?.length === 4, 'T2: humans não encolheu')
  const resto = ids2.filter((id) => id !== cap2)
  espera(!aplicarAcao(p2, 1, resto[0], { type: 'ADVANCE' }).ok, 'T2: jogo não pausou durante a eleição')
  espera(!aplicarAcao(p2, 1, cap2, { tipo: 'ELEICAO', voto: b2.quem[resto[0]] }).ok, 'T2: pessoa fora votou')
  resto.forEach((id) => aplicarAcao(p2, 1, id, { tipo: 'ELEICAO', voto: b2.quem[resto[1]] }))
  espera(!eleicaoAberta(b2) && b2.estado.captain === b2.quem[resto[1]], 'T2: o novo capitão não assumiu')
  const novoCap = resto[1]
  espera(aplicarAcao(p2, 1, novoCap, { type: 'ADVANCE' }).ok, 'T2: novo capitão não consegue avançar')
  // volta a pessoa tirada
  l2 = voltarParaPartida(l2, cap2)
  sincronizar(p2, l2)
  espera(b2.estado.humans?.length === 5, 'T2: humans não voltou a 5')
  espera(!eleicaoAberta(b2), 'T2: voltar não deveria abrir eleição')
  // repetir eleição pedida pelo professor
  espera(abrirEleicao(p2, 1).ok && eleicaoAberta(b2), 'T2: nova votação do capitão não abriu')
  ids2.slice(0, 2).forEach((id) => aplicarAcao(p2, 1, id, { tipo: 'ELEICAO', voto: b2.quem[ids2[0]] }))
  espera(repetirVotacao(p2, 1).ok && Object.keys(b2.eleicao!.votos).length === 0, 'T2: repetir não zerou os votos')
  // votação de cena: sai quem faltava votar e a votação fecha com quem ficou
  ids2.forEach((id) => aplicarAcao(p2, 1, id, { tipo: 'ELEICAO', voto: b2.quem[ids2[2]] }))
  console.log('T2: capitão final', b2.estado.captain)
}

const fim = b.estado
console.log(fim.diary.filter((d) => /comando|Troca de/i.test(d.text)).map((d) => '  - ' + d.text.slice(0, 110)).join('\n'))
const donos = (fim.diary ?? []).filter((d) => d.kind === 'decisao' && /decide:/.test(d.text)).length
console.log(`fase final: ${fim.phase} em ${passos} passos | ponto ${fim.stop}/${fim.points} | decisões ${fim.decisions.length} | escolhas de função no diário: ${donos}`)
console.log(`tamanho do estado publicado: ${(JSON.stringify({ estado: fim, quem: b.quem }).length / 1024).toFixed(0)} KB`)
espera(fim.phase === 'ending', 'a viagem não chegou ao fim')
espera(humanos.length === Math.min(n, 5), 'quantidade de pessoas reais errada')
// Fechamento sem transmissão de anotações ou cédulas.
const comando = ids.find(id => b.quem[id] === b.estado.captain)
const tripulante = ids.find(id => id !== comando)
if (comando && tripulante) {
  const resumo = { type: 'SET_BOAT_SUMMARY', text: 'SÍNTESE-RESTRITA', version: 0 }
  espera(!aplicarAcao(p, 1, tripulante, resumo).ok, 'síntese aceita fora do comando')
  espera(!aplicarAcao(p, 1, comando, { type: 'SET_REFLECTION', text: 'pessoal' }).ok, 'anotação aceita pela rede')
  espera(aplicarAcao(p, 1, comando, resumo).ok, 'síntese do comando recusada')
  espera(!aplicarAcao(p, 1, comando, resumo).ok, 'edição desatualizada sobrescreveu o texto')
  const publico = visaoDe(b)
  espera(publico.versaoSintese === 1 && !JSON.stringify(publico).includes(resumo.text), 'síntese compartilhada no documento público')
  espera(b.estado.boatSummary?.text === resumo.text, 'texto perdido pelo professor')
  espera(publico.estado.decisions.every(d => !d.vote || (!d.vote.ballots.length && !d.vote.captainBallot)), 'registro nominal exposto')
} else falhas.push('fechamento sem duas pessoas para testar a síntese')
if (falhas.length) {
  console.log('FALHAS:\n- ' + [...new Set(falhas)].slice(0, 15).join('\n- '))
  process.exit(1)
}
console.log('OK')
