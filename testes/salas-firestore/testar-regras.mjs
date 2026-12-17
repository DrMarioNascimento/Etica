// Uso: node testar-regras.mjs [comite|deriva|vila] [caminho do firestore.rules]
// Node 22+, Java 21 e emulador Firestore local. Só há tráfego em loopback.
// Instale as dependências desta pasta isoladamente com npm install.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile, access } from 'node:fs/promises'
import { homedir } from 'node:os'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import { collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
  serverTimestamp, setLogLevel } from 'firebase/firestore'

const host = '127.0.0.1'
const jar = process.env.FIRESTORE_EMULATOR_JAR || homedir() + '/.cache/firebase/emulators/cloud-firestore-emulator-v1.19.8.jar'
await access(jar)
setLogLevel('silent')

async function testar(tipo, caminho) {
  if (!['comite','deriva','vila'].includes(tipo)) throw Error('Escolha comite, deriva ou vila.')
  const projectId = 'demo-etica-' + tipo
  const rules = await readFile(caminho, 'utf8')
  const s = createServer()
  s.listen(0, host)
  await once(s, 'listening')
  const { port } = s.address()
  s.close()
  await once(s, 'close')
  const proc = spawn('java', ['-XX:ActiveProcessorCount=2','-Xmx384m','-jar',jar,
    '--host',host,'--port',String(port),'--project_id',projectId,'--single_project_mode'])
  let mensagens = ''
  const recolher = b => { mensagens = (mensagens + b).slice(-8000) }
  proc.stdout.on('data', recolher)
  proc.stderr.on('data', recolher)
  let env, etapa = 'início do emulador', total = 0
  const teste = async (rotulo, promessa, permitido=true) => {
    etapa = rotulo
    await (permitido ? assertSucceeds(promessa) : assertFails(promessa))
    total++
  }
  try {
    for (let i=0; i<150; i++) {
      if (proc.exitCode != null) throw Error(mensagens)
      if (mensagens.includes('Dev App Server is now running') || mensagens.includes('API endpoint:')) break
      if (i === 149) throw Error('Não iniciou em 30 s. '+mensagens)
      await delay(200)
    }
    env = await initializeTestEnvironment({projectId,firestore:{host,port,rules}})
    const deriva = tipo === 'deriva'
    const base = deriva ? 'salasEtica' : 'salas'
    const config = deriva ? 'config/etica-mestres' : 'config/mestres'
    const casos = deriva ? 'casosEtica' : 'casos'
    const sala = base + '/A12BC'
    const p = (db, caminho) => doc(db, sala + '/' + caminho)
    const usuario = (uid, email, validado=true) => env.authenticatedContext(uid, email
      ? {email, email_verified:validado, firebase:{sign_in_provider:'google.com'}}
      : {firebase:{sign_in_provider:'anonymous'}}).firestore()
    const email = 'professor@example.invalid'
    const prof = usuario('prof',email)
    const outro = usuario('prof2','professor2@example.invalid')
    const aluno = usuario('a1'), colega = usuario('a2')
    const visitante = env.unauthenticatedContext().firestore()
    const naoConfirmado = usuario('pendente',email,false)
    const semAcesso = usuario('externo','externo@example.invalid')
    const dados = {dono:'prof',info:'{"liberada":true}',criadaEm:serverTimestamp()}
    await env.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore()
      await setDoc(doc(db,config), {emails:[email,'professor2@example.invalid']})
      if (deriva) await setDoc(doc(db,'config/mestres'),{emails:['lab@example.invalid']})
    })
    await teste('docente lê autorização',getDoc(doc(prof,config)))
    await teste('aluno não lê autorização',getDoc(doc(aluno,config)),false)
    await teste('configuração reservada ao console',updateDoc(doc(prof,config),{emails:[]}),false)
    await teste('docente abre sala',setDoc(doc(prof,sala),dados))
    await teste('código com tamanho inválido',setDoc(doc(prof,base+'/A1'),dados),false)
    for (const [uid,db] of [['externo',semAcesso],['pendente',naoConfirmado],['a1',aluno]]) {
      await teste('não abre sala: '+uid,setDoc(doc(db,base+'/B12CD'),{...dados,dono:uid}),false)
    }
    await teste('troca de proprietário recusada',updateDoc(doc(prof,sala),{dono:'prof2'}),false)
    await teste('outra conta docente não altera sala',updateDoc(doc(outro,sala),{info:'{}'}),false)
    await teste('atualizar estado da sala',updateDoc(doc(prof,sala),{info:'{"liberada":false}'}))
    await teste('entrada por código',getDoc(doc(aluno,sala)))
    await teste('sem login não abre sala',getDoc(doc(visitante,sala)),false)
    await teste('aluno não lista salas',getDocs(collection(aluno,base)),false)
    await teste('professor registra caso',setDoc(doc(prof,casos+'/c1'),{j:'{}',em:serverTimestamp()}))
    await teste('professor lista casos',getDocs(collection(prof,casos)))
    await teste('aluno não lê caso reservado',getDoc(doc(aluno,casos+'/c1')),false)
    await teste('dados privados do professor',setDoc(p(prof,'kv/estado'),{j:'{}',k:'estado'}))
    await teste('retomada pelo professor',getDocs(collection(prof,sala+'/kv')))
    await teste('aluno não lê memória',getDoc(p(aluno,'kv/estado')),false)
    await teste('outro docente não lê memória',getDoc(p(outro,'kv/estado')),false)
    const publica = tipo === 'comite' ? 'pub/telao' : 'pub/estado'
    await teste('publicar visão coletiva',setDoc(p(prof,publica),{j:'{}'}))
    await teste('telão autenticado',getDoc(p(colega,publica)))
    await teste('sem login não lê telão',getDoc(p(visitante,publica)),false)
    await teste('aluno não escreve no telão',setDoc(p(aluno,publica),{j:'{}'}),false)
    for (const categoria of ['visoes/a1','respostas/p1']) {
      await teste('espera por '+categoria,getDoc(p(aluno,categoria)))
      await teste('publicação de '+categoria,setDoc(p(prof,categoria),{uid:'a1',j:'{}'}))
      await teste('leitura própria '+categoria,getDoc(p(aluno,categoria)))
      await teste('colega não lê '+categoria,getDoc(p(colega,categoria)),false)
      await teste('aluno não altera '+categoria,updateDoc(p(aluno,categoria),{j:'{}'}),false)
    }
    const pedido = {uid:'a1',tipo:'entrar',j:'{"nome":"Aluno 1"}',em:serverTimestamp()}
    await teste('entrada na fila',setDoc(p(aluno,'pedidos/p1'),pedido))
    await teste('envio de ação',setDoc(p(aluno,'pedidos/p2'),{...pedido,tipo:'aluno',j:'{"a":{}}'}))
    await teste('fila privativa',getDocs(collection(prof,sala+'/pedidos')))
    await teste('aluno não lê fila',getDoc(p(aluno,'pedidos/p1')),false)
    await teste('pedido enviado não muda',updateDoc(p(aluno,'pedidos/p1'),{j:'{}'}),false)
    await teste('apagar pedido processado',deleteDoc(p(prof,'pedidos/p1')))
    for (const [rotulo,dado] of Object.entries({
      identidade:{uid:'a2'},tipo:{tipo:'docente'},campo:{extra:true},tamanho:{j:'a'.repeat(20000)},
      formato:{j:[]},tempo:{em:0}
    })) await teste('recusa de pedido fora do contrato: '+rotulo,setDoc(p(aluno,'pedidos/invalid'),{...pedido,...dado}),false)
    await teste('sala inexistente não recebe pedidos',setDoc(doc(aluno,base+'/ZZZZZ/pedidos/p2'),pedido),false)
    await teste('presença do telão',setDoc(p(colega,'presenca/telao'),{em:serverTimestamp()}))
    await teste('presença do aluno',setDoc(p(aluno,'presenca/a1'),{em:serverTimestamp()}))
    await teste('docente monitora conexão',getDoc(p(prof,'presenca/a1')))
    await teste('colega não monitora conexão',getDoc(p(colega,'presenca/a1')),false)
    if (deriva) {
      const lab = usuario('lab','lab@example.invalid')
      await teste('conta do Lab não cria sala de Ética',setDoc(doc(lab,base+'/LAB00'),{...dados,dono:'lab'}),false)
      await teste('conta da Ética não cria sala do Lab',setDoc(doc(prof,'salas/A12BC'),dados),false)
      await teste('uso paralelo do código no Lab',setDoc(doc(lab,'salas/A12BC'),{...dados,dono:'lab'}))
      await teste('memória de Ética separada do Lab',getDoc(p(lab,'kv/estado')),false)
      await teste('professor publica barco',setDoc(p(prof,'pub/barco1'),{j:'{}',em:serverTimestamp()}))
      await teste('participante autenticado lê publicação do barco',getDoc(p(aluno,'pub/barco1')))
    }
    await teste('encerramento reservado',deleteDoc(doc(aluno,sala)),false)
    await teste('docente encerra sala de teste',deleteDoc(doc(prof,sala)))
    console.log(tipo + ' • ' + total + ' verificações concluídas no emulador.')
  } catch (e) {
    console.error(tipo + ' • falha em ' + etapa)
    throw e
  } finally {
    try { if (env) await env.cleanup() }
    finally {
      if (proc.exitCode == null) {
        const fim = once(proc,'exit')
        proc.kill('SIGTERM')
        const timer = setTimeout(() => proc.kill('SIGKILL'),3000)
        try { await fim } finally { clearTimeout(timer) }
      }
    }
  }
}
const [tipo, arquivo] = process.argv.slice(2)
if (tipo) await testar(tipo, arquivo || tipo+'.rules')
else for (const nome of ['comite','deriva','vila']) await testar(nome, nome+'.rules')
