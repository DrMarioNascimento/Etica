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

export interface Banco {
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
  return {
    real: true,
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
        const s = await fs.getDoc(ref('config/mestres'))
        const lista = (s.data()?.emails ?? []) as string[]
        return lista.map((e) => String(e).toLowerCase().trim()).includes(String(email || '').toLowerCase())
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
      await fs.setDoc(ref(caminho), dados)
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
const PUB_MIN_MS = 250

export type AoEntrar = (
  nome: string,
  uid: string,
  reassumir: boolean,
  atual: string | undefined,
  emoji?: string,
  uidAluno?: string,
) => { ok: boolean; id?: string; erro?: string; cod?: number }
export type AoAcao = (acao: Record<string, any>, idJogo: string) => void
/** Sinal de vida de um celular (a cada poucos segundos), para o professor ver quem está online. */
export type AoPing = (idJogo: string) => void

export interface Anfitriao {
  codigo: string
  uid: string
  publicar(estado: unknown): void
  /** Visão de um barco (documento próprio, para não passar do limite de tamanho do Firestore). */
  publicarBarco(barco: number, visao: unknown): void
  entradaLiberada(sim: boolean): Promise<void>
  ouvirTelao(cb: (d: Record<string, any> | null) => void): () => void
  encerrar(): void
}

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
  await b.criar('salas/' + codigo, { dono: uid, jogo, info: JSON.stringify({ jogo, liberada }), criadaEm: b.agora() })
  return ligarAnfitriao(b, codigo, uid, aoEntrar, aoAcao, aoPing)
}

export async function retomarSala(codigo: string, aoEntrar: AoEntrar, aoAcao: AoAcao, aoPing?: AoPing): Promise<Anfitriao> {
  const b = await conectar()
  const uid = await b.identificar()
  const s = await b.ler('salas/' + codigo)
  if (!s || s.dono !== uid) throw new Error('Esta sala não é sua ou já não existe.')
  return ligarAnfitriao(b, codigo, uid, aoEntrar, aoAcao, aoPing)
}

function ligarAnfitriao(b: Banco, codigo: string, uid: string, aoEntrar: AoEntrar, aoAcao: AoAcao, aoPing?: AoPing): Anfitriao {
  let guardado: Array<[string, string]> = []
  try {
    guardado = JSON.parse(localStorage.getItem('DERIVA-MAPA-' + codigo) || '[]')
  } catch {}
  const mapa = new Map<string, string>(guardado) // uid do participante → id no jogo (guardado para o professor poder recarregar a página)
  const processados = new Set<string>()
  let ultimo = ''
  let ultimoEm = 0
  let timer: ReturnType<typeof setTimeout> | 0 = 0
  let pendente: string | null = null
  const desligar: Array<() => void> = []
  const responder = (pedido: string, resp: { ok: boolean; erro?: string; dados?: unknown }, uidAluno: string) =>
    b.gravar(`salas/${codigo}/respostas/${pedido}`, { uid: uidAluno, ok: !!resp.ok, erro: resp.erro || '', j: JSON.stringify(resp.dados || {}) }).catch(() => {})
  desligar.push(
    b.ouvirNovos(`salas/${codigo}/pedidos`, async (id, p) => {
      if (processados.has(id)) return
      processados.add(id)
      try {
        const j = JSON.parse(p.j || '{}')
        if (p.tipo === 'entrar') {
          const r = aoEntrar(String(j.nome || '').trim().slice(0, 24), p.uid, !!j.reassumir, mapa.get(p.uid), typeof j.emoji === 'string' ? j.emoji : undefined, p.uid)
          if (!r || !r.ok) {
            await responder(id, { ok: false, erro: (r && r.erro) || 'A entrada não está liberada.', dados: { cod: r && r.cod } }, p.uid)
          } else {
            const idJogo = r.id as string
            if (mapa.get(p.uid) !== idJogo) {
              for (const [u, i] of [...mapa]) if (i === idJogo && u !== p.uid) mapa.delete(u) // quem volta de outro aparelho assume o lugar
              mapa.set(p.uid, idJogo)
              try {
                localStorage.setItem('DERIVA-MAPA-' + codigo, JSON.stringify([...mapa]))
              } catch {}
            }
            await responder(id, { ok: true, dados: { id: idJogo } }, p.uid)
          }
        } else if (p.tipo === 'aluno') {
          const idJogo = mapa.get(p.uid)
          const a = j.a
          if (idJogo && a && typeof a === 'object') {
            if (a.ping) aoPing?.(idJogo)
            else aoAcao(a, idJogo)
          }
        }
      } catch {
        /* pedido malformado: ignora */
      }
      b.apagar(`salas/${codigo}/pedidos/${id}`).catch(() => {})
    }),
  )
  const gravar = () => {
    timer = 0
    if (pendente == null) return
    const j = pendente
    pendente = null
    ultimo = j
    ultimoEm = Date.now()
    b.gravar(`salas/${codigo}/pub/estado`, { j, em: b.agora() }).catch(() => {})
  }
  const barcos = new Map<number, { ultimo: string; pendente: string | null; timer: ReturnType<typeof setTimeout> | 0; em: number }>()
  const gravarBarco = (n: number) => {
    const x = barcos.get(n)
    if (!x) return
    x.timer = 0
    if (x.pendente == null) return
    const j = x.pendente
    x.pendente = null
    x.ultimo = j
    x.em = Date.now()
    b.gravar(`salas/${codigo}/pub/barco${n}`, { j, em: b.agora() }).catch(() => {})
  }
  return {
    codigo,
    uid,
    publicarBarco(n, visao) {
      const j = JSON.stringify(visao)
      let x = barcos.get(n)
      if (!x) barcos.set(n, (x = { ultimo: '', pendente: null, timer: 0, em: 0 }))
      if (j === x.ultimo || j === x.pendente) return
      x.pendente = j
      if (!x.timer) x.timer = setTimeout(() => gravarBarco(n), Math.max(0, PUB_MIN_MS - (Date.now() - x.em)))
    },
    publicar(estado) {
      const j = JSON.stringify(estado)
      if (j === ultimo || j === pendente) return
      pendente = j
      const espera = Math.max(0, PUB_MIN_MS - (Date.now() - ultimoEm))
      if (!timer) timer = setTimeout(gravar, espera)
    },
    entradaLiberada(sim) {
      return b.atualizar('salas/' + codigo, { info: JSON.stringify({ liberada: !!sim }) }).catch(() => {})
    },
    ouvirTelao(cb) {
      return b.ouvir(`salas/${codigo}/presenca/telao`, cb)
    },
    encerrar() {
      desligar.forEach((f) => f && f())
      if (timer) clearTimeout(timer)
      barcos.forEach((x) => x.timer && clearTimeout(x.timer))
    },
  }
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
          cb(JSON.parse(d.j))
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
  const b = await conectar()
  const uid = await b.identificar()
  await b.adicionar(`salas/${codigo}/pedidos`, { uid, tipo: 'aluno', j: JSON.stringify({ a }), em: b.agora() })
}

/** Avisa o professor que este celular está ligado (a pessoa aparece como online). */
export async function enviarPing(codigo: string) {
  const b = await conectar()
  const uid = await b.identificar()
  await b.adicionar(`salas/${codigo}/pedidos`, { uid, tipo: 'aluno', j: JSON.stringify({ a: { ping: 1 } }), em: b.agora() })
}
