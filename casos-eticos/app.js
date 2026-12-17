/* Casos Éticos — motor do jogo (modelo de rotas e desfechos).
   Dados em casos.js (window.CASOS, window.TEMAS). Sem login: memória do navegador + código de jornada. */
(function () {
  'use strict';

  const CASOS = (window.CASOS || []).slice().sort((a, b) => a.id.localeCompare(b.id));
  const TEMAS = window.TEMAS || [];
  const app = document.getElementById('app');
  const stepsEl = document.getElementById('steps');

  const LENTES = {
    bonde: [
      ['U', 'Utilitarismo', 'pesa as consequências para todos os envolvidos'],
      ['V', 'Virtudes', 'pergunta o que faria uma pessoa íntegra e prudente naquele lugar'],
      ['I', 'Intenção', 'examina o motivo e o meio escolhido, não só o resultado'],
      ['E', 'Existencialismo', 'olha para a liberdade situada: o que você podia escolher e assumiu'],
      ['C', 'Complexidade', 'reconhece que vários bens reais estavam em jogo ao mesmo tempo']
    ],
    rel: [
      ['U', 'Utilitarismo', 'pesa as consequências para todos os envolvidos'],
      ['D', 'Deontologia', 'examina deveres, regras e compromissos assumidos'],
      ['V', 'Virtudes', 'pergunta o que faria uma pessoa íntegra e prudente'],
      ['Cu', 'Cuidado', 'olha para a relação e para quem está vulnerável'],
      ['J', 'Justiça e equidade', 'examina como riscos e benefícios foram distribuídos']
    ]
  };
  // As diferenças de ênfase aparecem na quantidade de consultas e na revisão final.
  const ENFASES = {
    escuta: 'De quem você ouviu a versão? Quem não teve oportunidade de falar?',
    argumentacao: 'Que dado sustentou a decisão? O que poderia levar você a mudar de ideia?',
    reparacao: 'Que efeito ainda pode ser reparado? Quem deveria participar desse próximo passo?'
  };
  const ORDEM_ENFASES = ['escuta', 'argumentacao', 'reparacao'];
  const ROTEIRO_OMISSAO = [
    'Havia um dever profissional de agir?',
    'A situação era conhecida ou previsível?',
    'A pessoa tinha competência e autoridade?',
    'Existiam alternativas menos danosas?',
    'O encaminhamento foi adequado e acompanhado?'
  ];
  const PASSOS_OL = ['Entrada', 'Consultas', 'Decisão', 'Consequências', 'Reflexão'];
  const PASSOS_TC = PASSOS_OL.slice(0, 4).concat('Capítulo 2', 'Reflexão');

  /* ---------- utilidades ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const porId = id => CASOS.find(c => c.id === id);
  const papelDe = (caso, id) => caso.papeis.find(p => p.id === id);
  const natureza = n => ({ vi: 'Vi', ouvi: 'Ouvi', interpretei: 'Interpretei' }[n] || n);
  function diaDoAno(d) { const ini = new Date(d.getFullYear(), 0, 0); return Math.floor((d - ini) / 86400000); }
  function topo() { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); } }

  // Embaralha uma vez por conjunto sem alterar os dados nem os vínculos das opções.
  function embaralhar(itens, chave) {
    if (!S.ordens.has(chave)) {
      const lista = itens.slice();
      for (let i = lista.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [lista[i], lista[j]] = [lista[j], lista[i]];
      }
      S.ordens.set(chave, lista);
    }
    return S.ordens.get(chave);
  }
  function rotulo(o, grupo) {
    const chave = [S.caso.id, grupo === 'cap2' ? '' : S.papel.id, grupo, o.id].join('/');
    return window.REDACAO_CASOS?.[chave] || o.texto;
  }

  /* ---------- memória do navegador ---------- */
  const CHAVE = 'casosEticos.v2';
  function ler() {
    try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { return {}; }
  }
  function gravar(m) { try { localStorage.setItem(CHAVE, JSON.stringify(m)); return true; } catch (e) { return false; } }
  function memoria() {
    const m = ler();
    m.visitados = m.visitados || [];
    m.caderno = m.caderno || [];
    m.oculos = m.oculos || {};
    m.recentes = m.recentes || [];
    return m;
  }
  const chavePersp = (casoId, p) => casoId + '|' + p.modo + ':' + p.papel;

  /* ---------- a roda ---------- */
  function perspectivas(caso) {
    return caso.papeis.map(p => ({ modo: 'ol', papel: p.id })).concat([{ modo: 'tc', papel: caso.trajetoria.protagonista }]);
  }
  function rodar(tema, agora) {
    const casos = CASOS.filter(c => c.tema === tema);
    if (!casos.length) return null;
    const m = memoria();
    const vistos = new Set(m.visitados);
    const n = casos.length;
    const P = 4;
    const k = agora.getMinutes() + diaDoAno(agora);
    const total = n * P * ORDEM_ENFASES.length;
    let primeiro = null;
    for (let s = 0; s < total; s++) {
      const kk = k + s;
      const caso = casos[kk % n];
      const ps = perspectivas(caso);
      const p = ps[Math.floor(kk / n) % ps.length];
      const enfase = ORDEM_ENFASES[Math.floor(kk / (n * P)) % ORDEM_ENFASES.length];
      const escolha = { caso, persp: p, enfase, k: kk };
      if (!primeiro) primeiro = escolha;
      if (!vistos.has(chavePersp(caso.id, p))) return escolha;
    }
    return primeiro;
  }
  function sortearParametros(caso, k) {
    const out = {};
    (caso.parametros || []).forEach((par, i) => {
      const op = par.opcoes[(k * 7 + i * 3 + caso.id.length) % par.opcoes.length];
      out[par.id] = op.valor;
    });
    return out;
  }
  function motivoDaRoda(caso, persp, m) {
    const p = papelDe(caso, persp.papel);
    const ja = m.visitados.some(v => v.startsWith(caso.id + '|'));
    if (m.visitados.includes(chavePersp(caso.id, persp))) return 'Você volta a este caso como ' + p.nome + '.';
    if (persp.modo === 'tc') return `Desta vez você acompanha a história em dois capítulos, como ${p.nome}. ${ja ? 'Você já esteve neste caso; agora vai ver o que as decisões produzem depois.' : 'As decisões voltam no capítulo seguinte.'}`;
    if (p.recebe) return `Desta vez você entra como ${p.nome}: ${ja ? 'você ainda não viveu este caso pelo lado de quem recebe a decisão.' : 'o lado de quem recebe a decisão.'}`;
    return `Desta vez você entra como ${p.nome}${ja ? ', um lugar que você ainda não ocupou neste caso.' : '.'}`;
  }

  /* ---------- código de jornada ---------- */
  const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  function gerarCodigo(m) {
    const bytes = m.recentes.slice(-6).map(v => {
      const [cid, pp] = v.split('|');
      const ci = CASOS.findIndex(c => c.id === cid);
      const caso = CASOS[ci];
      if (!caso) return null;
      const pi = perspectivas(caso).findIndex(p => p.modo + ':' + p.papel === pp);
      return ci * 4 + Math.max(0, pi);
    }).filter(b => b !== null);
    if (!bytes.length) return '';
    let bits = bytes.map(b => b.toString(2).padStart(8, '0')).join('');
    const soma = bytes.reduce((a, b) => a + b, 0) % 32;
    while (bits.length % 5) bits += '0';
    let s = '';
    for (let i = 0; i < bits.length; i += 5) s += B32[parseInt(bits.slice(i, i + 5), 2)];
    s = B32[bytes.length] + s + B32[soma];
    return s.match(/.{1,4}/g).join('-');
  }
  function lerCodigo(txt) {
    const s = String(txt || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
    if (s.length < 3) return null;
    const n = B32.indexOf(s[0]);
    const corpo = s.slice(1, -1);
    const soma = B32.indexOf(s[s.length - 1]);
    if (n < 1 || n > 6 || corpo.length !== Math.ceil(n * 8 / 5)) return null;
    let bits = '';
    for (const ch of corpo) { const v = B32.indexOf(ch); if (v < 0) return null; bits += v.toString(2).padStart(5, '0'); }
    const bytes = [];
    for (let i = 0; i < n; i++) bytes.push(parseInt(bits.slice(i * 8, i * 8 + 8), 2));
    if (/1/.test(bits.slice(n * 8)) || bytes.some(b => b >= CASOS.length * 4) ||
        bytes.reduce((a, b) => a + b, 0) % 32 !== soma) return null;
    return bytes.map(b => {
      const caso = CASOS[Math.floor(b / 4)];
      if (!caso) return null;
      const p = perspectivas(caso)[b % 4];
      return chavePersp(caso.id, p);
    }).filter(Boolean);
  }

  /* ---------- estado da partida ---------- */
  let S = null;
  function novaPartida(caso, persp, enfase, k) {
    S = {
      caso, persp, modo: persp.modo, papel: papelDe(caso, persp.papel), enfase, k,
      params: sortearParametros(caso, k),
      impulso: null, consultadas: [], ordens: new Map(), caminho: [], marcas: [],
      desfecho: null, cap2: null, carimbo: 'EM ABERTO'
    };
    const m = memoria();
    S.motivo = motivoDaRoda(caso, persp, m);
    telaEntrada();
  }
  const valor = obj => (obj && typeof obj === 'object' && !Array.isArray(obj)) ? (obj[Object.values(S.params)[0]] || Object.values(obj)[0]) : obj;
  function fontesDoPapel() {
    return S.caso.fontes.filter(f => (f.papeis || []).includes(S.papel.id) && (!f.so_se || Object.values(S.params).includes(f.so_se)));
  }
  const consultaveis = () => fontesDoPapel().filter(f => f.natureza !== 'interpretei');
  const leiturasProprias = () => fontesDoPapel().filter(f => f.natureza === 'interpretei');
  const maxConsultas = () => (S.papel.consultas_max || 3) + (S.enfase === 'escuta' ? 1 : 0);

  function passos(i) {
    const lista = S && S.modo === 'tc' ? PASSOS_TC : PASSOS_OL;
    document.body.classList.toggle('em-jogo', Boolean(S));
    document.getElementById('atalhos').hidden = Boolean(S);
    stepsEl.setAttribute('aria-label', i >= 0 ? 'Etapa ' + (i + 1) + ' de ' + lista.length : 'Etapas');
    stepsEl.innerHTML = S && i >= 0 ? lista.map((t, j) => `<li class="${j < i ? 'done' : j === i ? 'current' : ''}" ${j === i ? 'aria-current="step"' : ''}><span>${j + 1}/${lista.length} · </span>${esc(t)}</li>`).join('') : '';
    /* progressão explicativa: uma janela por etapa (guia.js + guia-etapas.js) */
    if (i === -2) window.guiaCasosEticos?.sem();
    else if (window.guiarCasos) window.guiarCasos(S ? S.modo : null, i);
  }
  function marca() {
    document.getElementById('brandTitle').textContent = S ? S.caso.titulo : 'Entre o impulso e a escolha';
    document.getElementById('brandSub').textContent = S ? (TEMAS[S.caso.tema - 1] || {}).nome || '' : 'Deliberar sobre condutas, perspectivas e responsabilidades';
  }

  /* ---------- envelope (registro da investigação) ---------- */
  function recuperarCaso() {
    const contexto = (S.caso.parametros || []).map(p => p.opcoes.find(o => o.valor === S.params[p.id]))
      .filter(Boolean).map(o => '<p>' + esc(o.texto) + '</p>').join('');
    return `<details class="ficha"><summary>Rever a situação e as consultas (${S.consultadas.length})</summary>
      <p>${esc(S.caso.situacao)}</p>${contexto}
      <p><b>${esc(S.papel.nome)}</b> · ${esc(S.papel.apresentacao)}</p>
      ${S.papel.fala ? '<p>' + esc(S.papel.fala) + '</p>' : ''}
      ${envelope()}</details>`;
  }

  function envelope(opts) {
    opts = opts || {};
    const cons = S.consultadas.map(id => S.caso.fontes.find(f => f.id === id)).filter(Boolean);
    const vistas = cons.filter(f => f.natureza === 'vi');
    const ouvidas = cons.filter(f => f.natureza === 'ouvi');
    const linhas = arr => arr.length ? arr.map(t => `<div class="nb-entry">${t}</div>`).join('') : '<div class="nb-empty">Ainda não investigado.</div>';
    const registro = f => `<b class="nb-origin">${esc(f.quem)}</b>${esc(f.texto)}`;
    const fatos = vistas.map(registro);
    const vozes = ouvidas.map(registro);
    const resp = opts.final ? S.caso.piso.map(esc) : [];
    const abertas = leiturasProprias().map(f => {
      if (!opts.final) return esc(f.texto);
      const corrigida = [].concat(f.corrigida_por || []).some(id => S.consultadas.includes(id));
      return corrigida ? `${esc(f.texto)} <span class="nb-fix">Compare com a fonte que você consultou.</span>` : `${esc(f.texto)} <span class="nb-fix">Ainda não conferida.</span>`;
    });
    if (S.desfecho && opts.final) abertas.push(esc(desfechoAtual().em_aberto));
    const rota = opts.rota ? `<div class="stamp stamp-rota">${esc(opts.rota)}</div>` : '';
    return `<div class="notebook envelope" aria-label="Registro da investigação">
      <div class="notebook-head">
        <div><div class="notebook-title">Registro da investigação</div>
        <div class="notebook-sub">${esc(S.caso.titulo)} · ${esc(S.papel.nome)}</div></div>
        <div class="stamp-col"><div class="stamp ${S.desfecho ? 'closed' : ''}">${esc(S.carimbo)}</div>${rota}</div>
      </div>
      <div class="notebook-body">
        <div><div class="nb-section-label">Fatos observados</div><div class="nb-entries">${linhas(fatos)}</div></div>
        <div><div class="nb-section-label">Vozes envolvidas</div><div class="nb-entries">${linhas(vozes)}</div></div>
        ${opts.final ? `<div><div class="nb-section-label">Responsabilidades</div><div class="nb-entries">${linhas(resp)}</div></div>` : ''}
        <div><div class="nb-section-label">Primeiras impressões${opts.final ? ' e questões em aberto' : ''}</div><div class="nb-entries">${linhas(abertas)}</div></div>
      </div>
    </div>`;
  }

  /* ---------- modais ---------- */
  const modal = document.getElementById('modal');
  const modalBody = document.getElementById('modalBody');
  function abrirModal(html) { modalBody.innerHTML = html; modal.hidden = false; const b = modal.querySelector('button, [tabindex]'); if (b) b.focus(); }
  function fecharModal() { modal.hidden = true; modalBody.innerHTML = ''; }
  document.getElementById('modalClose').addEventListener('click', fecharModal);
  modal.addEventListener('click', e => { if (e.target === modal) fecharModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) fecharModal(); });
  function mapaAtores() {
    abrirModal(`<div class="kicker">Mapa de atores</div><h2 class="professor-title" id="modalTitle">Quem tem poder, quem está exposto, quem foi ouvido</h2>
      <div class="mapa">${S.caso.mapa_atores.map(a => `<div class="mapa-item"><div class="cast-role">${esc(a.quem)}</div><div class="cast-name">${esc(a.nome)}</div>
      <div class="mapa-linha"><span>Poder</span><b>${esc(a.poder)}</b></div><div class="mapa-linha"><span>Exposição</span><b>${esc(a.exposicao)}</b></div>
      <div class="cast-desc">${esc(a.ouvido)}</div></div>`).join('')}</div>`);
  }
  function matriz(opcao) {
    abrirModal(`<div class="kicker">Matriz intenção–meio–consequência</div><h2 class="professor-title" id="modalTitle">Reveja a sua decisão</h2>
      <div class="matriz"><div><b>Intenção</b><p>O que queria alcançar com essa escolha?</p></div>
      <div><b>Meio</b><p>${esc(opcao.texto)}</p></div>
      <div><b>Consequências previsíveis</b><p>Quem ganhou, quem perdeu e o que era previsível? Pense em ${esc(S.caso.mapa_atores.filter(a => /alta/i.test(a.exposicao)).map(a => a.nome).join(', ') || 'quem está mais exposto')}.</p></div></div>
      <p class="source-guidance">Quais efeitos só ficaram claros depois?</p>`);
  }

  /* ---------- telas ---------- */
  function telaTemas() {
    S = null; marca(); passos(-1);
    const m = memoria();
    app.innerHTML = `<section class="screen active">
      <div class="kicker">Escolha o campo do caso</div>
      <h1 class="case-title">Onde a decisão ética acontece?</h1>
      <p class="lede theme-intro">Escolha um tema. Cada vez que você entra, o caso e o lugar de onde você o vive mudam.</p>
      <div class="theme-grid">${TEMAS.map((t, i) => {
        const tot = CASOS.filter(c => c.tema === i + 1).length;
        const vistos = new Set(m.visitados.filter(v => porId(v.split('|')[0]) && porId(v.split('|')[0]).tema === i + 1));
        return `<button class="theme-btn" type="button" data-tema="${i + 1}" ${tot ? '' : 'disabled'}>
          <span class="theme-name">${esc(t.nome)}</span>
          <span class="theme-desc">${esc(t.desc)} · ${tot} casos${vistos.size ? ` · ${vistos.size} de ${tot * 4} perspectivas vividas` : ''}</span></button>`;
      }).join('')}</div>
      <div class="btn-row">
        <button class="btn ghost" type="button" data-act="codigo">Tenho um código de jornada</button>
        <button class="btn ghost" type="button" data-act="caderno" ${m.caderno.length ? '' : 'disabled'}>Meu caderno de decisões</button>
      </div>
    </section>`;
    app.querySelectorAll('[data-tema]').forEach(b => b.addEventListener('click', () => {
      const r = rodar(Number(b.dataset.tema), new Date());
      if (r) novaPartida(r.caso, r.persp, r.enfase, r.k);
    }));
    app.querySelector('[data-act=codigo]').addEventListener('click', telaCodigo);
    app.querySelector('[data-act=caderno]').addEventListener('click', telaCaderno);
    topo();
  }

  function telaCodigo() {
    abrirModal(`<div class="kicker">Código de jornada</div><h2 class="professor-title" id="modalTitle">Continuar de onde parou</h2>
      <p class="professor-copy">Digite o código que apareceu no fim do seu último episódio. Ele guarda só os lugares que você já viveu, sem nome nem dados pessoais.</p>
      <div class="professor-field"><label class="professor-label" for="cod">Código</label><input class="professor-password" id="cod" autocomplete="off" maxlength="40" placeholder="Ex.: 3K2P-8QXA-T"></div>
      <div class="professor-actions"><button class="btn" type="button" id="codOk">Continuar</button></div>
      <p class="professor-status" id="codSt" aria-live="polite"></p>`);
    document.getElementById('codOk').addEventListener('click', () => {
      const lista = lerCodigo(document.getElementById('cod').value);
      const st = document.getElementById('codSt');
      if (!lista) { st.textContent = 'Código não reconhecido. Confira as letras e os números.'; st.classList.add('error'); return; }
      const m = memoria();
      lista.forEach(v => { if (!m.visitados.includes(v)) m.visitados.push(v); });
      m.recentes = lista.slice();
      gravar(m);
      st.classList.remove('error');
      st.textContent = `Pronto: ${lista.length} ${lista.length === 1 ? 'perspectiva recuperada' : 'perspectivas recuperadas'}. A roda vai levar você a lugares novos.`;
    });
  }

  function telaEntrada() {
    marca(); passos(0);
    const c = S.caso, p = S.papel;
    const tc = S.modo === 'tc';
    app.innerHTML = `<section class="screen active">
      <div class="kicker">${tc ? 'Trajetórias cruzadas · capítulo 1' : 'Outros lugares'}</div>
      <h1 class="case-title">${esc(c.gancho)}</h1>
      <p class="roda-motivo">${esc(S.motivo)}</p>
      <p class="lede">${esc(c.situacao)}</p>
      ${(c.parametros || []).map(par => { const op = par.opcoes.find(o => o.valor === S.params[par.id]); return op ? `<p class="lede param">${esc(op.texto)}</p>` : ''; }).join('')}
      <div class="papel-card"><div class="cast-role">Seu lugar: ${esc(p.papel)}</div><div class="cast-name">${esc(p.nome)}</div>
        <p class="cast-desc">${esc(p.apresentacao)}</p><p class="papel-fala">${esc(String(p.fala || '').replace(/^["“'”\s]+|["”'“\s]+$/g, ''))}</p></div>
      <h2 class="section-title">Sua primeira reação</h2>
      <p class="source-guidance">${esc(p.impulso.pergunta)}</p>
      <div class="decision-grid">${embaralhar(p.impulso.opcoes, 'impulso').map((o, i) => `<button class="decision-card" type="button" data-imp="${esc(o.id)}"><span class="decision-letter">${String.fromCharCode(65 + i) || ''}</span><span class="decision-title">${esc(rotulo(o, 'impulso'))}</span></button>`).join('')}</div>
      <div class="btn-row"><button class="btn ghost" type="button" data-act="voltar">Voltar aos temas</button></div>
    </section>`;
    app.querySelectorAll('[data-imp]').forEach(b => b.addEventListener('click', () => {
      const escolha = p.impulso.opcoes.find(o => o.id === b.dataset.imp);
      const texto = rotulo(escolha, 'impulso');
      S.impulso = { ...escolha, texto, eco: texto === escolha.texto ? escolha.eco : '' };
      telaInvestigacao(); topo();
    }));
    app.querySelector('[data-act=voltar]').addEventListener('click', telaTemas);
    topo();
  }

  function telaInvestigacao() {
    passos(1);
    const lista = consultaveis();
    const max = maxConsultas();
    const usadas = S.consultadas.length;
    const fim = usadas >= max || usadas >= lista.length;
    app.innerHTML = `<section class="screen active">
      <div class="kicker">Investigação</div>
      <h1 class="case-title">O que você quer consultar?</h1>
      <p class="lede">Cada fonte conta uma vez. Você pode decidir com o que já sabe.</p>
      <div class="btn-row slim"><button class="btn" type="button" data-act="seguir">Ir à decisão</button></div>
      <div class="investig-layout">
        <div class="source-panel">
          <div class="investigation-meter"><span>Consultas</span><b>${usadas} de ${Math.min(max, lista.length)}</b></div>
          <div class="clue-list">${lista.map(f => {
            const aberta = S.consultadas.includes(f.id);
            const bloq = !aberta && fim;
            return `<button class="clue ${aberta ? 'unlocked' : ''} ${bloq ? 'locked' : ''}" type="button" data-f="${esc(f.id)}" ${bloq || aberta ? 'aria-disabled="true"' : ''}>
              <div class="clue-top"><span class="clue-style">${natureza(f.natureza)}</span>${aberta ? '<span class="clue-check">consultada</span>' : ''}</div>
              <div class="clue-title">${esc(f.quem)}</div>
              ${aberta ? `<div class="clue-feedback">${esc(f.texto)}</div>` : bloq ? '<div class="clue-locked-copy">Sem tempo para esta consulta.</div>' : ''}
            </button>`;
          }).join('')}</div>
        </div>
        <div>${recuperarCaso()}</div>
      </div>
      <div class="btn-row"><button class="btn" type="button" data-act="seguir">Ir à decisão</button></div>
    </section>`;
    app.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => {
      if (b.getAttribute('aria-disabled')) return;
      S.consultadas.push(b.dataset.f);
      telaInvestigacao();
      const aberta = Array.from(app.querySelectorAll('[data-f]')).find(el => el.dataset.f === b.dataset.f);
      aberta?.focus({ preventScroll: true });
      aberta?.scrollIntoView({ block: 'nearest' });
    }));
    app.querySelectorAll('[data-act=seguir]').forEach(b => b.addEventListener('click', () => telaDecisao(S.papel.inicio)));
  }

  function disponivel(o) {
    if (o.requer && !o.requer.every(id => S.consultadas.includes(id))) return false;
    if (o.requer_algum && !o.requer_algum.some(id => S.consultadas.includes(id))) return false;
    if (o.exclui_se && o.exclui_se.some(id => S.consultadas.includes(id))) return false;
    return true;
  }

  function telaDecisao(noId) {
    passos(2);
    const no = S.papel.nos[noId];
    const opcoes = embaralhar(no.opcoes.filter(disponivel), 'decisao-' + noId);
    app.innerHTML = `<section class="screen active acao">
      <div class="cenario"><div class="kicker">Decisão · ${esc(S.papel.nome)}</div>
      <h1 class="case-title">Como você vai agir?</h1>
      <p class="lede">${esc(valor(no.texto))}</p>
      ${recuperarCaso()}</div>
      <div><div class="decision-grid">${opcoes.map((o, i) => `<button class="decision-card" type="button" data-o="${esc(o.id)}" aria-pressed="false"><span class="decision-letter">${String.fromCharCode(65 + i)}</span><span class="decision-title">${esc(rotulo(o, 'decisao'))}</span></button>`).join('')}</div>
      <div class="btn-row"><button class="btn" type="button" id="jOk" disabled>Confirmar o que faço</button></div></div>
    </section>`;
    const ok = document.getElementById('jOk');
    let selecionada;
    app.querySelectorAll('[data-o]').forEach(b => b.addEventListener('click', () => {
      selecionada = opcoes.find(o => o.id === b.dataset.o);
      app.querySelectorAll('[data-o]').forEach(x => {
        x.classList.toggle('selected', x === b);
        x.setAttribute('aria-pressed', String(x === b));
      });
      ok.disabled = false;
    }));
    ok.addEventListener('click', () => {
      if (!selecionada || ok.disabled) return;
      ok.disabled = true;
      const o = { ...selecionada, texto: rotulo(selecionada, 'decisao') };
      S.caminho.push({ no: noId, opcao: o });
      (o.marca || []).forEach(mk => { if (!S.marcas.includes(mk)) S.marcas.push(mk); });
      S.carimbo = 'DECIDIDO';
      const alvo = valor(o.vai);
      const seguir = () => { if (S.papel.nos[alvo]) telaDecisao(alvo); else { S.desfecho = alvo; telaDesfecho(); } };
      if (o.resposta && valor(o.resposta.texto)) telaResposta(o.resposta, seguir);
      else seguir();
    });
    topo();
  }

  function telaResposta(r, seguir) {
    passos(2);
    app.innerHTML = `<section class="screen active">
      <div class="kicker">Resposta</div>
      <h1 class="case-title">${esc(r.quem)} responde</h1>
      <div class="voz outra"><div class="voz-quem">${esc(r.quem)}</div><p class="lede">${esc(valor(r.texto))}</p></div>
      <div class="btn-row"><button class="btn" type="button" id="rSeg">Continuar</button></div>
      ${recuperarCaso()}
    </section>`;
    document.getElementById('rSeg').addEventListener('click', seguir);
    topo();
  }

  const valeParam = l => !l.so_se || Object.values(S.params).includes(l.so_se);
  const desfechoAtual = () => S.caso.desfechos[S.desfecho];
  function leituraDoPercurso() {
    const cand = S.caso.leituras_percurso.filter(l => l.desfecho === S.desfecho && l.papel === S.papel.id && l.marcas.every(m => S.marcas.includes(m)) && valeParam(l));
    cand.sort((a, b) => b.marcas.length - a.marcas.length);
    return cand[0] || { carimbo_rota: 'SEU PERCURSO', texto: 'Você chegou aqui pelas escolhas que fez.' };
  }

  function telaDesfecho() {
    passos(3);
    const tc = S.modo === 'tc';
    const d = desfechoAtual();
    S.carimbo = tc ? 'CAPÍTULO 1' : d.carimbo;
    app.innerHTML = `<section class="screen active">
      <div class="kicker">Consequência</div>
      <h1 class="case-title">O que aconteceu?</h1>
      <div class="desfecho"><p class="lede">${esc(d.texto)}</p></div>
      <div class="btn-row"><button class="btn" type="button" id="seguir">${tc ? 'Acompanhar o segundo capítulo' : 'Fechamento'}</button></div>
    </section>`;
    document.getElementById('seguir').addEventListener('click', tc ? telaCapitulo2 : telaFinal);
    topo();
  }

  function telaCapitulo2() {
    passos(4);
    const c2 = S.caso.trajetoria.capitulo2;
    const opcoesC2 = embaralhar(c2.opcoes.filter(o => !o.so_apos || o.so_apos.includes(S.desfecho)), 'cap2');
    app.innerHTML = `<section class="screen active">
      <div class="kicker">Trajetórias cruzadas · capítulo 2</div>
      <h1 class="case-title">${esc(c2.titulo)}</h1>
      <p class="lede">${esc(valor(c2.abertura[S.desfecho]))}</p>
      <p class="enfase">${esc(c2.pressao)}</p>
      ${recuperarCaso()}
      <div class="decision-grid">${opcoesC2.map((o, i) => `<button class="decision-card" type="button" data-c="${esc(o.id)}"><span class="decision-letter">${String.fromCharCode(65 + i)}</span><span class="decision-title">${esc(rotulo(o, 'cap2'))}</span></button>`).join('')}</div>
      <div id="c2Ret"></div>
    </section>`;
    app.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => {
      const o = opcoesC2.find(x => x.id === b.dataset.c);
      S.cap2 = { ...o, texto: rotulo(o, 'cap2') };
      app.querySelectorAll('[data-c]').forEach(x => x.disabled = true);
      b.classList.add('selected');
      const d = c2.desfechos[o.vai];
      const txt = valor((d.por_desfecho && d.por_desfecho[S.desfecho]) || d.texto);
      document.getElementById('c2Ret').innerHTML = `<div class="desfecho"><div class="stamp big closed">${esc(d.carimbo)}</div><p class="lede">${esc(txt)}</p></div>
        <div class="btn-row"><button class="btn" type="button" id="irFim">Fechamento</button></div>`;
      document.getElementById('irFim').addEventListener('click', telaFinal);
      document.getElementById('c2Ret').scrollIntoView({ block: 'nearest' });
    }));
    topo();
  }

  /* ---------- escalas ---------- */
  function somar(escala) {
    const lentes = LENTES[escala];
    const ops = S.caminho.map(x => x.opcao).concat(S.cap2 ? [S.cap2] : []);
    const tot = {}, melhor = {};
    lentes.forEach(([k]) => { tot[k] = 0; melhor[k] = null; });
    ops.forEach(o => lentes.forEach(([k]) => {
      const v = (o[escala] || {})[k] || 0;
      tot[k] += v;
      if (v > 0 && (!melhor[k] || v > melhor[k].v)) melhor[k] = { v, por: o.por_que };
    }));
    const n = Math.max(1, ops.length);
    return lentes.map(([k, nome, def]) => ({ k, nome, def, valor: tot[k] / (2 * n), por: melhor[k] && melhor[k].por }));
  }
  function radar(pontos, titulo) {
    const N = pontos.length, R = 88, cx = 190, cy = 130;
    const ang = i => -Math.PI / 2 + i * 2 * Math.PI / N;
    const xy = (i, r) => [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))];
    const aneis = [0.25, 0.5, 0.75, 1].map(f => `<polygon points="${pontos.map((_, i) => xy(i, R * f).join(',')).join(' ')}" class="r-anel"/>`).join('');
    const eixos = pontos.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${xy(i, R)[0]}" y2="${xy(i, R)[1]}" class="r-eixo"/>`).join('');
    const vals = pontos.map((p, i) => xy(i, R * (0.5 + p.valor / 2)).join(',')).join(' ');
    const rot = pontos.map((p, i) => { const [x, y] = xy(i, R + 18); return `<text x="${x}" y="${y}" class="r-rot" text-anchor="${x < cx - 5 ? 'end' : x > cx + 5 ? 'start' : 'middle'}">${esc(p.nome)}</text>`; }).join('');
    return `<figure class="radar"><svg viewBox="0 0 380 270" role="img" aria-label="${esc(titulo)}">${aneis}${eixos}<polygon points="${pontos.map((_, i) => xy(i, R * 0.5).join(',')).join(' ')}" class="r-meio"/><polygon points="${vals}" class="r-val"/>${rot}</svg><figcaption>${esc(titulo)}</figcaption></figure>`;
  }
  function destaque(pontos) {
    const max = Math.max(...pontos.map(p => p.valor));
    if (pontos.every(p => p.valor === max)) return 'Os cinco eixos têm o mesmo peso neste percurso.';
    if (max <= 0) return 'O roteiro aponta custos nas escolhas. Examine as lentes em separado.';
    const nomes = pontos.filter(p => p.valor === max).map(p => p.nome);
    return (nomes.length === 1 ? 'Maior peso em ' : 'Pesos máximos iguais em ') + nomes.join(', ') + '.';
  }
  function leituraLentes(pontos) {
    return `<div><p class="lede">${esc(destaque(pontos))}</p>
      <p class="source-guidance">Os pesos pertencem às ações do roteiro. São uma hipótese para discutir, sem nota. A linha pontilhada indica zero. Para dentro aparecem custos e, para fora, razões favoráveis.</p>
      <details class="lentes-det"><summary>O que cada lente considerou</summary><ul class="lentes">${pontos.map(p => `<li><b>${esc(p.nome)}</b> · ${esc(p.def)}. ${p.por && p.valor > 0 ? esc(p.por) : p.valor < 0 ? 'Esta lente aponta um custo da escolha.' : 'Saldo nulo no percurso.'}</li>`).join('')}</ul></details>
      <p>Seu motivo coincide com essa leitura? Que razão o gráfico deixou de fora?</p></div>`;
  }

  function registrar(pontos, escala) {
    const m = memoria();
    const k = chavePersp(S.caso.id, S.persp);
    if (!m.visitados.includes(k)) m.visitados.push(k);
    m.recentes.push(k);
    m.recentes = m.recentes.slice(-6);
    m.oculos[S.caso.id] = m.oculos[S.caso.id] || {};
    m.oculos[S.caso.id][S.modo] = { escala, pontos: pontos.map(p => ({ k: p.k, nome: p.nome, valor: p.valor })), desfecho: S.desfecho };
    // A memória automática guarda a progressão e as lentes, não as respostas pessoais.
    gravar(m);
    return m;
  }

  function guardarNoCaderno() {
    const m = memoria();
    const selecionado = id => document.getElementById(id)?.value.trim() || '';
    const notas = decisoesDoDiario().map(({no, opcao}, i) => {
      const marca = selecionado('dec-' + i);
      const fontes = Array.from(document.querySelectorAll('[name="apoio-' + i + '"]:checked'), b => b.value);
      return { no, opcao: opcao.id, decisivo: marca === '' ? null : S.caso.decisivos[Number(marca)],
        apoio: fontes[0] || null, fontes, frase: selecionado('mot-' + i),
        comparacao: fontes.length >= 2 ? selecionado('comparacao-' + i) : '' };
    });
    const registro = {
      quando: S.quando, caso: S.caso.id, titulo: S.caso.titulo, modo: S.modo, papel: S.papel.nome,
      impulso: S.impulso.texto, decisoes: S.caminho.map(x => x.opcao.texto), justificativas: notas,
      intencao: selecionado('intencao'), desfecho: desfechoAtual().carimbo, rota: leituraDoPercurso().carimbo_rota,
      mudaria: selecionado('mudaria'), porque: selecionado('mTxt'), assumo: selecionado('assumo'),
      tc: S.modo === 'tc' ? { proteger: selecionado('q1'), custo: selecionado('q2'), reduzir: selecionado('q3') } : null,
      cap2Acao: S.cap2?.texto, cap2: S.cap2 ? S.caso.trajetoria.capitulo2.desfechos[S.cap2.vai].carimbo : null
    };
    m.caderno = m.caderno.filter(r => r.quando !== S.quando || r.caso !== S.caso.id);
    m.caderno.push(registro);
    m.caderno = m.caderno.slice(-80);
    document.getElementById('salvo').textContent = gravar(m)
      ? 'Guardado neste navegador. Outra pessoa que use o aparelho poderá abrir seu caderno.'
      : 'O navegador não permitiu salvar. Suas notas continuam nesta tela.';
  }

  function verificado() {
    const fontes = consultaveis();
    const t = S.papel.tarefa || S.caso.tarefa;
    const referencia = t.opcoes.find(o => o.id === 'certa');
    const duvidas = t.opcoes.filter(o => o !== referencia && o.id !== 'nao_sei');
    const atribuir = f => {
      const ids = [].concat(f.corrigida_por || []);
      const origem = fontes.filter(fonte => ids.includes(fonte.id));
      return `<p><b>Impressão do personagem</b> · ${esc(f.texto)}</p>${origem.map(fonte =>
        `<p><b>${S.consultadas.includes(fonte.id) ? 'Você abriu' : 'Ficou sem consulta'}</b> · ${esc(fonte.quem)}<br>${esc(fonte.texto)}</p>`).join('')}`;
    };
    // Pergunta aberta. Nenhuma resposta é inferida a partir da quantidade de cliques.
    return `<details class="ficha"><summary>O que as fontes permitem afirmar?</summary>
      <p>Você abriu ${S.consultadas.length} de ${fontes.length} fontes. Quais informações têm origens diferentes? E quais repetem o mesmo relato?</p>
      <p class="lede">${esc(t.pergunta)}</p>
      <details class="ficha"><summary>Conferir documentos e relatos</summary>
        ${leiturasProprias().map(atribuir).join('')}
        ${fontes.map(f => `<details><summary>${S.consultadas.includes(f.id) ? 'Consultada' : 'Não consultada'} · ${esc(f.quem)}</summary><p>${esc(f.texto)}</p></details>`).join('')}
      </details>
      <details class="ficha"><summary>Ver a leitura do roteiro</summary>
        <p>${esc(referencia.texto)}</p>
        <p>${esc(referencia.retorno)}</p>
        <p>Se faltou informação, o que você ainda precisaria apurar?</p>
        ${duvidas.map(o => `<details><summary>${esc(o.texto)}</summary><p>${esc(o.retorno)}</p></details>`).join('')}
      </details></details>`;
  }

  function decisoesDoDiario() {
    return S.cap2 ? S.caminho.concat({ no: 'cap2', opcao: S.cap2 }) : S.caminho;
  }

  function justificativas() {
    const fontes = consultaveis().filter(f => S.consultadas.includes(f.id));
    return decisoesDoDiario().map(({opcao}, i) => `<div class="anotacao">
      <p><b>${i + 1}.</b> ${esc(opcao.texto)}</p>
      <label class="professor-label" for="mot-${i}">O que pesou para você naquele instante?</label>
      <textarea id="mot-${i}" rows="2" maxlength="300" autocomplete="off"></textarea>
      <label class="professor-label" for="dec-${i}">Qual aspecto fez diferença?</label>
      <select id="dec-${i}"><option value="">Só a minha leitura</option>${S.caso.decisivos.map((d, n) => `<option value="${n}">${esc(d)}</option>`).join('')}</select>
      ${fontes.length ? `<fieldset><legend>Que fontes apoiaram essa decisão, se alguma?</legend>
        ${fontes.map(f => `<label class="apoio"><input type="checkbox" name="apoio-${i}" value="${esc(f.id)}"> ${esc(f.quem)}</label>`).join('')}</fieldset>
        <div id="grupo-${i}" hidden>
          <details><summary>Reler as fontes marcadas</summary><div id="fontes-${i}"></div></details>
          <label class="professor-label" for="comparacao-${i}">Em que ponto essas fontes se confirmam, se contradizem ou repetem o mesmo relato?</label>
          <textarea id="comparacao-${i}" rows="2" maxlength="400" autocomplete="off"></textarea>
        </div>` : '<p>Você seguiu sem abrir fontes. Que informação sobre o caso fez diferença?</p>'}
      <button class="btn ghost" type="button" data-matriz="${i}">Rever intenção, meios e efeitos</button>
    </div>`).join('');
  }

  function compararFontes(i) {
    const grupo = document.getElementById('grupo-' + i);
    const ids = Array.from(app.querySelectorAll('[name="apoio-' + i + '"]:checked'), b => b.value);
    grupo.hidden = ids.length < 2;
    document.getElementById('fontes-' + i).innerHTML = consultaveis().filter(f => ids.includes(f.id))
      .map(f => `<p><b>${esc(f.quem)}</b> · ${esc(f.texto)}</p>`).join('');
  }

  function conselho() {
    const base = S.caso.conselho[S.desfecho];
    const c = base.por_papel?.[S.papel.id] || base;
    const e = S.caso.e_se;
    return `<details class="ficha"><summary>Conselho das Vozes e contraponto</summary>
      <p class="lede">${esc(c.objecao)}</p>
      <details><summary>Ouvir outra leitura</summary><p>${esc(c.segunda)}</p></details>
      <p>O que você responderia? Compare com estas réplicas.</p>
      ${c.replicas.map(r => `<details><summary>${esc(r.texto)}</summary><p>${esc(r.retorno)}</p></details>`).join('')}
      <h2 class="section-title">${esc(e.texto)}</h2>
      <p>Você manteria a decisão? Que diferença esse fato faria?</p>
      <details><summary>Explorar o contraponto</summary><p>${esc(e.reflexao)}</p></details>
    </details>`;
  }

  function roteiroPessoal() {
    return `<details class="ficha"><summary>Entre o impulso e a escolha · roteiro pessoal</summary>
      <p>Escolha uma pergunta para pensar em particular. Também pode deixar para depois.</p>
      <ul class="perguntas">
        <li>O que despertou sua primeira vontade de agir? O que na sua experiência pode ter influenciado essa leitura?</li>
        <li>Quais fatos você conhecia? O que era suposição?</li>
        <li>Quem podia ser afetado? Quem tinha poder para interferir? Que medos e interesses entraram em jogo?</li>
        <li>Que opções percebeu, inclusive aguardar ou encaminhar? O que estava ao seu alcance naquele momento?</li>
        <li>Que direitos, deveres e riscos estavam envolvidos?</li>
        <li>O que queria alcançar e por que isso importava? O que fez de fato? Quem sentiu os efeitos?</li>
        <li>Quando a emoção ajudou a perceber a necessidade de alguém? Onde teria cabido mais empatia?</li>
        <li>Em que momento a rapidez veio da experiência? Alguma escolha foi precipitada?</li>
        <li>Como justificaria a escolha a quem foi afetado por ela?</li>
        <li>Qual efeito era previsível? O que faria diferente e como acompanharia as consequências?</li>
      </ul>
      <p><b>Para levar à prática</b> · ${esc(ENFASES[S.enfase])}</p>
      <small>Adaptado de <cite>Entre o impulso e a escolha</cite>, do Prof. Dr. Mário César Nascimento, 2026.</small>
    </details>`;
  }

  function conceitos() {
    return `<details class="ficha"><summary>Da situação aos conceitos</summary>
      <p><b>Desejo, consciência e vontade.</b> Compare a primeira reação com o que percebeu e decidiu sustentar, modificar ou conter. O que se tornou ação?</p>
      <p><b>Liberdade situada.</b> O vínculo com o grupo, o receio de perder uma oportunidade, um prazo ou a falta de uma prova podem mudar as alternativas disponíveis.</p>
      <p><b>Intenção e motivo.</b> O objetivo é o que se quer alcançar. O motivo é a razão de buscar esse objetivo. A mesma conduta pode ter motivos diferentes.</p>
      <p><b>Conduta e consequência.</b> Que meios usou? Compare o efeito real com o esperado. Um dano foi desejado, usado como meio ou previsto apesar das tentativas de reduzi-lo?</p>
      <button class="btn ghost" type="button" data-act="mapa">Abrir mapa dos envolvidos</button>
      <details class="interpretar"><summary>Ação, omissão e responsabilidade</summary>
        <p>Deixar de agir também pode gerar responsabilidade quando havia dever, conhecimento e possibilidade razoável de intervir. Ao encaminhar a outra pessoa, o que ainda cabia a você acompanhar?</p>
        ${decisoesDoDiario().filter(x => (x.opcao.marca || []).includes('omissao')).map(x => `<p>Reveja este momento · ${esc(x.opcao.texto)}</p>`).join('')}
        <ol class="perguntas">${ROTEIRO_OMISSAO.map(q => `<li>${esc(q)}</li>`).join('')}</ol>
      </details>
    </details>`;
  }

  function vividos(m) {
    const ps = perspectivas(S.caso);
    const feitos = ps.filter(p => m.visitados.includes(chavePersp(S.caso.id, p)));
    const nome = p => p.modo === 'tc' ? 'Trajetória · ' + papelDe(S.caso, p.papel).nome : papelDe(S.caso, p.papel).nome;
    const carimbos = m.caderno.filter(e => e.caso === S.caso.id).map(e => e.desfecho);
    return `<div class="vividos"><div class="cast-role">Lugares vividos neste caso: ${feitos.length} de ${ps.length}</div>
      <div class="vividos-lista">${ps.map(p => `<span class="vivido ${feitos.includes(p) ? 'sim' : ''}">${esc(nome(p))}</span>`).join('')}</div>
      ${carimbos.length ? `<div class="vividos-carimbos">${[...new Set(carimbos)].map(c => `<span class="stamp mini closed">${esc(c)}</span>`).join(' ')}</div>` : ''}
      ${feitos.length < ps.length ? '<p class="source-guidance">Na próxima entrada, a roda leva você a um lugar que ainda não viveu.</p>' : ''}</div>`;
  }

  function telaFinal() {
    const tc = S.modo === 'tc';
    passos(tc ? 5 : 4);
    S.carimbo = desfechoAtual().carimbo;
    const escala = tc ? 'rel' : 'bonde';
    const pontos = somar(escala);
    const lp = leituraDoPercurso();
    const d = desfechoAtual();
    const outrosTodos = S.caso.leituras_percurso.filter(l => l.desfecho === S.desfecho && valeParam(l) && !(l.papel === S.papel.id && l.carimbo_rota === lp.carimbo_rota));
    const outros = [];
    outrosTodos.filter(l => l.papel !== S.papel.id).concat(outrosTodos.filter(l => l.papel === S.papel.id))
      .forEach(l => { if (outros.length < 3 && !outros.some(o => o.papel === l.papel && l.papel !== S.papel.id)) outros.push(l); });
    const m = S.quando ? memoria() : registrar(pontos, escala);
    S.quando = S.quando || new Date().toISOString();
    const oc = m.oculos[S.caso.id] || {};
    const codigo = gerarCodigo(m);
    const cap = tc && S.cap2 ? S.caso.trajetoria.capitulo2.desfechos[S.cap2.vai] : null;
    app.innerHTML = `<section class="screen active fechamento">
      <div class="kicker">Fechamento · Reflexão pessoal e opcional</div>
      <h1 class="case-title">O que pesou para você?</h1>
      <p class="lede">Pense em particular. Mesmo em sala, você pode encerrar sem escrever, entregar ou contar nada à turma.</p>
      <div class="impulso-escolha">
        <div><div class="cast-role">Sua primeira reação</div><p>${esc(S.impulso.texto)}</p></div>
        <div><div class="cast-role">O que você fez</div>${S.caminho.map(x => `<p>${esc(x.opcao.texto)}</p>`).join('')}
        ${S.cap2 ? `<p><b>Depois</b> · ${esc(S.cap2.texto)}</p>` : ''}</div>
      </div>
      ${roteiroPessoal()}
      <div class="btn-row slim"><button class="btn" type="button" id="temas">Encerrar e voltar aos temas</button></div>
      <details class="ficha"><summary>Rever os acontecimentos</summary>
        ${recuperarCaso()}<p>${esc(d.texto)}</p>
        ${cap ? `<p>${esc(valor(cap.por_desfecho?.[S.desfecho] || cap.texto))}</p>` : ''}
      </details>
      <details class="ficha"><summary>Meu diário de decisão · opcional</summary>
        <p>O diário só é guardado se você pedir. Quem usa este navegador poderá ler as anotações salvas. As perguntas de reflexão não exigem registro.</p>
        <label class="professor-label" for="intencao">O que pretendia alcançar?</label>
        <input class="professor-password" id="intencao" maxlength="300" list="intenções" autocomplete="off">
        <datalist id="intenções">${S.caso.intencoes.map(t => `<option value="${esc(t)}"></option>`).join('')}</datalist>
        ${justificativas()}
        <p>${esc(S.caso.e_se.texto)}</p>
        <label for="mudaria">Nesse cenário, você mudaria a decisão?</label>
        <select id="mudaria"><option value="">Em aberto</option><option value="sim">Sim</option><option value="nao">Não</option></select>
        <label class="professor-label" for="mTxt">Por qual motivo?</label><textarea id="mTxt" rows="2" maxlength="300" autocomplete="off"></textarea>
        ${tc ? `<div class="tres-perguntas">
          <label class="professor-label" for="q1">O que procurou proteger?</label><textarea id="q1" rows="2" maxlength="400" autocomplete="off"></textarea>
          <label class="professor-label" for="q2">Quem suportou o custo?</label><textarea id="q2" rows="2" maxlength="400" autocomplete="off"></textarea>
          <label class="professor-label" for="q3">Como poderia reduzir esse custo?</label><textarea id="q3" rows="2" maxlength="400" autocomplete="off"></textarea></div>`
          : `<label class="professor-label" for="assumo">O que assume por esta escolha?</label><textarea id="assumo" rows="3" maxlength="500" autocomplete="off"></textarea>`}
        <div class="btn-row"><button class="btn ghost" type="button" id="salvar">Guardar no caderno deste navegador</button><span class="salvo" id="salvo" aria-live="polite"></span></div>
      </details>
      <h2 class="section-title">Outras leituras do caso</h2>
      ${verificado()}
      ${conselho()}
      ${conceitos()}
      <details class="ficha"><summary>O caminho percorrido e outras perspectivas</summary>
        <div class="final-grid">
          <div>
            ${S.impulso.eco ? `<p class="eco-impulso"><b>Leitura possível do roteiro</b> · ${esc(S.impulso.eco)} Essa leitura corresponde ao que você pensou?</p>` : ''}
            <p class="citacao">Entre o impulso e a conduta existe um espaço de reflexão.</p>
            <div class="percurso"><div class="stamp stamp-rota">${esc(lp.carimbo_rota)}</div><p class="lede">${esc(lp.texto)}</p></div>
            ${outros.map(l => {
              const p = papelDe(S.caso, l.papel);
              return `<div class="outro"><div class="outro-top"><span class="stamp mini">${esc(l.carimbo_rota)}</span> <span class="cast-role">${l.papel === S.papel.id ? 'Também como ' : 'Como '}${esc(p ? p.nome : '')}</span></div><p>${esc(l.texto)}</p></div>`;
            }).join('')}
          </div>
          <div>${envelope({ final: true })}</div>
        </div>
      </details>
      <details class="ficha"><summary>${tc ? 'Leitura relacional do seu percurso' : 'Escala do Bonde no seu percurso'}</summary>
        <div class="escala">${radar(pontos, tc ? 'Leitura relacional' : 'Escala do Bonde')}${leituraLentes(pontos)}</div>
      </details>
      ${vividos(m)}
      <div class="codigo"><div class="cast-role">Código de jornada</div><div class="codigo-valor">${esc(codigo)}</div>
        <p class="source-guidance">O código guarda os casos e papéis recentes. As decisões e notas pessoais ficam fora dele.</p></div>
      <div class="btn-row">
        <button class="btn" type="button" id="denovo">Entrar de novo neste tema</button>
        ${oc.ol && oc.tc ? '<button class="btn" type="button" id="oculos">O mesmo caso por dois óculos</button>' : ''}
        <button class="btn ghost" type="button" id="cad">Caderno de decisões</button>
      </div>
    </section>`;
    app.querySelectorAll('.apoio input').forEach(b => b.addEventListener('change', () => compararFontes(b.name.slice(6))));
    document.getElementById('salvar').addEventListener('click', guardarNoCaderno);
    app.querySelector('[data-act=mapa]').addEventListener('click', mapaAtores);
    app.querySelectorAll('[data-matriz]').forEach(b => b.addEventListener('click', () => matriz(decisoesDoDiario()[Number(b.dataset.matriz)].opcao)));
    document.getElementById('denovo').addEventListener('click', () => { const r = rodar(S.caso.tema, new Date()); if (r) novaPartida(r.caso, r.persp, r.enfase, r.k); });
    document.getElementById('temas').addEventListener('click', telaTemas);
    document.getElementById('cad').addEventListener('click', telaCaderno);
    const bo = document.getElementById('oculos');
    if (bo) bo.addEventListener('click', () => telaOculos(S.caso));
    topo();
  }

  function telaOculos(caso) {
    const oc = memoria().oculos[caso.id];
    if (!oc || !oc.ol || !oc.tc) return;
    const fmt = (escala, p) => { const def = (LENTES[escala].find(l => l[0] === p.k) || [])[2]; return Object.assign({}, p, { def }); };
    const a = oc.ol.pontos.map(p => fmt('bonde', p)), b = oc.tc.pontos.map(p => fmt('rel', p));
    abrirModal(`<section class="screen active">
      <div class="kicker">${esc(caso.titulo)}</div>
      <h1 class="case-title" id="modalTitle">O mesmo caso por dois óculos</h1>
      <p class="lede">Você viveu este caso nos dois modos. Compare as leituras de cada percurso. As perguntas das duas escalas diferem, assim como o papel e os acontecimentos podem diferir.</p>
      <div class="dois">${radar(a, 'Escala do Bonde · Outros lugares')}${radar(b, 'Leitura relacional · Trajetórias cruzadas')}</div>
      <div class="dois-texto">
        <p><b>Escala do Bonde</b> · ${esc(destaque(a))}</p>
        <p><b>Leitura relacional</b> · ${esc(destaque(b))}</p>
        <p>Desfechos: ${esc(caso.desfechos[oc.ol.desfecho] ? caso.desfechos[oc.ol.desfecho].carimbo : '')} (Outros lugares) e ${esc(caso.desfechos[oc.tc.desfecho] ? caso.desfechos[oc.tc.desfecho].carimbo : '')} (Trajetórias cruzadas). O que uma leitura viu que a outra não viu?</p>
      </div>
    </section>`);
  }

  function telaCaderno() {
    const m = memoria();
    S = null; marca(); passos(-2);
    const itens = m.caderno.slice().reverse();
    app.innerHTML = `<section class="screen active">
      <div class="kicker">Caderno de decisões</div>
      <h1 class="case-title">O que você decidiu, e por quê</h1>
      <p class="lede">Caderno deste navegador. Quem usar o mesmo perfil poderá ler as anotações que você guardou.</p>
      ${itens.length ? itens.map(e => `<article class="cad-item">
        <div class="cad-top"><span class="stamp mini closed">${esc(e.desfecho)}</span><span class="stamp mini">${esc(e.rota || '')}</span></div>
        <h2 class="section-title">${esc(e.titulo)}</h2>
        <div class="notebook-sub">${esc(e.modo === 'tc' ? 'Trajetórias cruzadas' : 'Outros lugares')} · ${esc(e.papel)} · ${new Date(e.quando).toLocaleDateString('pt-BR')}</div>
        <p><b>Impulso:</b> ${esc(e.impulso)}</p><p><b>Fez:</b> ${(e.decisoes || []).map(esc).join(' → ')}</p>
        ${(e.justificativas || []).map((j, i) => {
          const fontes = (j.fontes || [j.apoio]).map(id => porId(e.caso)?.fontes.find(f => f.id === id)?.quem).filter(Boolean);
          return (j.decisivo || j.frase || fontes.length) ? `<p><b>Decisão ${i + 1}</b> · ${[j.decisivo, j.frase, ...fontes].filter(Boolean).map(esc).join(' · ')}</p>
            ${fontes.length >= 2 && j.comparacao ? `<p><b>Sua comparação</b> · ${esc(j.comparacao)}</p>` : ''}` : '';
        }).join('')}
        ${e.intencao ? `<p><b>Intenção</b> · ${esc(e.intencao)}</p>` : ''}
        ${e.cap2Acao ? `<p><b>Decisão seguinte</b> · ${esc(e.cap2Acao)}</p>` : ''}
        ${e.mudaria || e.porque ? `<p><b>Contraponto</b> · ${e.mudaria === 'sim' ? 'Mudaria.' : e.mudaria === 'nao' ? 'Manteria.' : ''} ${esc(e.porque)}</p>` : ''}
        ${e.cap2 ? `<p><b>Capítulo 2:</b> ${esc(e.cap2)}</p>` : ''}
        ${e.assumo ? `<p><b>Assumo:</b> ${esc(e.assumo)}</p>` : ''}
        ${e.tc && (e.tc.proteger || e.tc.custo || e.tc.reduzir) ? `<p><b>Protegi:</b> ${esc(e.tc.proteger)}<br><b>Custo:</b> ${esc(e.tc.custo)}<br><b>Reduzir:</b> ${esc(e.tc.reduzir)}</p>` : ''}
      </article>`).join('') : '<p class="nb-empty">Ainda não há decisões registradas neste aparelho.</p>'}
      <div class="btn-row"><button class="btn ghost" type="button" id="v">Voltar aos temas</button><button class="btn ghost" type="button" id="imp" ${itens.length ? '' : 'disabled'}>Imprimir ou salvar em PDF</button></div>
    </section>`;
    document.getElementById('v').addEventListener('click', telaTemas);
    document.getElementById('imp').addEventListener('click', () => window.print());
    topo();
  }

  /* ---------- área do professor: link para a aula ---------- */
  function areaProfessor() {
    abrirModal(`<div class="kicker">Para a aula</div><h2 class="professor-title" id="modalTitle">Link da turma</h2>
      <p class="professor-copy">Escolha um caso para a turma. A roda sorteia uma perspectiva a cada entrada e pode repetir papéis. Para definir um papel específico, use Outros lugares.</p>
      <div class="professor-field"><label class="professor-label" for="pCaso">Caso</label><select id="pCaso">${TEMAS.map((t, i) => `<optgroup label="${esc(t.nome)}">${CASOS.filter(c => c.tema === i + 1).map(c => `<option value="${esc(c.id)}">${esc(c.titulo)}</option>`).join('')}</optgroup>`).join('')}</select></div>
      <div class="professor-field"><label class="professor-label" for="pModo">Modo</label><select id="pModo"><option value="">Roda (sortear)</option><option value="ol">Outros lugares</option><option value="tc">Trajetórias cruzadas</option></select></div>
      <div class="professor-field"><label class="professor-label" for="pPapel">Papel (Outros lugares)</label><select id="pPapel"></select></div>
      <div class="professor-field"><label class="professor-label" for="pLink">Link</label><input class="professor-password" id="pLink" readonly></div>
      <div class="professor-actions"><button class="btn" type="button" id="pCopiar">Copiar link</button></div><p class="professor-status" id="pSt" aria-live="polite"></p>`);
    const sel = id => document.getElementById(id);
    const atualizar = evento => {
      const caso = porId(sel('pCaso').value);
      const papelAtual = evento?.target === sel('pModo') && !sel('pModo').value ? '' : sel('pPapel').value;
      sel('pPapel').innerHTML = '<option value="">Roda (sortear)</option>' + caso.papeis.map(p => `<option value="${esc(p.id)}">${esc(p.nome)} (${esc(p.papel)})</option>`).join('');
      if (caso.papeis.some(p => p.id === papelAtual)) sel('pPapel').value = papelAtual;
      sel('pPapel').disabled = sel('pModo').value === 'tc';
      if (sel('pPapel').value && !sel('pModo').value) sel('pModo').value = 'ol';
      const u = new URL(location.href.split('?')[0].split('#')[0]);
      u.searchParams.set('caso', caso.id);
      if (sel('pModo').value) u.searchParams.set('modo', sel('pModo').value);
      if (sel('pPapel').value && sel('pModo').value !== 'tc') u.searchParams.set('papel', sel('pPapel').value);
      sel('pLink').value = u.toString();
    };
    ['pCaso', 'pModo', 'pPapel'].forEach(id => sel(id).addEventListener('change', atualizar));
    atualizar();
    sel('pCopiar').addEventListener('click', () => {
      const t = sel('pLink').value;
      const ok = () => { sel('pSt').textContent = 'Link copiado.'; };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, () => { sel('pLink').select(); sel('pSt').textContent = 'Selecione e copie o link.'; });
      else { sel('pLink').select(); sel('pSt').textContent = 'Selecione e copie o link.'; }
    });
  }
  document.getElementById('professorTrigger').addEventListener('click', areaProfessor);

  /* ---------- início ---------- */
  function iniciar() {
    const q = new URLSearchParams(location.search);
    const caso = q.get('caso') && porId(q.get('caso'));
    if (caso) {
      const agora = new Date();
      const k = agora.getMinutes() + diaDoAno(agora);
      let ps = perspectivas(caso);
      if (q.get('modo')) ps = ps.filter(p => p.modo === q.get('modo'));
      if (q.get('papel') && q.get('modo') !== 'tc') ps = ps.filter(p => p.modo === 'ol' && p.papel === q.get('papel'));
      if (!ps.length) ps = perspectivas(caso);
      const persp = ps[Math.floor(Math.random() * ps.length)];
      novaPartida(caso, persp, ORDEM_ENFASES[k % 3], k);
      return;
    }
    telaTemas();
  }
  window.__casos = { rodar, gerarCodigo, lerCodigo, perspectivas };
  iniciar();
})();
