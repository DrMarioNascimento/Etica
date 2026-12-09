import { CHARS, TASKS } from '../engine/data'
import { CAPACITY, cargoWeight, clockLabel, currentAt, CURRENT_LABEL, islandOf, stormClue, startOf, stopOf, tideAt } from '../engine/rules'
import { canAssign, addDiary, stageOf, whenLabel } from '../engine/sim'
import { verCasco, verEstoque, verRumo } from '../engine/visao'
import type { CharId, GameState, Post, StageId, TaskId } from '../engine/types'

export type LeituraTurno = 0 | 1
export interface NotaTurno {
  janela: string
  autor: CharId
  posto: Post
  local: string
  titulo: string
  fato: string
  opcao: LeituraTurno
  tarefa: TaskId | null
  retorno: string | null
  lida?: boolean
  querOutra?: boolean
  primeira?: string
}
export interface RegistroComando {
  capo: CharId
  stop: number
  etapa: StageId
  hora: string
  sinal: NotaTurno
  resposta: string
  ordem: boolean
}
export function registrosDoComando(s: GameState, eu: CharId, atual = false) {
  if(s.mode!=='grupo'||(atual&&eu!==s.captain))return []
  return (s.registrosComando ?? []).filter(r=>r.capo===eu && (!atual || r.stop===stopOf(s) && r.etapa===s.summaryStage))
}
function guardaComando(s: GameState, capo: CharId, sinal: NotaTurno, resposta: string, ordem=false) {
  const etapa=stageOf(s), stop=stopOf(s)
  const registros=s.registrosComando??[]
  const antiga=registros.find(r=>r.stop===stop&&r.etapa===etapa&&r.capo===capo)
  // Preserva uma ordem, se dada; uma leitura posterior não apaga a decisão executada.
  if(antiga?.ordem&&!ordem)return
  s.registrosComando=[...registros.filter(r=>r!==antiga),{capo,stop,etapa,hora:whenLabel(s),sinal,resposta,ordem}].slice(-24)
}
export type AcaoRodada = { type: 'SONDAR_RODADA'; janela: string; opcao: LeituraTurno } |
  { type: 'RECOLHER_RODADA'; janela: string } |
  { type: 'ACOLHER_TAREFA'; janela: string; autor: CharId } |
  { type: 'CONSIDERAR_SINAL' | 'PEDIR_OUTRA_LEITURA'; janela: string; autor: CharId }

export interface PistaTurno { titulo: string; fato: string; tarefa: TaskId | null }
const pista = (titulo: string, fato: string, tarefa: TaskId | null = null): PistaTurno => ({ titulo, fato, tarefa })
const active = (s: GameState) => s.mode === 'grupo' && ['island','boarding','crossing'].includes(s.phase)
const janelas = (s: GameState) => [stopOf(s),s.phase,s.hour,s.crossing?.hourIdx ?? '-',s.opportunity?.id ?? '-',s.opportunity?.step ?? '-'].join(':')
const lugar = (s: GameState) => s.phase==='crossing'?'Na travessia':s.leg===1?startOf(s).name:islandOf(s).name
export function quadroRodada(s: GameState, id: CharId) {
  const c = s.crew[id]
  if (!active(s) || !c || id===s.captain || (s.humans && !s.humans.includes(id))) return null
  const tryTask=(t: TaskId): TaskId|null=> !c.incapacitated&&s.phase==='island'&&!s.opportunity&&canAssign(s,id,t).ok?t:null
  const nomeDaTarefa = c.task ? TASKS[c.task.taskId].label : 'nenhuma tarefa em andamento'
  const proximaMare = 'Agora: '+tideAt(s.hour,s.leg,s).label+'. Às '+clockLabel(s.hour+1)+': '+tideAt(s.hour+1,s.leg,s).label.toLowerCase()+'.'
  const casco = verCasco(s,id)
  const rumo = verRumo(s,id)
  const estoque = verEstoque(s,id)
  const cMar=s.crossing
  let pergunta: string, pistas: [PistaTurno,PistaTurno]
  if (c.post==='navegacao') {
    pergunta=s.phase==='crossing'?'Qual sinal vale levar ao comando nesta hora?':'Qual informação falta para definir a hora de sair?'
    pistas=[
      pista(s.phase==='crossing'?'Consultar a carta':'Conferir a maré',rumo&&s.phase==='crossing'&&cMar?.route ? 'A carta indica corrente '+CURRENT_LABEL[currentAt(cMar.route,cMar.hourIdx+1)]+'.' : proximaMare,tryTask('observe')),
      pista('Observar o horizonte', stormClue(s),tryTask('rest')),
    ]
  } else if(c.post==='provisoes') {
    pergunta=s.phase==='crossing'?'O que precisa entrar na próxima conversa sobre a distribuição?':'O que muda a preparação entre sair agora e passar mais uma hora aqui?'
    pistas=[
      pista('Conferir a água', estoque?`Há ${s.supplies.water} porções de água. Você está com hidratação ${Math.round(c.hydration)}.`:'Você observou o ponto de água.',tryTask('water-near')),
      pista('Conferir as rações', estoque?`Há ${s.supplies.food} rações. Você está com reserva alimentar ${Math.round(c.food)}.`:'Você observou a reserva de alimentos.',tryTask('food-near')??tryTask('fish'))
    ]
  } else if (c.post==='casco') {
    pergunta=s.phase==='crossing'?'Qual leitura ajuda a separar o estado do barco do que entrou nesta hora?':'O que vale observar antes de comprometer a madeira ou o tempo?'
    pistas=[
      pista('Examinar as tábuas', casco?`A integridade do casco está em ${Math.round(s.hull)} de 100.`:'As tábuas podem ser inspecionadas por quem está no casco.',tryTask('repair')??tryTask('wood-fallen')),
      pista(s.phase==='crossing'?'Conferir a água no barco':'Verificar a beira da ilha', s.phase==='crossing'&&casco?`Há ${Math.round(cMar?.water??0)} de água no barco.`:proximaMare,tryTask('wood-near'))
    ]
  } else {
    pergunta=s.phase==='crossing'?'Qual sinal muda a conversa sobre o esforço no próximo trecho?':'Qual sinal você quer levar à conversa antes da travessia?'
    pistas=[
      pista('Conferir o próprio fôlego',`Sua energia está em ${Math.round(c.energy)}. Na sua ficha: ${nomeDaTarefa}.`,tryTask('rest')),
      pista(s.phase==='crossing'?'Conferir o posto de remo':'Examinar os preparativos',cMar?.janela?`A rodada registra ${cMar.janela.terminou.length} entregas de remada até aqui.`:'A parte do trajeto em que a maré muda: '+proximaMare,tryTask('observe')??tryTask('wood-near'))
    ]
  }
  if(s.phase==='boarding'&&estoque) pistas[1]={...pistas[1],fato:pistas[1].fato+` O peso marcado na carga é ${cargoWeight(s.load)} de ${CAPACITY}.`}
  return { janela:janelas(s), pergunta, pistas, local:lugar(s) }
}
export const notasDaRodada=(s: GameState) => Object.values(s.notasRodada ?? {}).filter(n=>n.janela===janelas(s))
export function ultimaContribuicao(s: GameState,id: CharId) { return s.notasRodada?.[id] ?? null }
export function resolverRodada(state: GameState, eu: CharId, acao: AcaoRodada, assign: (s: GameState,id:CharId,t:TaskId)=>GameState): {estado:GameState;ok:boolean;motivo?:string} {
  const fail = (motivo: string) => ({ estado:state, ok:false, motivo })
  if(!active(state)||!state.humans?.includes(eu)||acao.janela!==janelas(state)) return fail('Esta rodada já mudou.')
  const s = structuredClone(state)
  const current = s.notasRodada?.[eu]
  if(acao.type==='SONDAR_RODADA'){
    const q=quadroRodada(s,eu)
    if(!q || (acao.opcao!==0&&acao.opcao!==1)) return fail('Esta leitura não pertence ao seu posto.')
    if(current?.janela===acao.janela&&current.retorno) return fail('O comando já usou esta proposta.')
    const p=q.pistas[acao.opcao]
    if(current?.janela===acao.janela&&current.opcao===acao.opcao) return {ok:true,estado:state}
    const primeira=current?.janela===q.janela&&current.querOutra?current.fato:undefined
    s.notasRodada={...s.notasRodada,[eu]:{janela:q.janela,autor:eu,posto:s.crew[eu].post,local:q.local,titulo:p.titulo,fato:p.fato,opcao:acao.opcao,tarefa:p.tarefa,retorno:null,...(primeira?{primeira}: {})}}
    return {ok:true,estado:s}
  }
  if(acao.type==='RECOLHER_RODADA'){
    if(!current || current.janela!==acao.janela || current.retorno) return fail('Não há uma proposta aberta para recolher.')
    // Mantém o envio retirado fora da síntese e dos sinais ativos.
    s.notasRodada={...s.notasRodada,[eu]:{...current,janela:'recolhida:'+current.janela}}
    return {ok:true,estado:s}
  }
  if(acao.type==='CONSIDERAR_SINAL'||acao.type==='PEDIR_OUTRA_LEITURA'){
    const n=s.notasRodada?.[acao.autor]
    if(eu!==s.captain||!n||!s.humans?.includes(n.autor)||n.janela!==acao.janela||n.retorno)
      return fail('Este sinal não está aberto.')
    if(acao.type==='PEDIR_OUTRA_LEITURA'){
      if(n.querOutra||n.primeira||!quadroRodada(s,n.autor))return fail('Uma outra leitura já foi pedida para este sinal.')
      s.notasRodada={...s.notasRodada,[n.autor]:{...n,querOutra:true}}
      return {ok:true,estado:s}
    }
    if(n.lida)return fail('A leitura já foi registrada.')
    const resposta=n.primeira?'O comando registrou a segunda leitura, sem dar ordem neste momento.':'O comando registrou a leitura, sem dar ordem neste momento.'
    s.notasRodada={...s.notasRodada,[n.autor]:{...n,lida:true}}
    guardaComando(s,eu,n,resposta)
    return {ok:true,estado:s}
  }
  if(acao.type==='ACOLHER_TAREFA'){
    const n=s.notasRodada?.[acao.autor]
    if(eu!==s.captain||!n||!s.humans?.includes(n.autor)||n.janela!==acao.janela||!n.tarefa||n.retorno||s.phase!=='island'||s.opportunity||!canAssign(s,n.autor,n.tarefa).ok)
      return fail('Esta tarefa já não pode ser iniciada.')
    const result=assign(s,n.autor,n.tarefa)
    if(result.crew[n.autor].task?.taskId!==n.tarefa) return fail('Esta tarefa não foi iniciada.')
    const retorno=`${CHARS[n.autor].name} começou: ${TASKS[n.tarefa].label}.`
    result.notasRodada={...result.notasRodada,[n.autor]:{...n,retorno}}
    guardaComando(result,eu,n,retorno,true)
    addDiary(result,'ordem',retorno,undefined,undefined,{quem:eu,leitores:[eu,n.autor]})
    return {ok:true,estado:result}
  }
  return fail('Escolha inválida.')
}
