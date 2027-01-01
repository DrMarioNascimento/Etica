import { criarLimpeza } from './inatividade.js'
// Sala ao vivo do modo tripulação, no mesmo desenho das salas do Comitê e dos Mosaicos Vila:
// o "cérebro" da sala roda no aparelho do professor; participantes e telão só leem o que ele publica
// e mandam pedidos. Esta edição usa a coleção salasEtica, distinta da coleção salas do Lab RA.
// A configuração Web é pública por desenho; a proteção vem do login e das regras do Firestore.
import { configuracaoSalaEtica, salaTesteAtiva } from './config-etica'

export const normalizar = (c: unknown) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5)
export const gerarCodigo = () => {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // sem 0/O/1/I, para ler no telão
  let s = ''
  for (let i = 0; i < 5; i++) s += L[Math.floor(Math.random() * L.length)]
  return s
}
export interface UsuarioGoogle {
  uid: string
  email: string | null
  nome: string | null
}

type Dados = Record<string, any>
type Sinal = (id: string) => void
type Aplicar = {
  entrada(p: Dados, j: Dados, atual?: string): { ok: boolean; id?: string; erro?: string; cod?: number }
  acao(j: Dados, pessoa: string): boolean
  hora?(desvio: number): void
}
type Foto = { privado: unknown; publico: unknown; liberada: boolean; barcos?: Dados; visoes?: Dados }
interface Lote {
  ler(c: string): Promise<Dados | null>
  gravar(c: string, v: Dados): void
  atualizar(c: string, v: Dados): void
  apagar(c: string): void
}
export interface Banco {
  acompanhar?(codigo: string, uid: string): () => void
  transacao<T>(fn: (t: Lote) => Promise<T>): Promise<T>
  real: boolean
  identificar(): Promise<string>
  entrarGoogleNoToque(): Promise<UsuarioGoogle>
  usuario(): Promise<UsuarioGoogle | null>
  sair(): Promise<void>
  ehMestre(email: string | null): Promise<boolean>
  ler(caminho: string): Promise<Record<string, any> | null>
  gravar(caminho: string, dados: Record<string, any>): Promise<void>
  criar(caminho: string, dados: Record<string, any>): Promise<void>
  atualizar(caminho: string, dados: Record<string, any>): Promise<void>
  apagar(caminho: string): Promise<void>
  adicionar(colecao: string, dados: Record<string, any>): Promise<string>
  agora(): any
  ouvir(caminho: string, cb: (d: Record<string, any> | null) => void, erro?: (e: unknown) => void): () => void
  ouvirNovos(colecao: string, cb: (id: string, d: Record<string, any>) => void, erro?: (e: unknown) => void): () => void
}

let banco: Banco | null = null

// ---------------------------------------------------------------- banco real (Firestore)
async function bancoReal(): Promise<Banco> {
  const [{ initializeApp, getApps }, fs, au] = await Promise.all([
    import('firebase/app'),
    import('firebase/firestore'),
    import('firebase/auth'),
  ])
  const config = await configuracaoSalaEtica()
  if (!config) throw new Error('As salas de Ética ainda não estão disponíveis.')
  const app = getApps().find((a) => a.name === 'deriva-etica-sala') ?? initializeApp(config, 'deriva-etica-sala')
  // long polling: redes de universidade e alguns roteadores bloqueiam o canal padrão do Firestore
  const db = fs.initializeFirestore(app, { experimentalAutoDetectLongPolling: true, ignoreUndefinedProperties: true })
  const auth = au.getAuth(app)
  // participantes simulados (iframes do simulador) não podem dividir a mesma identidade anônima
  if (new URLSearchParams(window.location.search).has('auto')) await au.setPersistence(auth, au.inMemoryPersistence)
  const caminhoDaEdicao = (caminho: string): [string, ...string[]] => {
    const [raiz, ...segmentos] = caminho.split('/')
    if (raiz === 'config' && segmentos[0] === 'mestres') return ['config', 'etica-mestres']
    return [raiz === 'salas' ? 'salasEtica' : raiz === 'casos' ? 'casosEtica' : raiz, ...segmentos] as [string, ...string[]]
  }
  const ref = (caminho: string) => fs.doc(db, ...caminhoDaEdicao(caminho))
  const ehGoogle = (u: import('firebase/auth').User | null) =>
    !!(u && !u.isAnonymous && u.providerData.some((p) => p.providerId === 'google.com'))
  const limpeza = criarLimpeza(fs, db, 'salasEtica', (d: Dados) => d.jogo === 'deriva-tripulacao')
  return {
    real: true,
    acompanhar: limpeza.acompanhar,
    async transacao(fn) {
      return fs.runTransaction(db, (t) => fn({
        async ler(c) { return (await t.get(ref(c))).data() ?? null },
        gravar(c, v) { t.set(ref(c), v) },
        atualizar(c, v) { t.update(ref(c), v) },
        apagar(c) { t.delete(ref(c)) },
      }))
    },

    async identificar() {
      await auth.authStateReady()
      if (!auth.currentUser) await au.signInAnonymously(auth)
      return auth.currentUser!.uid
    },
    // abre a janela do Google direto no toque, sem await antes (o Safari do iPhone bloqueia a janela se houver)
    entrarGoogleNoToque() {
      const u = auth.currentUser
      if (ehGoogle(u)) return Promise.resolve({ uid: u!.uid, email: u!.email, nome: u!.displayName })
      return au
        .signInWithPopup(auth, new au.GoogleAuthProvider())
        .then((r) => ({ uid: r.user.uid, email: r.user.email, nome: r.user.displayName }))
    },
    async usuario() {
      await auth.authStateReady()
      const u = auth.currentUser
      return ehGoogle(u) ? { uid: u!.uid, email: u!.email, nome: u!.displayName } : null
    },
    async sair() {
      await au.signOut(auth).catch(() => {})
    },
    async ehMestre(email) {
      try {
        const s = await fs.getDocFromServer(ref('config/mestres'))
        const lista = (s.data()?.emails ?? []) as string[]
        const autorizado = lista.map((e) => String(e).toLowerCase().trim()).includes(String(email || '').toLowerCase())
        if (autorizado) await limpeza.executar(auth.currentUser?.uid)
        return autorizado
      } catch {
        return false
      }
    },
    async ler(caminho) {
      const s = await fs.getDoc(ref(caminho))
      return s.exists() ? s.data() : null
    },
    async gravar(caminho, dados) {
      await fs.setDoc(ref(caminho), dados)
    },
    async criar(caminho, dados) {
      await fs.runTransaction(db, async (t) => {
        if ((await t.get(ref(caminho))).exists()) throw new Error('Código ocupado. Tente de novo.')
        t.set(ref(caminho), dados)
      })
    },
    async atualizar(caminho, dados) {
      await fs.updateDoc(ref(caminho), dados)
    },
    async apagar(caminho) {
      await fs.deleteDoc(ref(caminho))
    },
    async adicionar(colecao, dados) {
      const r = await fs.addDoc(fs.collection(db, ...caminhoDaEdicao(colecao)), dados)
      return r.id
    },
    agora: () => fs.serverTimestamp(),
    ouvir(caminho, cb, erro) {
      return fs.onSnapshot(ref(caminho), (s) => cb(s.exists() ? s.data() : null), (e) => erro?.(e))
    },
    ouvirNovos(colecao, cb, erro) {
      return fs.onSnapshot(
        fs.collection(db, ...caminhoDaEdicao(colecao)),
        (s) =>
          s.docChanges().forEach((m) => {
            if (m.type === 'added') cb(m.doc.id, m.doc.data())
          }),
        (e) => erro?.(e),
      )
    },
  }
}

// ---------------------------------------------------------------- banco de teste (localStorage entre abas)
function bancoFalso(): Banco {
  const P = 'SF:etica:'
  const ler = (k: string) => {
    try {
      return JSON.parse(localStorage.getItem(P + k) as string)
    } catch {
      return null
    }
  }
  const gravarLocal = (k: string, v: unknown) => localStorage.setItem(P + k, JSON.stringify(v))
  const ouvintes: Array<() => void> = []
  const auto = new URLSearchParams(window.location.search).get('auto')
  const quem = auto ? 'auto-' + auto : (() => {
    let u = sessionStorage.getItem('SF_UID')
    if (!u) {
      u = 'u' + Math.random().toString(36).slice(2, 10)
      sessionStorage.setItem('SF_UID', u)
    }
    return u
  })()
  setInterval(() => ouvintes.forEach((f) => f()), 120)
  const remover = (f: () => void) => () => {
    const i = ouvintes.indexOf(f)
    if (i >= 0) ouvintes.splice(i, 1)
  }
  return {
    real: false,
    async transacao(fn) {
      const executar = async () => {
        const alteracoes = new Map<string, Dados | null>()
        const resposta = await fn({
          async ler(c) { return ler(c) },
          gravar(c, v) { alteracoes.set(c, v) },
          atualizar(c, v) { alteracoes.set(c, { ...ler(c), ...v }) },
          apagar(c) { alteracoes.set(c, null) },
        })
        alteracoes.forEach((v, c) => v ? gravarLocal(c, v) : localStorage.removeItem(P + c))
        return resposta
      }
      return globalThis.navigator?.locks ? navigator.locks.request(P + 'transacao', executar) : executar()
    },

    async identificar() {
      return quem
    },
    async entrarGoogleNoToque() {
      sessionStorage.setItem('SF_PROF', '1')
      return { uid: quem, email: 'prof@teste', nome: 'Professor de teste' }
    },
    async usuario() {
      return sessionStorage.getItem('SF_PROF') ? { uid: quem, email: 'prof@teste', nome: 'Professor de teste' } : null
    },
    async sair() {
      sessionStorage.removeItem('SF_PROF')
    },
    async ehMestre() {
      return true
    },
    async ler(c) {
      return ler(c)
    },
    async gravar(c, d) {
      gravarLocal(c, d)
    },
    async criar(c, d) {
      gravarLocal(c, d)
    },
    async atualizar(c, d) {
      gravarLocal(c, { ...(ler(c) || {}), ...d })
    },
    async apagar(c) {
      localStorage.removeItem(P + c)
    },
    async adicionar(col, d) {
      const id = Math.random().toString(36).slice(2, 12)
      gravarLocal(col + '/' + id, d)
      return id
    },
    agora: () => Date.now(),
    ouvir(c, cb) {
      let ult: string | null | undefined
      const f = () => {
        const t = localStorage.getItem(P + c)
        if (t !== ult) {
          ult = t
          cb(t ? JSON.parse(t) : null)
        }
      }
      ouvintes.push(f)
      f()
      return remover(f)
    },
    ouvirNovos(col, cb) {
      const vistos = new Set<string>()
      const f = () => {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i)!
          if (k.startsWith(P + col + '/')) {
            const id = k.slice((P + col + '/').length)
            if (!vistos.has(id)) {
              vistos.add(id)
              cb(id, JSON.parse(localStorage.getItem(k) as string))
            }
          }
        }
      }
      ouvintes.push(f)
      f()
      return remover(f)
    },
  }
}

export async function conectar(): Promise<Banco> {
  if (!banco) banco = salaTesteAtiva() ? bancoFalso() : await bancoReal()
  return banco
}

// ---------------------------------------------------------------- professor (anfitrião)


export type AoEntrar = (
  nome: string,
  uid: string,
  reassumir: boolean,
  atual: string | undefined,
  emoji?: string,
  uidAluno?: string,
) => { ok: boolean; id?: string; erro?: string; cod?: number }
export type AoAcao = (acao: Record<string, any>, idJogo: string, etapa?: string) => boolean
/** Sinal de vida de um celular (a cada poucos segundos), para o professor ver quem está online. */
export type AoPing = (idJogo: string) => void

export type Anfitriao = Awaited<ReturnType<typeof conduzir>>

export async function abrirSala(jogo: string, aoEntrar: AoEntrar, aoAcao: AoAcao, liberada = true, aoPing?: AoPing): Promise<Anfitriao> {
  const b = await conectar()
  const uid = await b.identificar()
  let codigo: string | null = null
  for (let i = 0; i < 8; i++) {
    const c = gerarCodigo()
    if (!(await b.ler('salas/' + c))) {
      codigo = c
      break
    }
  }
  if (!codigo) throw new Error('Não consegui um código livre. Tente de novo.')
  await b.criar('salas/' + codigo, { dono: uid, jogo, info: JSON.stringify({ jogo, liberada }), criadaEm: b.agora(), atividadeEm: b.agora() })
  return ligarAnfitriao(b, codigo, uid, aoEntrar, aoAcao, aoPing)
}

export async function retomarSala(codigo: string, aoEntrar: AoEntrar, aoAcao: AoAcao, aoPing?: AoPing): Promise<Anfitriao> {
  const b = await conectar()
  const uid = await b.identificar()
  const s = await b.ler('salas/' + codigo)
  if (!s || s.limpandoEm || s.dono !== uid || s.jogo !== 'deriva-tripulacao') throw new Error('Esta sala não é sua ou já não existe.')
  return ligarAnfitriao(b, codigo, uid, aoEntrar, aoAcao, aoPing)
}

// Um só painel publica. A sessão é adquirida antes da restauração e testada
// novamente na mesma transação que salva, responde e retira os pedidos.
async function conduzir(b: Banco, codigo: string, uid: string, jogo: string, migracao: string, aplicar: Aplicar, sinal: Sinal) {
  const base = 'salas/' + codigo
  const chave = base + '/kv/conducao'
  const sessao = crypto.randomUUID()
  let mapa = new Map<string, string>()
  let feitos = new Set<string>()
  let revisao = 0
  let desligado = false
  let alterado = false
  let atraso = 100
  let timer: ReturnType<typeof setTimeout> | undefined
  let tarefa: Promise<void> | null = null
  let capturar: () => Foto
  let aviso: (texto: string, fim: boolean) => void
  const desligar: Array<() => void> = []
  const fila = new Map<string, Dados>()
  const inscritos = new Set<string>()
  let confirmado = new Map<string, string>()
  let pendente: null | { confirmar(): Promise<void> } = null
  const parar = () => {
    desligado = true
    clearTimeout(timer)
    desligar.splice(0).forEach((f) => f())
  }
  const perder = () => {
    if (desligado) return
    parar()
    aviso('Outro painel assumiu a sala. Recarregue para retomar o comando.', true)
  }
  const exigir = (controle: Dados | null) => {
    if (desligado || controle?.sessao !== sessao) {
      perder()
      throw new Error('A sessão de condução mudou.')
    }
  }
  const observar = (u: string, id: string) => {
    sinal(id)
    if (inscritos.has(u)) return
    inscritos.add(u)
    desligar.push(b.ouvir(base + '/presenca/' + u, (v) => {
      const atual = mapa.get(u)
      if (v && atual) sinal(atual)
    }))
  }

  // Rodar o motor fora do callback do Firestore. A biblioteca pode repetir
  // uma transação. Toda repetição usa exatamente a mesma foto e os mesmos IDs.
  async function preparar() {
    const grupo = [...fila.entries()]
      .sort(([a,x], [b,y]) => (x.em?.toMillis?.() ?? Number(x.em)) - (y.em?.toMillis?.() ?? Number(y.em)) || a.localeCompare(b))
      .slice(0, 30)
    if (grupo.length) {
      const atuais = await b.transacao(async (t) => {
        exigir(await t.ler(chave))
        return Promise.all(grupo.map(([id]) => t.ler(base + '/pedidos/' + id)))
      })
      if (desligado) return
      grupo.forEach(([id], i) => {
        const pedido = atuais[i]
        if (!pedido) fila.delete(id)
        else fila.set(id, pedido)
      })
    }
    const ids: string[] = []
    const registros = new Map<string, Dados>()
    for (const [id] of grupo) {
      const p = fila.get(id)
      if (!p) continue
      ids.push(id)
      if (feitos.has(id)) continue
      let resp: Dados = { ok: false, erro: 'Pedido inválido.' }
      try {
        const j = JSON.parse(p.j)
        if (p.tipo === 'entrar') {
          const r = aplicar.entrada(p, j, mapa.get(p.uid))
          if (r.ok && r.id) {
            for (const [u, i] of mapa) if (i === r.id && u !== p.uid) mapa.delete(u)
            mapa.set(p.uid, r.id)
            observar(p.uid, r.id)
            resp = { ok: true, j: JSON.stringify({ id: r.id }) }
          } else {
            resp = { ok: false, erro: r.erro || 'Entrada recusada.', j: JSON.stringify({ cod: r.cod }) }
          }
        } else if (p.tipo === 'aluno') {
          const pessoa = mapa.get(p.uid)
          if (j.relogio) resp = { ok: true }
          else if (pessoa && j.a && typeof j.a === 'object') {
            if (j.a.ping) { sinal(pessoa); resp = { ok: true } }
            else resp = { ok: aplicar.acao(j, pessoa) }
          }
        }
      } catch (e) { console.warn('Pedido inválido.', e) }
      registros.set(base + '/respostas/' + id, { ...resp, uid: p.uid, em: b.agora() })
    }
    alterado = false
    const foto = capturar()
    const nova = new Map<string, string>()
    const guardar = (alvo: string, valor: unknown) => {
      const j = JSON.stringify(valor)
      nova.set(alvo, j)
      if (confirmado.get(alvo) !== j) registros.set(base + '/' + alvo, { j, em: b.agora(), revisao: revisao + 1 })
    }
    guardar('kv/memoria', { privado: foto.privado, mapa: [...mapa], numeros: Object.keys(foto.barcos || {}) })
    guardar('pub/estado', foto.publico)
    for (const [n, barco] of Object.entries(foto.barcos || {})) {
      guardar('kv/barco' + n, barco)
      guardar('pub/barco' + n, foto.visoes![n])
    }
    const info = JSON.stringify({ jogo, liberada: foto.liberada })
    nova.set('info', info)
    if (!ids.length && !registros.size && confirmado.get('info') === info) return
    const recentes = [...feitos, ...ids].slice(-2048)
    const lote = crypto.randomUUID()
    const anterior = revisao
    pendente = {
      async confirmar() {
        await b.transacao(async (t) => {
          const controle = await t.ler(chave)
          exigir(controle)
          if (controle?.lote === lote) return
          if (controle?.revisao !== anterior) { perder(); throw new Error('Revisão alterada.') }
          const pedidos = await Promise.all(ids.map((id) => t.ler(base + '/pedidos/' + id)))
          if (pedidos.some((p, i) => !p || p.uid !== fila.get(ids[i])?.uid || p.j !== fila.get(ids[i])?.j)) {
            perder()
            throw new Error('A fila mudou. Retome a sala.')
          }
          t.gravar(chave, { sessao, lote, revisao: anterior + 1, feitos: recentes })
          t.atualizar(base, { info, atividadeEm: b.agora() })
          registros.forEach((d, k) => t.gravar(k, d))
          ids.forEach((id) => t.apagar(base + '/pedidos/' + id))
        })
        revisao = anterior + 1
        confirmado = nova
        feitos = new Set(recentes)
        ids.forEach((id) => fila.delete(id))
        pendente = null
      },
    }
  }

  function agendar() {
    if (timer || desligado || tarefa) return
    timer = setTimeout(() => { timer = undefined; void salvar().catch(() => {}) }, atraso)
  }
  function salvar(): Promise<void> {
    if (desligado) return Promise.reject(new Error('Painel inativo.'))
    if (tarefa) return tarefa
    clearTimeout(timer)
    timer = undefined
    tarefa = (async () => {
      while (!desligado && (pendente || fila.size || alterado)) {
        if (!pendente) await preparar()
        if (pendente && !desligado) await pendente.confirmar()
      }
      atraso = 100
      if (!desligado) aviso('', false)
    })().catch((e) => {
      if (!desligado) {
        atraso = Math.min(10000, Math.max(1000, atraso * 2))
        aviso('Ainda há dados sem confirmação. Mantenha o painel aberto. Nova tentativa automática.', false)
      }
      throw e
    }).finally(() => {
      tarefa = null
      if (!desligado && (pendente || fila.size || alterado)) agendar()
    })
    return tarefa
  }
  function publicar() { alterado = true; agendar() }

  async function iniciar(foto: () => Foto, restaurar: (privado: any, barcos: Dados) => void, status: (texto: string, fim: boolean) => void) {
    aviso = status
    capturar = foto
    const inicio = Date.now()
    const salvo = await b.transacao(async (t) => {
      const sala = await t.ler(base)
      if (!sala || sala.limpandoEm || sala.dono !== uid || sala.jogo !== jogo) throw new Error('Sala indisponível.')
      const controle = await t.ler(chave)
      const mem = await t.ler(base + '/kv/memoria')
      const dados = mem ? JSON.parse(mem.j) : null
      const barcos: Dados = {}
      await Promise.all((dados?.numeros || []).map(async (n: string) => {
        const x = await t.ler(base + '/kv/barco' + n)
        if (!x) throw new Error('Partida incompleta. Verifique a sala.')
        barcos[n] = JSON.parse(x.j)
      }))
      t.gravar(chave, { sessao, revisao: controle?.revisao || 0, feitos: controle?.feitos || [], em: b.agora() })
      return { dados, barcos, controle }
    })
    const atual = await b.transacao((t) => t.ler(chave))
    exigir(atual)
    const hora = atual?.em?.toMillis?.() ?? atual?.em
    if (hora && Date.now() - inicio < 4000) aplicar.hora?.(hora - (inicio + Date.now()) / 2)
    revisao = salvo.controle?.revisao || 0
    feitos = new Set(salvo.controle?.feitos || [])
    if (salvo.dados) {
      mapa = new Map(salvo.dados.mapa)
      restaurar(salvo.dados.privado, salvo.barcos)
    } else {
      try { mapa = new Map(JSON.parse(localStorage.getItem(migracao + codigo) || '[]')) } catch {}
    }
    for (const [u, i] of mapa) observar(u, i)
    if (b.acompanhar) desligar.push(b.acompanhar(codigo, uid))
    desligar.push(b.ouvir(chave, (v) => { if (v && v.sessao !== sessao) perder() }))
    desligar.push(b.ouvirNovos(base + '/pedidos', (id, p) => {
      if (!fila.has(id)) fila.set(id, p)
      agendar()
    }, perder))
    publicar()
  }

  return {
    codigo, uid, iniciar, publicar, salvar, cancelar: parar,
    removerVinculo(id: string) {
      for (const [u, i] of mapa) if (i === id) mapa.delete(u)
      publicar()
    },
    ouvirTelao(cb: (d: Dados | null) => void) {
      const off = b.ouvir(base + '/presenca/telao', cb)
      desligar.push(off)
      return off
    },
    async encerrar() { await salvar(); parar() },
  }
}

function ligarAnfitriao(b: Banco, codigo: string, uid: string, aoEntrar: AoEntrar, aoAcao: AoAcao, aoPing?: AoPing) {
  return conduzir(b, codigo, uid, 'deriva-tripulacao', 'DERIVA-MAPA-', {
    entrada(p, j, atual) {
      return aoEntrar(String(j.nome || '').trim().slice(0, 24), p.uid, !!j.reassumir, atual, typeof j.emoji === 'string' ? j.emoji : undefined, p.uid)
    },
    acao(j, pessoa) { return aoAcao(j.a, pessoa, j.etapa) },
  }, (id) => aoPing?.(id))
}

// Um voto não pertence à próxima eleição. A etapa não muda a cada voto
// individual, evitando recusar as decisões simultâneas dos colegas.
const etapas = new Map<string, string>()
export function etapaBarco(n: number, b: Dados) {
  const e = b.estado
  return [n, e.phase, e.day, e.opportunity?.id, e.opportunity?.step, b.rodadaVoto || 0].join('/')
}

// ---------------------------------------------------------------- telão e participante
export async function lerSala(codigo: string) {
  const b = await conectar()
  await b.identificar()
  const s = await b.ler('salas/' + codigo)
  if (!s) return null
  let info: Record<string, any> = {}
  try {
    info = JSON.parse(s.info || '{}')
  } catch {}
  return { jogo: (s.jogo || info.jogo) as string, liberada: info.liberada !== false }
}

export async function ouvirEstado<T = any>(codigo: string, cb: (e: T) => void, erro?: (e: unknown) => void) {
  const b = await conectar()
  await b.identificar()
  return b.ouvir(
    `salas/${codigo}/pub/estado`,
    (d) => {
      if (d && d.j) {
        try {
          cb(JSON.parse(d.j))
        } catch {
          /* publicação ilegível */
        }
      }
    },
    erro,
  )
}

/** Visão de um barco: cada celular lê só a do próprio barco. */
export async function ouvirBarco<T = any>(codigo: string, barco: number, cb: (e: T) => void, erro?: (e: unknown) => void) {
  const b = await conectar()
  await b.identificar()
  return b.ouvir(
    `salas/${codigo}/pub/barco${barco}`,
    (d) => {
      if (d && d.j) {
        try {
          const visao = JSON.parse(d.j)
          etapas.set(codigo, etapaBarco(barco, visao))
          cb(visao)
        } catch {
          /* publicação ilegível */
        }
      }
    },
    erro,
  )
}

export async function marcarPresencaTelao(codigo: string) {
  const b = await conectar()
  await b.identificar()
  const f = () => b.gravar(`salas/${codigo}/presenca/telao`, { em: b.agora() }).catch(() => {})
  f()
  return setInterval(f, 10000)
}

export async function entrarNaSala(codigo: string, nome: string, reassumir: boolean, emoji?: string): Promise<string> {
  const b = await conectar()
  const uid = await b.identificar()
  const info = await lerSala(codigo)
  if (!info) throw new Error('Sala não encontrada. Confira o código.')
  if (!info.liberada) throw new Error('A entrada ainda não foi liberada pelo professor. Aguarde.')
  const id = await b.adicionar(`salas/${codigo}/pedidos`, {
    uid,
    tipo: 'entrar',
    j: JSON.stringify({ nome, emoji, reassumir: !!reassumir }),
    em: b.agora(),
  })
  return new Promise<string>((resolve, reject) => {
    const fim = Date.now() + 25000
    let off: (() => void) | null = null
    const t = setInterval(() => {
      if (Date.now() > fim) {
        clearInterval(t)
        off?.()
        reject(new Error('O professor não respondeu ainda (a tela dele pode estar fechada). Tente de novo.'))
      }
    }, 1000)
    off = b.ouvir(
      `salas/${codigo}/respostas/${id}`,
      (r) => {
        if (!r) return
        clearInterval(t)
        off?.()
        if (!r.ok) {
          const e: Error & { cod?: number } = new Error(r.erro || 'Não foi possível entrar.')
          try {
            e.cod = JSON.parse(r.j).cod
          } catch {}
          reject(e)
        } else resolve(JSON.parse(r.j).id)
      },
      () => {
        clearInterval(t)
        reject(new Error('Sem conexão. Tente de novo.'))
      },
    )
  })
}

export async function enviarAcao(codigo: string, a: Record<string, any>) {
  const etapa = etapas.get(codigo)
  const b = await conectar()
  const uid = await b.identificar()
  await b.adicionar(`salas/${codigo}/pedidos`, { uid, tipo: 'aluno', j: JSON.stringify({ a, etapa }), em: b.agora() })
}

/** Avisa o professor que este celular está ligado (a pessoa aparece como online). */
export async function enviarPing(codigo: string) {
  const b = await conectar()
  const uid = await b.identificar()
  await b.gravar(`salas/${codigo}/presenca/${uid}`, { em: b.agora() })
}
