import { criarColecoes } from './colecoes.js'
// Sala ao vivo, no mesmo desenho do Comitê de Ética: o "cérebro" do jogo roda no aparelho do professor;
// alunos e telão só leem o que ele publica e mandam pedidos. Todos os Mosaicos Vila (Vila e Vila Ética, no LAB-RA e
// no site de Ética) usam o MESMO projeto Firebase: mosaico-vila. Regras em lab-ra/mosaico-vila/firebase/firestore.rules;
// a lista de mestres fica em config/mestres do Firestore desse projeto.
// A chave abaixo é pública por desenho: a proteção vem do login e das regras do Firestore.
// Para testar sem rede: localStorage.setItem('SALA_FALSA', '1') troca o Firestore por um banco local entre abas.

import { JOGO, normalizar } from "./entrada.js";
export { normalizar };

const VERSAO_FIREBASE = '12.17.1';
const CONFIG = {
  apiKey: 'AIzaSyBodXWvN30rNuMj0FzcFNRpxHfpRms_QEI',
  authDomain: 'mosaico-vila.firebaseapp.com',
  projectId: 'mosaico-vila',
  storageBucket: 'mosaico-vila.firebasestorage.app',
  messagingSenderId: '120103825998',
  appId: '1:120103825998:web:76b776ae57c507ca5fc91f'
};

export const gerarCodigo = () => {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // sem 0/O/1/I, para ler no telão
  let s = ''; for (let i = 0; i < 5; i++) s += L[Math.floor(Math.random() * L.length)];
  return s;
};
const falsa = () => { try { return localStorage.getItem('SALA_FALSA') === '1'; } catch { return false; } };

let banco = null;

// ---------------------------------------------------------------- banco real (Firestore)
async function bancoReal() {
  const base = `https://www.gstatic.com/firebasejs/${VERSAO_FIREBASE}`;
  const [{ initializeApp }, fs, au] = await Promise.all([
    import(`${base}/firebase-app.js`), import(`${base}/firebase-firestore.js`), import(`${base}/firebase-auth.js`)
  ]);
  const app = initializeApp(CONFIG, 'sala-mosaico');
  // long polling: redes de universidade e alguns roteadores bloqueiam o canal padrão do Firestore
  const db = fs.initializeFirestore(app, { experimentalAutoDetectLongPolling: true, ignoreUndefinedProperties: true });
  const auth = au.getAuth(app);
  const ehGoogle = (u) => !!(u && !u.isAnonymous && u.providerData.some((p) => p.providerId === 'google.com'));
  const limpeza = criarColecoes(fs, db, 'salas-vila-etica', d => d.jogo === JOGO)
  const ref = limpeza.ref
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

    async identificar(codigo) {
      await auth.authStateReady();
      if (!auth.currentUser) await au.signInAnonymously(auth);
      await limpeza.preparar(codigo)
      return auth.currentUser.uid;
    },
    // abre a janela do Google direto no toque, sem await antes (o Safari do iPhone bloqueia a janela se houver)
    entrarGoogleNoToque() {
      if (ehGoogle(auth.currentUser)) return Promise.resolve({ uid: auth.currentUser.uid, email: auth.currentUser.email, nome: auth.currentUser.displayName });
      return au.signInWithPopup(auth, new au.GoogleAuthProvider()).then((r) => ({ uid: r.user.uid, email: r.user.email, nome: r.user.displayName }));
    },
    async usuario() { await auth.authStateReady(); const u = auth.currentUser; return ehGoogle(u) ? { uid: u.uid, email: u.email, nome: u.displayName } : null; },
    async sair() { await au.signOut(auth).catch(() => {}); },
    async ehMestre(email) {
      try {
        const s = await fs.getDocFromServer(ref('config/mestres'));
        const autorizado = (s.data()?.emails ?? []).map((e) => String(e).toLowerCase().trim()).includes(String(email || '').toLowerCase())
        if (autorizado) await limpeza.executar(auth.currentUser?.uid)
        return autorizado;
      } catch { return false; }
    },
    ler: limpeza.ler,
    async gravar(caminho, dados) { await fs.setDoc(ref(caminho), dados); },
    async criar(caminho, dados) {
      await fs.runTransaction(db, async (t) => {
        if ((await t.get(ref(caminho))).exists()) throw new Error('Código ocupado. Tente de novo.');
        t.set(ref(caminho), dados);
      });
    },
    async atualizar(caminho, dados) { await fs.updateDoc(ref(caminho), dados); },
    async apagar(caminho) { await fs.deleteDoc(ref(caminho)); },
    async adicionar(colecao, dados) { const r = await fs.addDoc(limpeza.colecao(colecao), dados); return r.id; },
    agora: () => fs.serverTimestamp(),
    ouvir(caminho, cb, erro) { return fs.onSnapshot(ref(caminho), (s) => cb(s.exists() ? s.data() : null), (e) => erro && erro(e)); },
    ouvirNovos(colecao, cb, erro) {
      return fs.onSnapshot(limpeza.colecao(colecao), (s) => s.docChanges().forEach((m) => { if (m.type === 'added') cb(m.doc.id, m.doc.data()); }), (e) => erro && erro(e));
    }
  };
}

// ---------------------------------------------------------------- banco de teste (localStorage entre abas)
function bancoFalso() {
  const P = 'SF:';
  const ler = (k) => { try { return JSON.parse(localStorage.getItem(P + k)); } catch { return null; } };
  const gravarLocal = (k, v) => localStorage.setItem(P + k, JSON.stringify(v));
  const ouvintes = [];
  const quem = (() => { let u = sessionStorage.getItem('SF_UID'); if (!u) { u = 'u' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('SF_UID', u); } return u; })();
  setInterval(() => ouvintes.forEach((f) => f()), 120);
  return {
    real: false,
    async transacao(fn) {
      const executar = async () => {
        const alteracoes = new Map()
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

    async identificar() { return quem; },
    async entrarGoogleNoToque() { sessionStorage.setItem('SF_PROF', '1'); return { uid: quem, email: 'prof@teste', nome: 'Professor de teste' }; },
    async usuario() { return sessionStorage.getItem('SF_PROF') ? { uid: quem, email: 'prof@teste', nome: 'Professor de teste' } : null; },
    async sair() { sessionStorage.removeItem('SF_PROF'); },
    async ehMestre() { return true; },
    async ler(c) { return ler(c); },
    async gravar(c, d) { gravarLocal(c, d); },
    async criar(c, d) { gravarLocal(c, d); },
    async atualizar(c, d) { gravarLocal(c, { ...(ler(c) || {}), ...d }); },
    async apagar(c) { localStorage.removeItem(P + c); },
    async adicionar(col, d) { const id = Math.random().toString(36).slice(2, 12); gravarLocal(col + '/' + id, d); return id; },
    agora: () => Date.now(),
    ouvir(c, cb) { let ult; const f = () => { const t = localStorage.getItem(P + c); if (t !== ult) { ult = t; cb(t ? JSON.parse(t) : null); } }; ouvintes.push(f); f(); return () => ouvintes.splice(ouvintes.indexOf(f), 1); },
    ouvirNovos(col, cb) {
      const vistos = new Set();
      const f = () => { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(P + col + '/')) { const id = k.slice((P + col + '/').length); if (!vistos.has(id)) { vistos.add(id); cb(id, JSON.parse(localStorage.getItem(k))); } } } };
      ouvintes.push(f); f(); return () => ouvintes.splice(ouvintes.indexOf(f), 1);
    }
  };
}

export async function conectar() {
  if (!banco) banco = falsa() ? bancoFalso() : await bancoReal();
  return banco;
}

// ---------------------------------------------------------------- professor (anfitrião)

const ACOES_DO_ALUNO = new Set(['achei', 'alvara', 'controle', 'lance', 'lazer', 'mente', 'palpite', 'palpitePct', 'pequena', 'prever', 'propor', 'quem', 'voto', 'final']);

export async function abrirSala(jogo, aoEntrar, aoAcao, opc = {}) {
  const liberada = opc.liberada !== false;   // sala em preparo nasce travada: ninguém entra antes de “Liberar entrada”
  const b = await conectar();
  const uid = await b.identificar();
  let codigo = null;
  for (let i = 0; i < 8; i++) { const c = gerarCodigo(); if (!(await b.ler('salas/' + c))) { codigo = c; break; } }
  if (!codigo) throw new Error('Não consegui um código livre. Tente de novo.');
  await b.criar('salas/' + codigo, { dono: uid, jogo, info: JSON.stringify({ jogo, liberada, preparo: !liberada }), criadaEm: b.agora(), atividadeEm: b.agora() });
  return ligarAnfitriao(b, codigo, uid, aoEntrar, aoAcao);
}

export async function retomarSala(codigo, aoEntrar, aoAcao) {
  const b = await conectar();
  const uid = await b.identificar();
  const s = await b.ler('salas/' + codigo);
  if (!s || s.limpandoEm || s.dono !== uid || s.jogo !== JOGO) throw new Error('Esta sala não é sua ou já não existe.');
  return ligarAnfitriao(b, codigo, uid, aoEntrar, aoAcao);
}

// Um só painel publica. A sessão é adquirida antes da restauração e testada
// novamente na mesma transação que salva, responde e retira os pedidos.
async function conduzir(b, codigo, uid, jogo, migracao, aplicar, sinal) {
  const base = 'salas/' + codigo
  const chave = base + '/kv/conducao'
  const sessao = crypto.randomUUID()
  let mapa = new Map()
  let feitos = new Set()
  let revisao = 0
  let desligado = false
  let alterado = false
  let atraso = 100
  let timer
  let tarefa = null
  let capturar
  let aviso
  const desligar = []
  const fila = new Map()
  const inscritos = new Set()
  let confirmado = new Map()
  let pendente = null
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
  const exigir = (controle) => {
    if (desligado || controle?.sessao !== sessao) {
      perder()
      throw new Error('A sessão de condução mudou.')
    }
  }
  const observar = (u, id) => {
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
    const ids = []
    const registros = new Map()
    for (const [id] of grupo) {
      const p = fila.get(id)
      if (!p) continue
      ids.push(id)
      if (feitos.has(id)) continue
      let resp = { ok: false, erro: 'Pedido inválido.' }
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
    const nova = new Map()
    const guardar = (alvo, valor) => {
      const j = JSON.stringify(valor)
      nova.set(alvo, j)
      if (confirmado.get(alvo) !== j) registros.set(base + '/' + alvo, { j, em: b.agora(), revisao: revisao + 1 })
    }
    guardar('kv/memoria', { privado: foto.privado, mapa: [...mapa], numeros: Object.keys(foto.barcos || {}) })
    guardar('pub/estado', foto.publico)
    for (const [n, barco] of Object.entries(foto.barcos || {})) {
      guardar('kv/barco' + n, barco)
      guardar('pub/barco' + n, foto.visoes [n])
    }
    const info = JSON.stringify({ jogo, liberada: foto.liberada, preparo: !!foto.preparo && !foto.liberada })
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
  function salvar() {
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

  async function iniciar(foto, restaurar, status) {
    aviso = status
    capturar = foto
    const inicio = Date.now()
    const salvo = await b.transacao(async (t) => {
      const sala = await t.ler(base)
      if (!sala || sala.limpandoEm || sala.dono !== uid || sala.jogo !== jogo) throw new Error('Sala indisponível.')
      const controle = await t.ler(chave)
      const mem = await t.ler(base + '/kv/memoria')
      const dados = mem ? JSON.parse(mem.j) : null
      const barcos = {}
      await Promise.all((dados?.numeros || []).map(async (n) => {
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
    removerVinculo(id) {
      for (const [u, i] of mapa) if (i === id) mapa.delete(u)
      publicar()
    },
    ouvirTelao(cb) {
      const off = b.ouvir(base + '/presenca/telao', cb)
      desligar.push(off)
      return off
    },
    async encerrar() { await salvar(); parar() },
  }
}

let desvio = 0;
export const agoraSala = () => Date.now() + desvio;
const etapas = new Map();
export const chaveEtapa = (st) => [st.fase, st.ano, st.pergunta || 0, st.inicioFase || 0].join('/');

async function ligarAnfitriao(b, codigo, uid, aoEntrar, aoAcao) {
  const sinais = new Map();
  const controle = await conduzir(b, codigo, uid, JOGO, 'SALA-MAPA-', {
    hora(ms) { desvio = ms; },
    entrada(p, j, atual) {
      // 5º argumento: forma de tratamento (não usada aqui); 6º: figurinha escolhida na entrada
      return aoEntrar(String(j.nome || '').trim().slice(0, 24), p.uid, !!j.reassumir, atual, j.forma, String(j.emoji || '').slice(0, 8));
    },
    acao(j, pessoa) {
      if (!ACOES_DO_ALUNO.has(j.a.t)) return false;
      return aoAcao({ ...j.a, id: pessoa }, pessoa, j.etapa);
    },
  }, (id) => sinais.set(id, Date.now()));
  return {
    ...controle,
    sinalDe(id) { return sinais.has(id) ? (Date.now() - sinais.get(id)) / 1000 : Infinity; },
  };
}

// ---------------------------------------------------------------- telão e aluno
export async function lerSala(codigo) {
  const b = await conectar(); await b.identificar();
  const s = await b.ler('salas/' + codigo);
  if (!s || s.limpandoEm) return null;
  let info = {}; try { info = JSON.parse(s.info || '{}'); } catch {}
  if ((s.jogo || info.jogo) !== JOGO) return null;
  return { jogo: JOGO, liberada: info.liberada !== false, preparo: info.preparo === true && info.liberada === false };
}

export async function ouvirEstado(codigo, cb, erro) {
  const b = await conectar(); await b.identificar(codigo);
  return b.ouvir(`salas/${codigo}/pub/estado`, (d) => { if (d && d.j) { try {
    const e = JSON.parse(d.j);
    etapas.set(codigo, chaveEtapa(e));
    cb({ ...e, get desvioSala() { return desvio; } });
  } catch { /* publicação ilegível */ } } }, erro);
}

export async function marcarPresencaTelao(codigo) {
  const b = await conectar(); await b.identificar(codigo);
  const f = () => b.gravar(`salas/${codigo}/presenca/telao`, { em: b.agora() }).catch(() => {});
  // Um recibo do próprio telão fornece a referência de horário na reconexão.
  const sincronizar = async () => {
    const uid = await b.identificar(codigo);
    const inicio = Date.now();
    const id = await b.adicionar(`salas/${codigo}/pedidos`, { uid, tipo: 'aluno', j: '{"relogio":true}', em: b.agora() });
    let sair;
    const fim = setTimeout(() => sair?.(), 5000);
    sair = b.ouvir(`salas/${codigo}/respostas/${id}`, (d) => {
      if (!d) return;
      clearTimeout(fim); sair?.();
      const ms = d.em?.toMillis?.() ?? d.em;
      if (ms && Date.now() - inicio < 4000) desvio = ms - (inicio + Date.now()) / 2;
    });
  };
  f(); void sincronizar().catch(() => {});
  return setInterval(f, 10000);
}

export async function entrarNaSala(codigo, nome, reassumir, emoji = '') {
  const b = await conectar(); const uid = await b.identificar(codigo);
  const info = await lerSala(codigo);
  if (!info) throw new Error('Sala não encontrada. Confira o código.');
  // Quem conduz valida a entrada depois de verificar o vínculo anterior; fechar novas entradas não bloqueia retorno.
  const id = await b.adicionar(`salas/${codigo}/pedidos`, { uid, tipo: 'entrar', j: JSON.stringify({ nome, reassumir: !!reassumir, emoji }), em: b.agora() });
  return new Promise((resolve, reject) => {
    let off, timer;
    const limpar = () => { clearTimeout(timer); off?.(); };
    timer = setTimeout(() => { limpar(); reject(new Error('O professor não respondeu ainda. Tente de novo.')); }, 25000);
    off = b.ouvir(`salas/${codigo}/respostas/${id}`, (r) => {
      if (!r) { return; }
      limpar();
      if (!r.ok) { const e = new Error(r.erro || 'Não foi possível entrar.'); try { e.cod = JSON.parse(r.j).cod; } catch {} reject(e); } else resolve(JSON.parse(r.j).id);
    }, () => { limpar(); reject(new Error('Sem conexão. Tente de novo.')); });
  });
}

// R43: o celular de cada pessoa avisa que a tela está aberta (o professor vê "sem sinal" depois de 60 s)
export async function marcarPresencaAluno(codigo) {
  const b = await conectar(); const uid = await b.identificar(codigo);
  const f = () => { if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return; b.gravar(`salas/${codigo}/presenca/${uid}`, { em: b.agora() }).catch(() => {}); };
  f(); document.addEventListener('visibilitychange', f);
  return setInterval(f, 20000);
}

export async function enviarAcao(codigo, a) {
  const etapa = etapas.get(codigo);
  const b = await conectar(); const uid = await b.identificar(codigo);
  await b.adicionar(`salas/${codigo}/pedidos`, { uid, tipo: 'aluno', j: JSON.stringify({ a, etapa }), em: b.agora() });
}

export { conectar as banco };
