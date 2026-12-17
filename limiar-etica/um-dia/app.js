// Limiar Ético · Um dia — interface.
import { SINTESE, MOTIVOS, VERSAO, CONDICOES, BASE_ESTRESSE, NOME_NIVEL } from './dados.js?v=2.11';
import { DIAS, ORDEM_DIAS } from './dias.js?v=2.11';
import { GLOSSARIO } from './glossario.js?v=2.11';
import { gerarRetorno } from './retorno.js?v=2.11';
import { mapaDoDia } from './programa.js?v=2.11';
import { MANUAL } from './manual.js?v=2.11';
import { abrirSalvar, blocosDe } from './salvar.js?v=2.11';
import { novoEstado, sortearNiveis, cenaAtual, totalCenas, janelaInfo, decidir, terminou, resumo } from './motor.js?v=2.11';

import { registrosDoBalanco, consultaDoBalanco, indicadoresDaSessao, teveOportunidade } from './balanco.js?v=2.11b';
import { EXIGENCIAS, prepararRodadas, cruzarRodadas } from './retomadas.js?v=2.11b';

const app = document.querySelector('#app');
const topo = document.querySelector('#topo');

let dia = 'empresa';       // dia escolhido na entrada
const D = () => DIAS[dia];
let est = null;
let retomadas = null;
let visao = null;          // dados da cena em exibição
let retomarNaAba = false;
let rev = null;            // dados da revelação
const contestacoes = {};   // índice da decisão -> motivo escolhido (só em memória)

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const embaralhar = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function foco() { (app.querySelector('[data-titulo-revelacao]') || app).focus({ preventScroll: true }); window.scrollTo({ top: 0 }); }

/* ---------- O céu acompanha a hora ---------- */
function horaDecimal(hora) { const [h, m] = hora.split('h').map(Number); return h + (m || 0) / 60; }
function faseDe(hora) {
  const h = horaDecimal(hora);
  return h < 8 ? 'alvorada' : h < 12 ? 'manha' : h < 16 ? 'tarde' : h < 19 ? 'poente' : 'noite';
}
function ceu(fase) { document.body.dataset.fase = fase; }
const PERIODO = { alvorada: 'Manhã cedo', manha: 'Manhã', tarde: 'Tarde', poente: 'Fim de tarde', noite: 'Noite' };

// O arco do dia na abertura: os momentos que virão, do amanhecer à noite.
function arcoCapa() {
  const P0 = [16, 70], P1 = [160, -34], P2 = [304, 70];
  const em = t => [0, 1].map(k => (1 - t) ** 2 * P0[k] + 2 * (1 - t) * t * P1[k] + t ** 2 * P2[k]);
  const horas = D().CENAS.map(c => c.hora).concat(D().completo ? ['23h00'] : []);
  const pontos = horas.map(h => em(Math.min(1, Math.max(0, (horaDecimal(h) - 6) / 18))));
  const [sx, sy] = pontos[0];
  return `<svg class="arco-capa" viewBox="0 0 320 96" aria-hidden="true">
    <line class="horizonte" x1="6" y1="72" x2="314" y2="72"/>
    <path class="trilho" d="M${P0} Q${P1} ${P2}"/>
    ${pontos.slice(1).map(([x, y]) => `<circle class="momento" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5"/>`).join('')}
    <circle class="halo" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="13"/><circle class="sol" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="7.5"/>
    <text x="16" y="90">manhã</text><text x="160" y="90" text-anchor="middle">tarde</text><text x="304" y="90" text-anchor="end">noite</text>
  </svg>`;
}

/* ---------- Escolha do dia ---------- */
function telaEscolhaDia() {
  ceu('alvorada');
  topo.hidden = true;
  topo.innerHTML = '';
  app.innerHTML = `
    <div class="estreita">
      <section class="cartao capa-dia entra">
        <p class="rotulo">Limiar Ético</p>
        <h1>Qual dia você quer viver?</h1>
        <p>Cada dia tem várias situações, hora a hora. Escolha com sinceridade o que você faria em cada uma. Ao final, você recebe um retorno em conceitos de ética.</p>
        <div class="opcoes">
          ${ORDEM_DIAS.map((k, n) => `<button class="btn entra" style="--n:${n + 1}" data-acao="dia" data-dia="${k}"><strong>${esc(DIAS[k].nome)}</strong><br><span class="suave pequeno">${esc(DIAS[k].resumo)}</span></button>`).join('')}
        </div>
      </section>
      <p class="versao entra" style="--n:4">Versão ${esc(VERSAO)}</p>
    </div>`;
  foco();
}

/* ---------- Abertura ---------- */
function telaAbertura() {
  ceu('alvorada');
  topo.hidden = true;
  topo.innerHTML = '';
  app.innerHTML = `
    <div class="estreita">
      <section class="cartao capa-dia entra">
        <p class="rotulo">Limiar Ético</p>
        ${arcoCapa()}
        <h1>${esc(D().ABERTURA.titulo)}</h1>
        ${D().ABERTURA.texto.map(p => `<p>${esc(p)}</p>`).join('')}
        <p>Ao final, você poderá reconhecer padrões nas suas escolhas, comparar sua justificativa com as leituras do percurso e aplicar um conceito em outra situação. Se alguma situação pesar para você, pode só observar ou conversar com quem conduz a atividade. Reserve cerca de 30 minutos para a atividade. Se quiser, retome a partida nesta aba após recarregar. Ao recarregar, suas anotações pessoais são apagadas.</p>
        <label class="retomar-opcao"><input type="checkbox" id="retomar-nesta-aba"> Permitir retomar este dia nesta aba</label>
        <div class="acoes"><button class="btn principal" data-acao="comecar">Começar o dia</button><button class="btn secundario" data-acao="escolher-dia">Escolher outro dia</button></div>
      </section>
      <p class="versao entra" style="--n:2">Versão ${esc(VERSAO)}</p>
    </div>`;
  foco();
}

/* ---------- O dia ---------- */
// O cabeçalho do dia é montado uma vez e depois só atualizado, para o astro deslizar no arco.
function barraDoDia(cena) {
  const total = totalCenas(est);
  topo.hidden = false;
  if (!topo.querySelector('.topo-dia')) {
    topo.innerHTML = `<div class="topo-dia">
        <div class="topo-linha">
          <span class="hora" aria-label="Hora do dia"></span>
          <div class="arco-caixa" aria-hidden="true">
            <svg class="arco" viewBox="0 0 200 40" preserveAspectRatio="none">
              <line class="horizonte" x1="2" y1="37" x2="198" y2="37"/>
              <path class="trilho" d="M8,36 Q100,-28 192,36"/>
              <path class="feito" d="M8,36"/>
            </svg>
            <span class="astro"></span>
          </div>
        </div>
        <div class="passos" role="img"></div>
      </div>`;
  }
  topo.querySelector('.hora').textContent = cena.hora;
  const passos = topo.querySelector('.passos');
  passos.setAttribute('aria-label', `Momento ${est.pos + 1} de ${total}`);
  passos.innerHTML = Array.from({ length: total }, (_, i) => `<span class="${i < est.pos ? 'feito' : i === est.pos ? 'agora' : ''}"></span>`).join('');
  // Posição no arco (curva quadrática de 8,36 a 192,36 com controle em 100,-28); o trecho percorrido é a mesma curva cortada em t.
  const t = Math.min(1, Math.max(0, (horaDecimal(cena.hora) - 6) / 18));
  const P0 = [8, 36], P1 = [100, -28], P2 = [192, 36];
  const mix = (a, b) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const q = mix(P0, P1), fim = mix(q, mix(P1, P2));
  const astro = topo.querySelector('.astro');
  astro.style.left = `${(fim[0] / 200) * 100}%`;
  astro.style.top = `${(fim[1] / 40) * 100}%`;
  topo.querySelector('.feito').setAttribute('d', `M${P0} Q${q.map(v => v.toFixed(2))} ${fim.map(v => v.toFixed(2))}`);
}

function bilheteConsulta(texto) {
  return `<div class="info nova" id="zona-info" tabindex="-1"><p>${esc(texto)}</p></div>`;
}

function botaoConsulta(acao) {
  return `<button type="button" id="zona-info" class="btn entra" data-acao="${acao}">Consultar informação adicional</button>`;
}

function posicaoDaConsulta(n) {
  return Math.floor(Math.random() * (n + 1));
}

function opcoesComConsulta(botoes, consulta, posicao) {
  if (consulta) botoes.splice(posicao, 0, consulta);
  return botoes.join('');
}

function mostrarBilhete(texto) {
  const zona = document.querySelector('#zona-info');
  if (!zona) return;
  zona.outerHTML = bilheteConsulta(texto);
  const bilhete = document.querySelector('#zona-info');
  bilhete.focus({ preventScroll: true });
  bilhete.scrollIntoView({ block: 'nearest' });
}

function desligarConsulta() {
  clearTimeout(visao?.relogio);
  clearInterval(visao?.contagem);
  visao?.limpar?.();
}

function esgotarConsulta() {
  desligarConsulta();
  const zona = app.querySelector('[data-acao="info"]');
  if (!zona) return;
  zona.disabled = true;
  zona.removeAttribute('aria-description');
  zona.classList.remove('com-tempo');
  zona.textContent = 'O prazo de consulta terminou';
  zona.setAttribute('role', 'status');
}

// A primeira apresentação visível inicia o prazo. O instante absoluto sobrevive
// à rotação, ao retorno à aba e ao recarregamento com retomada autorizada.
function observarConsulta(prevista, casoRetomada = null) {
  const v = visao;
  const alvo = app.querySelector(casoRetomada ? '[data-acao="consultar-retomada"]' : '[data-acao="info"]');
  if (!alvo) return;
  function verificar() {
    if (visao !== v || !alvo.isConnected || v.abriuInfo) return;
    if (!v.exibida) {
      const caixa = alvo.getBoundingClientRect();
      const y = Math.max(caixa.top, topo.getBoundingClientRect().bottom, 0);
      if (document.hidden || manualAberto || Math.min(caixa.bottom, innerHeight) - y < Math.min(43, caixa.height - 1)) return;
      v.exibida = true;
      if (Number.isFinite(prevista)) v.fimConsulta = Date.now() + prevista * 1000;
      if (casoRetomada) casoRetomada.exibida = true;
      gravarPartida(casoRetomada ? 'retomada' : 'cena');
    }
    desligarConsulta();
    if (v.fimConsulta == null) return;
    const restante = v.fimConsulta - Date.now();
    if (restante <= 0) return esgotarConsulta();
    alvo.style.setProperty('--janela', restante + 'ms');
    alvo.classList.add('com-tempo');
    const tempo = document.createElement('span');
    tempo.className = 'segundos-consulta';
    tempo.setAttribute('aria-hidden', 'true');
    alvo.append(tempo);
    const atualizar = () => {
      const segundos = Math.max(0, Math.ceil((v.fimConsulta - Date.now()) / 1000));
      if (!segundos) return esgotarConsulta();
      tempo.textContent = ' · ' + segundos + ' s';
      alvo.setAttribute('aria-description', 'Tempo para consultar a informação em segundos, ' + segundos);
    };
    v.contagem = setInterval(atualizar, 1000);
    atualizar();
    v.relogio = setTimeout(() => { if (v === visao) esgotarConsulta(); }, restante);
  }
  const eventos = ['resize', 'scroll', 'visibilitychange', 'animationend'];
  for (const evento of eventos) window.addEventListener(evento, verificar, true);
  v.limpar = () => {
    for (const evento of eventos) window.removeEventListener(evento, verificar, true);
  };
  v.verificar = verificar;
  verificar();
  requestAnimationFrame(() => { if (visao === v && !v.exibida) verificar(); });
}

function telaCena(retomada = null) {
  desligarConsulta();
  const cena = cenaAtual(est);
  const prevista = janelaInfo(est, cena);
  const inicio = retomada?.inicio ?? Date.now();
  const legado = retomada && !Object.hasOwn(retomada, 'exibida');
  visao = {
    cena, ordem: retomada?.ordem ?? embaralhar(cena.opcoes.length), inicio,
    posicao: retomada?.posicao ?? (legado ? Math.min(3, cena.opcoes.length - 1) : posicaoDaConsulta(cena.opcoes.length)),
    abriuInfo: !!retomada?.abriuInfo, exibida: !!(retomada?.exibida || (legado && prevista > 0)),
    fimConsulta: retomada?.fimConsulta ?? (legado && Number.isFinite(prevista) ? inicio + prevista * 1000 : null)
  };
  ceu(faseDe(cena.hora));
  barraDoDia(cena);
  const consulta = !cena.info ? '' : visao.abriuInfo ? bilheteConsulta(cena.info.texto)
    : prevista > 0 ? botaoConsulta('info') : '<p class="sem-tempo" id="zona-info">Não há tempo para conferir mais nada agora.</p>';
  app.innerHTML = `
    <div class="cena-grade">
      <section class="cartao pagina entra">
        <span class="aba-hora">${PERIODO[faseDe(cena.hora)]}</span>
        <h2>${esc(cena.titulo)}</h2>
        <p class="cena-texto">${esc(cena.texto)}</p>
      </section>
      <section class="lado" aria-label="O que você faz?">
        <p class="etiqueta entra" style="--n:1">O que você faz?</p>
        <div class="opcoes opcoes-cena">
          ${opcoesComConsulta(visao.ordem.map(i => `<button class="btn entra" data-acao="escolher" data-i="${i}">${esc(cena.opcoes[i].t)}</button>`), consulta, visao.posicao)}
        </div>
      </section>
    </div>`;
  gravarPartida('cena');
  foco();
  observarConsulta(prevista);
}

function abrirInfo() {
  if (visao.fimConsulta != null && Date.now() >= visao.fimConsulta) return esgotarConsulta();
  visao.abriuInfo = visao.exibida = true;
  desligarConsulta();
  mostrarBilhete(visao.cena.info.texto);
  gravarPartida('cena');
}

function escolher(i) {
  if (!visao.exibida) visao.verificar?.();
  desligarConsulta();
  const expirada = visao.fimConsulta != null && Date.now() >= visao.fimConsulta;
  decidir(est, i, {
    tempoMs: Math.max(0, Date.now() - visao.inicio),
    abriuInfo: visao.abriuInfo,
    infoDisponivel: visao.exibida,
    consulta: expirada ? 'expirada' : visao.exibida ? 'disponivel' : 'fora'
  });
  visao = null;
  telaDesfecho();
}

function telaDesfecho() {
  const cena = est.log.at(-1);
  const fim = terminou(est);
  app.innerHTML = `
    <div class="estreita">
      <section class="cartao pagina entra">
        <span class="aba-hora">${PERIODO[faseDe(cena.hora)]}</span>
        <p class="rotulo">${esc(cena.titulo)}</p>
        <p class="escolhido">${esc(cena.opcao.t)}</p>
        <p class="desfecho">${esc(cena.desfecho)}</p>
        <div class="acoes"><button class="btn principal" data-acao="${fim ? 'revelar' : 'seguir'}">Continuar</button></div>
      </section>
    </div>`;
  gravarPartida('desfecho');
  foco();
}

import { graficoLinhas, graficoCertoDesfecho, graficoMargem, graficoEscala, graficoRadar, COR, NOME, COR_CERTO, COR_DESFECHO } from './graficos.js?v=2.11';

/* ---------- Revelação ---------- */
function estadoConsulta(p) {
  if (p.abriuInfo) return 'Informação consultada';
  if (p.consulta === 'expirada') return 'Prazo encerrado sem consulta';
  if (p.consulta === 'fora') return 'Consulta fora da área visível';
  if (p.consulta === 'indisponivel') return 'Sem tempo para consultar na história';
  return p.tinhaInfo ? 'Consulta visível, não aberta' : '';
}

function sinaisDe(p) {
  const s = [];
  if (estadoConsulta(p)) s.push(estadoConsulta(p));
  if (p.tempoS != null) s.push(`Intervalo até escolher: ${p.tempoS} s`);
  return s.map(t => `<span class="sinal">${esc(t)}</span>`).join('');
}

function condicoesDe(p) {
  const nivel = p.nivel ? `<span class="sinal nivel-${p.nivel}">Situação de ${esc(NOME_NIVEL[p.nivel])}</span>` : '';
  return nivel + (p.cond || []).map(k => `<span class="sinal cond">${esc(CONDICOES[k].nome)}</span>`).join('');
}

function blocoPressao(r) {
  const total = r.pontos.length;
  return `<div class="bloco-grafico pressao">
        <h3>Condições que apareceram no dia</h3>
        <p class="sub">O roteiro também envolve provas incompletas, relações de poder e compromissos que podem competir entre si. As condições abaixo descrevem as cenas. Elas podem coincidir.</p>
        <ul class="limpa">${r.contextos.map(c => `<li><strong>${esc(c.nome)}</strong> · ${c.cenas.length} de ${total} momentos<br><span class="suave pequeno">${esc(c.texto)}</span>
          <span class="barra-pressao" aria-hidden="true"><i style="width:${Math.round(100 * c.cenas.length / total)}%"></i></span></li>`).join('')}</ul>
      </div>`;
}

function cartaoDetalhe(p, E) {
  return `<section class="cartao detalhe ${E}" style="--n:2" aria-live="polite">
      <p class="rotulo">Decisão ${p.n} · ${esc(p.hora)}</p>
      <h3>${esc(p.titulo)}</h3>
      <p class="escolhido">${esc(p.escolha)}</p>
      <p>${esc(p.desfecho)}</p>
      <p class="suave pequeno">${EIXOS_CURVAS.map(k => NOME[k] + ' ' + pesoEmTexto(p[k])).join(' · ')}</p>
      <div class="sinais">${sinaisDe(p)}${condicoesDe(p)}</div>
    </section>`;
}

const EIXOS_CURVAS = ['razao', 'emocao', 'impulso'];
const pesoEmTexto = v => Number.isFinite(v) ? `${Math.round(v * 100)}%` : '—';
function valoresDasCurvas(pontos) {
  if (!pontos.length) return '';
  const linhas = pontos.map(p => `<tr><th scope="row">${esc(p.hora)} · ${esc(p.titulo)}</th>
    ${[...EIXOS_CURVAS, 'margem', 'certoDesfecho'].map(k => `<td>${pesoEmTexto(p[k])}</td>`).join('')}</tr>`);
  return `<details class="conceito valores-curvas"><summary>Valores dos gráficos em tabela</summary>
    <p class="suave pequeno">Os pesos e a margem vêm da autoria do percurso. Na coluna Dever–Consequência, valores positivos se aproximam do dever e negativos, da consequência.</p>
    <div class="tabela-curvas" tabindex="0" role="region" aria-label="Valores por decisão"><table>
      <thead><tr><th scope="col">Decisão</th>
      <th scope="col">Razão</th><th scope="col">Emoção</th><th scope="col">Impulso</th><th scope="col">Margem</th><th scope="col">Dever–Consequência</th></tr></thead>
      <tbody>${linhas.join('')}</tbody>
    </table></div></details>`;
}
function botaoAba(id, texto, classe = 'secundario') {
  return `<button class="btn ${classe}" data-acao="aba" data-aba="${id}">${texto}</button>`;
}
function barraRegistro(rotulo, valor, maximo, texto) {
  return `<li class="registro-barra"><span>${esc(rotulo)}</span>
    <span class="registro-trilho" aria-hidden="true">${valor > 0 ? `<i style="width:${100 * valor / maximo}%"></i>` : ''}</span>
    <strong>${esc(texto)}</strong></li>`;
}
function comparacaoRetomadas(dados) {
  if (!dados.pares) return '';
  const total = dados.paresConsulta;
  return `<section class="cartao" aria-labelledby="comparacao-retomadas">
    <h2 id="comparacao-retomadas">Consulta antes e depois do dia</h2>
    ${total ? `<p>O botão de consulta apareceu nas duas situações de ${total} dos ${dados.pares} pares. As barras mostram quantas vezes você abriu a informação nesses pares.</p>
    <ul class="limpa registros-barras">
      ${barraRegistro('Antes', dados.antes, total, `${dados.antes} de ${total}`)}
      ${barraRegistro('Depois', dados.depois, total, `${dados.depois} de ${total}`)}
    </ul>` : '<p>Faltam pares com o botão de consulta visível nas duas situações para comparar as consultas.</p>'}
    <p>Você repetiu a estratégia em ${dados.repetidas} de ${dados.pares} pares. As duas situações de cada par são diferentes. Compare o contexto e a informação que você abriu antes de decidir.</p>
  </section>`;
}
function graficoTempo(pontos, dados) {
  if (!dados.nTempos) return '<p>Os intervalos até as decisões não foram registrados nesta sessão.</p>';
  const maximo = Math.max(5, Math.ceil(Math.max(...dados.tempos) / 5) * 5);
  return `<p class="sub">Escala comum: 0 a ${maximo} s. Cada barra vai da abertura da cena à escolha, incluindo pausas e tempo com a aba em segundo plano.</p>
    <ul class="limpa registros-barras">${pontos.map((p, i) => dados.tempos[i] == null
      ? `<li class="registro-barra sem-registro"><span>${esc(p.hora)} · ${esc(p.titulo)}</span><strong>Sem registro</strong></li>`
      : barraRegistro(`${p.hora} · ${p.titulo}`, dados.tempos[i], maximo, `${dados.tempos[i]} s`)).join('')}</ul>`;
}
const SEGURANCA_DA_ESCOLHA = ['Nada seguro', 'Pouco seguro', 'Moderadamente seguro', 'Muito seguro', 'Totalmente seguro'];
function camposReflexao(numero) {
  if (!numero) return '';
  const r = rev.reflexoes?.[numero] || {};
  return `<fieldset class="campo-reflexao"><legend>Antes de ver o desfecho, quão seguro você estava da sua escolha?</legend>
    <div class="opcoes-seguranca">${SEGURANCA_DA_ESCOLHA.map((label, i) =>
      `<label><input type="radio" autocomplete="off" name="seguranca-escolha" value="${i + 1}"${r.seguranca === i + 1 ? ' checked' : ''}> ${label}</label>`).join('')}
    </div>
    <button class="btn secundario pequeno-btn" type="button" data-acao="limpar-seguranca"${r.seguranca ? '' : ' disabled'}>Limpar resposta</button>
  </fieldset>
  <label for="informacao-reflexao">Que informação poderia mudar sua decisão?</label>
  <textarea autocomplete="off" id="informacao-reflexao" rows="3" maxlength="1500">${esc(r.informacao || '')}</textarea>`;
}
function reflexaoDaEscolha(pontos, exportar) {
  if (exportar) return '';
  return `<section class="cartao" data-pessoal><h2>Segurança na escolha</h2>
    <p class="sub">Se quiser, reveja em particular como se sentia. Anotações e marcações desaparecem ao recarregar e ficam fora da exportação.</p>
    <label for="escolha-reflexao">Qual decisão você quer rever?</label>
    <select id="escolha-reflexao">
      <option value="">Escolha uma decisão</option>
      ${pontos.map(p => `<option value="${p.n}"${rev.reflexaoCena === p.n ? ' selected' : ''}>${esc(p.hora)} · ${esc(p.titulo)}</option>`).join('')}
    </select>
    <div id="campos-reflexao">${camposReflexao(rev.reflexaoCena)}</div>
  </section>`;
}
function guardarReflexao(campos) {
  const numero = rev?.reflexaoCena;
  if (!numero) return;
  rev.reflexoes ??= {};
  rev.reflexoes[numero] = { ...rev.reflexoes[numero], ...campos };
}
function abaBalanco(E, exportar = false) {
  const r = rev.dados, registros = registrosDoBalanco(r.pontos);
  const dados = indicadoresDaSessao(r.pontos, retomadas?.registros);
  const ultimo = r.pontos.at(-1), total = r.pontos.length;
  if (!ultimo) return '<section class="cartao estreita"><h2>Sem decisões registradas</h2><p>Este resultado não contém registros suficientes para montar o balanço.</p></section>';
  const totalRetomadas = retomadas?.registros?.flat().length || 0;
  const pergunta = 'Se quiser, escolha um episódio. Que fato apoiava sua decisão? Que interpretação você fez e quem poderia enxergar a situação de outro modo?';
  return `<div class="estreita">
    <section class="cartao pessoal ${E}">
      <p class="rotulo">Reflexão pessoal · opcional</p>
      <h2>O que pesou para você?</h2>
      <p>Mesmo em sala, estas perguntas são só para você. Pode pensar em silêncio, sem escrever nem compartilhar com a turma.</p>
      <p>Escolha uma decisão do dia. O que você queria fazer de início? Que informação ou prova faltava? Havia algum compromisso difícil de conciliar?</p>
      <details class="conceito">
        <summary>Outras perguntas para mim</summary>
        <ul>
          <li>Quando o que senti me ajudou a perceber o que alguém precisava?</li>
          <li>Onde a busca por eficiência pode ter me feito ouvir menos?</li>
          <li>O que fiz depressa por experiência? E por impulso?</li>
          <li>Se estivesse no lugar da outra pessoa, o que mudaria?</li>
          <li>Que valor que costumo defender apareceu na minha conduta? E qual ficou em segundo plano?</li>
        </ul>
      </details>
      <div class="acoes">${botaoAba('decisoes', 'Revisitar uma decisão')}</div>
    </section>
    <section class="cartao ${E}" aria-labelledby="resultado-dia">
      <h2 id="resultado-dia">Dia concluído</h2>
  
      <p><strong>Resultado.</strong> ${total} decisões registradas na história${totalRetomadas ? ` e ${totalRetomadas} nas retomadas` : ''}. Última decisão da história: ${esc(ultimo.hora)} · ${esc(ultimo.titulo)}.</p>
      ${r.metas ? `<ul class="limpa">${[r.metas.evento, r.metas.trabalho, r.metas.familia].filter(Boolean).map(t => `<li>${esc(t)}</li>`).join('')}</ul>`
        : `<p>${esc(D().FECHAMENTO)}</p>`}
    </section>
    <section class="cartao ${E}" aria-labelledby="evidencias-dia">
      <h2 id="evidencias-dia">Evidências do seu dia</h2>
      <p>${consultaDoBalanco(dados.consultas, dados.oportunidades)}</p>
      ${dados.nTempos ? `<p>Intervalo mediano até escolher: <strong>${dados.mediana.toLocaleString('pt-BR')} s</strong>, com registro em ${dados.nTempos} de ${total} decisões.</p>` : '<p>Sem registro de tempo de decisão.</p>'}
      <ol class="limpa evidencias-dia">${registros.map(p => `<li>
        <h3>${esc(p.hora)} · ${esc(p.titulo)}</h3>
        <dl><dt>O que você fez</dt><dd>${esc(p.escolha)}</dd>
        <dt>O que aconteceu na história</dt><dd>${esc(p.desfecho)}</dd>
        ${estadoConsulta(p) ? `<dt>Informação adicional</dt><dd>${estadoConsulta(p)}</dd>` : ''}
        </dl>
      </li>`).join('')}</ol>
    </section>
    ${comparacaoRetomadas(dados)}
    ${reflexaoDaEscolha(r.pontos, exportar)}
    <section class="cartao ${E}"><details class="conceito"><summary>Como os registros são contados</summary>
      <dl><dt>Decisões</dt><dd>Uma por cena concluída, em ordem de ocorrência. As retomadas são contadas à parte.</dd>
      <dt>Consulta</dt><dd>Conta uma vez cada oportunidade em que o controle apareceu na área visível. O registro indica se o botão apareceu, sem presumir que você o leu.</dd>
      <dt>Intervalo até escolher</dt><dd>Segundos entre abrir a cena e confirmar a escolha. A mediana usa só as cenas com tempo registrado. O intervalo inclui pausas, por isso descreve o uso da atividade.</dd>
      ${dados.pares ? '<dt>Retomadas comparáveis</dt><dd>Comparamos as ações em pares com o mesmo tema e nível de exigência. A estratégia se repete quando você escolhe ações equivalentes. Para comparar consultas, o botão precisa ter aparecido nas duas situações do par.</dd>' : ''}
      <dt>Privacidade</dt><dd>Os registros são da sessão individual. Você decide se quer salvar uma cópia.</dd></dl>
    </details></section>
    <section class="cartao ${E}">
      <h2>Para refletir em particular</h2>
      <p>${pergunta}</p>
      <details class="conceito"><summary>Entre o impulso e a escolha</summary>
        <dl>
          <dt>O que você percebia?</dt><dd>Recupere o que sabia naquele momento. Considere o tempo, as regras e as possibilidades de ação que você via.</dd>
          <dt>O que você pretendia e por quê?</dt><dd>A intenção é o objetivo. O motivo é o que levou você a buscá-lo. Pessoas com a mesma intenção podem agir por razões diferentes.</dd>
          <dt>O que você fez e o que aconteceu?</dt><dd>Compare a conduta com o efeito real da história. Que efeito já era previsível? Prever um dano é diferente de desejá-lo. Que meios havia para reduzi-lo?</dd>
        </dl>
        <p>Havia um dever de intervir? Você tinha informação, autoridade e meios? Se encaminhou o caso, como poderia acompanhar o resultado?</p>
        <p class="suave pequeno">Adaptado do material didático <cite>Entre o impulso e a escolha</cite>, do Prof. Dr. Mário César Nascimento.</p>
      </details>
      <div class="acoes">${botaoAba('decisoes', 'Rever decisões')}${botaoAba('aplicar', 'Aplicar a outro caso', 'principal')}${totalRetomadas ? botaoAba('sintese', 'Comparar retomadas') : ''}</div>
      <div class="acoes"><button class="btn secundario" data-acao="recomecar">Viver o dia de novo</button>
        <button class="btn secundario" data-acao="escolher-dia">Escolher outro dia</button></div>
    </section>
  </div>`;
}
function abaCurvas(E, exportar = false) {
  const r = rev.dados, sel = rev.sel;
  const dados = indicadoresDaSessao(r.pontos);
  if (!r.pontos.length) return '<p class="cartao estreita">Sem pontos para exibir.</p>';
  return `
    <section class="cartao painel ${E}">
      <h2>Intervalo até cada decisão</h2>
      ${graficoTempo(r.pontos, dados)}
    </section>
    ${exportar ? '' : `<details id="pesos-alternativas" class="cartao ${E}"><summary>Explorar os pesos das alternativas</summary>`}
    <div class="revela-topo">
      <section class="cartao painel ${E}" style="--n:1">
        <div class="bloco-grafico">
          <h3>Razão, emoção e impulso</h3>
          <p class="sub">O roteiro atribui a cada opção três pesos que somam 100%. Impulso se refere à reação inicial, emoção ao que nos afeta e razão à avaliação das possibilidades. Esses aspectos podem coexistir. Só você sabe o que sentiu e levou em conta.</p>
          <p class="sub">Peso de 0 a 100% por decisão, em ordem de ocorrência.${exportar ? '' : ' Selecione um ponto para rever a cena.'}</p>
          <div class="legenda">${['razao', 'emocao', 'impulso'].map(s => `<span><i style="background:${COR[s]}"></i>${NOME[s]}</span>`).join('')}</div>
          ${graficoLinhas(r.pontos, sel)}
        </div>
      </section>
      ${exportar ? '' : cartaoDetalhe(r.pontos[sel], E)}
    </div>
    <section class="cartao painel ${E}" style="--n:3">
      <div class="duas">
        <div class="bloco-grafico">
          <h3>Dever ou consequência</h3>
          <p class="sub">Acima, aproximação com dever ou princípio. Abaixo, com a consideração das consequências.</p>
          ${graficoCertoDesfecho(r.pontos, sel)}
        </div>
        <div class="bloco-grafico">
          <h3>Margem de escolha</h3>
          <p class="sub">Uma barra baixa indica que o roteiro previa poucas opções de ação naquele momento. Que possibilidades você enxergou?</p>
          ${graficoMargem(r.pontos, sel)}
        </div>
      </div>
      <div class="bloco-grafico">
        <h3>As lentes do seu dia</h3>
        <p class="sub">O radar mostra como os pesos do roteiro se distribuem entre as cinco lentes das ações escolhidas. Cada eixo vai de 0 a 100%.</p>
        ${graficoRadar(r.escala)}
        <details class="conceito"><summary>Ver as mesmas lentes em barras</summary>${graficoEscala(r.escala)}</details>
      </div>
      ${blocoPressao(r)}
    </section>
    <section class="cartao ${E}">${exportar ? '<h3>Pesos das alternativas por decisão</h3>' : ''}${valoresDasCurvas(r.pontos)}</section>
    ${exportar ? '' : '</details>'}`;
}

function abaDecisoes(E, exportar = false) {
  return `<div class="estreita"><section class="cartao ${E}">
    <h2>Meu dia, cena por cena</h2>
    <p class="sub">Reflexão pessoal e opcional. Pense livremente no que motivou a ação. Você pode passar direto à leitura do roteiro. Nenhum motivo marcado aqui vai para o relatório ou para a turma.</p>
    ${rev.dados.pontos.map((p, i) => {
      const minha = contestacoes[i];
      return `<article class="decisao">
        <p class="rotulo">Decisão ${p.n} · ${esc(p.hora)}</p>
        <h3>${esc(p.titulo)}</h3>
        ${p.situacao ? `<p>${esc(p.situacao)}</p>` : ''}
        ${p.informacao ? `<p class="info">${esc(p.informacao)}</p>` : ''}
        <p class="escolhido">${esc(p.escolha)}</p>
        <p>O que pesou para você? Qual era a sua intenção e o que você conseguia prever antes de agir?</p>
        ${exportar ? '' : rev.abertas[i]
          ? `<div data-pessoal class="chips" role="group" aria-label="Motivo, se quiser marcar">${MOTIVOS.map((m, k) => `<button class="chip" data-acao="motivo" data-i="${i}" data-k="${k}" aria-pressed="${minha === k}">${esc(m)}</button>`).join('')}</div><p class="suave pequeno" data-pessoal>Toque de novo para retirar a marcação.</p>`
          : `<div class="acoes"><button class="btn secundario" data-acao="contestar" data-i="${i}">Marcar um motivo só para mim</button></div>`}
        <details class="conceito">
          <summary>Rever o desfecho e explorar a teoria</summary>
          <p class="desfecho">${esc(p.desfecho)}</p>
          <div class="sinais">${sinaisDe(p)}${condicoesDe(p)}</div>
          ${p.dilema ? `<p>${esc(p.dilema)}. Que alternativas você percebia?</p>` : ''}
          <p><strong>${esc(p.conceito.titulo)}</strong></p><p>${esc(p.conceito.texto)}</p>
          <p>Essa leitura explica sua ação? O que muda se você se coloca no lugar de quem foi afetado?</p>
        </details>
      </article>`;
    }).join('')}
  </section></div>`;
}

function telaRetomadas() {
  desligarConsulta();
  const { rodada, pos, rodadas, consultou } = retomadas;
  const caso = rodadas[rodada][pos];
  const { forma } = caso;
  const opcoes = caso.opcoes;
  caso.posicao ??= posicaoDaConsulta(opcoes.length);
  visao = { exibida: !!(caso.exibida || consultou), abriuInfo: consultou };
  topo.hidden = true;
  app.innerHTML = `
    <div class="cena-grade">
      <section class="cartao pagina entra">
        <h2>${esc(forma.titulo)}</h2>
        <p class="cena-texto">${esc(forma.texto)}${caso.nivel >= 1 ? ' ' + esc(forma.urgencia) : ''}${caso.nivel === 2 ? ' ' + esc(caso.acrescimo) : ''}</p>
      </section>
      <section class="lado" aria-label="O que você faz?">
        <p class="etiqueta entra">O que você faz?</p>
        <div class="opcoes opcoes-cena">
          ${opcoesComConsulta(caso.ordem.map(i => `<button class="btn entra" data-acao="responder-retomada" data-i="${i}">${esc(opcoes[i])}</button>`),
            consultou ? bilheteConsulta(forma.fato) : botaoConsulta('consultar-retomada'), caso.posicao)}
        </div>
      </section>
    </div>`;
  if (retomadas.registros.some(registros => registros.length)) {
    const estado = document.createElement('p');
    estado.className = 'suave pequeno';
    estado.setAttribute('role', 'status');
    estado.textContent = 'Escolha anterior registrada. Você poderá compará-la na síntese.';
    app.querySelector('.lado')?.prepend(estado);
  }
  gravarPartida('retomada');
}

function apresentarRetomada() {
  telaRetomadas();
  foco();
  observarConsulta(Infinity, retomadas.rodadas[retomadas.rodada][retomadas.pos]);
}

function responderRetomada(escolha) {
  const { rodada, pos, rodadas, consultou, registros } = retomadas;
  if (!visao.exibida) visao.verificar?.();
  desligarConsulta();
  registros[rodada].push({ ...rodadas[rodada][pos], escolha, consultou, exibida: visao.exibida });
  visao = null;
  retomadas.consultou = false;
  retomadas.pos++;
  if (retomadas.pos < rodadas[rodada].length) {
    apresentarRetomada();
  } else if (rodada < 2) {
    telaCena();
  } else {
    rev = { dados: resumo(est), aba: 'balanco', sel: 0, abertas: {}, respostaAplicacao: '', anima: true, estreia: true };
    telaRevelacao();
    foco();
  }
}

function consultaNaRetomada(r) {
  if (r.consultou) return 'Consultou a informação adicional.';
  if (r.exibida === false) return 'O botão de consulta ficou fora da área visível.';
  return r.exibida ? 'O botão apareceu e a informação ficou sem consulta.' : 'Não há registro de visibilidade do botão de consulta.';
}

function resumoDeConsultas(itens) {
  const visiveis = itens.flatMap(p => [p.antes, p.depois]).filter(teveOportunidade);
  const pares = itens.filter(p => p.repetiuConsulta != null);
  return `<p>${consultaDoBalanco(visiveis.filter(r => r.consultou).length, visiveis.length)}</p>
    ${pares.length ? `<p>O uso da consulta se repetiu em ${pares.filter(p => p.repetiuConsulta).length} de ${pares.length} pares com o botão visível nas duas situações.</p>` : ''}`;
}

function relatorioRepeticao(E) {
  const pares = cruzarRodadas(retomadas.registros[0], retomadas.registros[2]);
  const grupos = EXIGENCIAS.map((titulo, nivel) => [titulo, pares.filter(p => p.nivel === nivel)]);
  return `<section class="cartao ${E}" style="--n:2">
    <h3>O que se repetiu nas suas decisões</h3>
    <p>Antes e depois do dia, você respondeu a situações diferentes com conflitos semelhantes. Em cada par, o nível de exigência foi o mesmo nas duas situações. Agora você pode ver onde seu modo de agir ou de buscar informação se repetiu e interpretar suas escolhas pelos conceitos de ética.</p>
    <div class="par">${grupos.map(([titulo, itens]) => `<div>
      <h4>${titulo}</h4>
      ${resumoDeConsultas(itens)}
      <p>Mesma estratégia em ${itens.filter(p => p.repetiuEscolha).length} de ${itens.length} pares.</p>
      ${itens.map(p => `<details class="conceito">
        <summary>${esc(p.tema)} · ${p.repetiuEscolha ? 'estratégia repetida' : 'estratégia diferente'}</summary>
        <p><strong>Conceito ético:</strong> ${esc(p.lente.titulo)}</p>
        <ol>${[p.antes, p.depois].map(registro => `<li>
          <strong>${esc(registro.forma.titulo)}</strong>
          <p>${esc(registro.opcoes[registro.escolha])}</p>
          <p>${esc(registro.leituras[registro.escolha])}</p>
          <p class="suave pequeno">${consultaNaRetomada(registro)}</p>
        </li>`).join('')}</ol>
      </details>`).join('')}
    </div>`).join('')}</div>
    <h4>O mesmo conflito, de outro lugar</h4>
    <p>Compare o que você fez quando mudou a sua responsabilidade na situação.</p>
    ${pares.map(p => `<details class="conceito">
      <summary>${esc(p.tema)} · ${esc(EXIGENCIAS[p.nivel])}</summary>
      <p><strong>Conceito ético:</strong> ${esc(p.lente.titulo)}</p>
      <ol>${[p.antes, ...retomadas.registros[1].filter(r => r.par === p.antes.par), p.depois].map(r => `<li>
        <strong>${esc(r.forma.papel ?? 'Papel inicial')} · ${esc(r.forma.titulo)}</strong>
        <p>${esc(r.opcoes[r.escolha])}</p>
        <p>${esc(r.leituras[r.escolha])}</p>
        <p class="suave pequeno">${consultaNaRetomada(r)}</p>
      </li>`).join('')}</ol>
    </details>`).join('')}
    <p class="suave pequeno">As situações têm contextos diferentes e aconteceram na mesma sessão. A urgência faz parte do contexto. As leituras éticas são interpretações das ações, e uma mesma ação pode ter motivos diferentes.</p>
  </section>`;
}

function relatorioTensao(E) {
  const pontos = rev.dados.pontos;
  const conflito = pontos.find(p => p.cenaId === 'horario');
  if (!conflito) return '';
  return `<section class="cartao ${E}" style="--n:2">
    <h3>Quando trabalho e faculdade disputaram o mesmo tempo</h3>
    ${conflito.situacao ? `<p>${esc(conflito.situacao)}</p>` : ''}
    ${conflito.informacao ? `<p class="info">${esc(conflito.informacao)}</p>` : ''}
    <p><strong>Sua escolha:</strong> ${esc(conflito.escolha)}</p>
    <p><strong>O que aconteceu:</strong> ${esc(conflito.desfecho)}</p>
    <p class="suave pequeno">${estadoConsulta(conflito)}</p>
  </section>`;
}

function conceitosDe(a) {
  const lista = (a.conceitos || []).map(id => GLOSSARIO[id]).filter(Boolean);
  if (!lista.length) return '';
  return `<details class="conceito mini"><summary>Conceitos desta leitura</summary><ul class="limpa pequeno">${lista.map(c => `<li><strong>${esc(c.termo)}${c.autor ? ` (${esc(c.autor)})` : ''}.</strong> ${esc(c.def)}</li>`).join('')}</ul></details>`;
}

function relatorioNiveis(E) {
  const r = gerarRetorno(rev.dados.pontos, { instituicao: D().instituicao });
  return `<section class="cartao ${E}" style="--n:1">
    <h3>Nas situações de maior e menor pressão</h3>
    <p class="suave pequeno">Cada nível descreve a pressão prevista no roteiro. Só você conhece o que sentiu. As cenas mudam de um nível para outro. Você pode discordar da leitura proposta.</p>
    <div class="niveis">${r.porNivel.map(n => `<div class="nivel nivel-${n.nivel}"><strong>${esc(n.nome)}</strong><span>${n.cenas.length ? n.cenas.map(esc).join(' · ') : 'nenhuma cena'}</span></div>`).join('')}</div>
    ${r.achados.length ? `<ul class="achados">${r.achados.map(a => `<li><strong>${esc(a.titulo)}.</strong> ${esc(a.texto)}${conceitosDe(a)}</li>`).join('')}</ul>` : '<p>Poucas cenas em cada nível para uma comparação.</p>'}
    ${r.temComparacao ? '' : '<p class="suave pequeno">Neste sorteio houve poucas cenas de um dos níveis, então a comparação entre alto e baixo estresse não foi feita.</p>'}
  </section>`;
}

function relatorioEixos(E) {
  const mapa = mapaDoDia(dia, rev.dados.pontos);
  if (!mapa.length) return '';
  const verb = ids => ids.map(id => GLOSSARIO[id]).filter(Boolean);
  return `<section class="cartao ${E}" style="--n:1">
    <h3>O que o seu dia pôs à prova</h3>
    <p class="suave pequeno">Cada cena exercita uma competência ética. Se quiser, use as perguntas para refletir em particular.</p>
    <ul class="achados">${mapa.map(e => `<li><strong>${esc(e.titulo)}.</strong> ${esc(e.competencia)} <span class="suave">Cenas: ${e.cenas.map(esc).join(' · ')}.</span><br><em>${esc(e.pergunta)}</em>
      <details class="conceito mini"><summary>Conceitos deste eixo</summary><ul class="limpa pequeno">${verb(e.verbetes).map(c => `<li><strong>${esc(c.termo)}${c.autor ? ` (${esc(c.autor)})` : ''}.</strong> ${esc(c.def)}</li>`).join('')}</ul></details></li>`).join('')}</ul>
  </section>`;
}

function abaSintese(E, exportar = false) {
  const r = rev.dados;
  const motivos = MOTIVOS.map((texto, i) => ({
    texto, total: Object.values(contestacoes).filter(motivo => motivo === i).length
  })).filter(motivo => motivo.total > 0).sort((a, b) => b.total - a.total);
  const leituras = Object.entries(r.medias);
  return `
    <section class="cartao ${E}" style="--n:1">
      <h2>O seu dia, em resumo</h2>
      <ul class="limpa">
        <li><strong>Leitura das alternativas do percurso</strong>
          <ul>${leituras.map(([chave, valor]) => `<li>${NOME[chave]} · ${Math.round(valor * 100)}%</li>`).join('')}</ul>
        </li>
        <li>${consultaDoBalanco(r.conferiu, r.podiaConferir)}</li>
        ${!exportar && motivos.length ? `<li data-pessoal><strong>Suas marcações pessoais</strong><ul>${motivos.map(m => `<li>${esc(m.texto)} · ${m.total} ${m.total === 1 ? 'decisão' : 'decisões'}</li>`).join('')}</ul></li>` : ''}
      </ul>
      <p class="suave pequeno" style="margin-top:12px">Os pesos pertencem ao roteiro. Você pode ter agido por motivos diferentes. Uma decisão rápida pode vir da experiência e uma decisão ponderada pode incluir empatia. Nenhum eixo indica superioridade moral.</p>
    </section>
    ${relatorioNiveis(E)}
    ${relatorioEixos(E)}
    ${D().completo && retomadas?.registros?.[0] ? relatorioRepeticao(E) + relatorioTensao(E) : ''}
    <div class="par">
      <section class="cartao ${E}" style="--n:2">
        <h3>Sete perguntas para rever o dia</h3><p class="sub">Este roteiro é um guia, sem ordem obrigatória. Use as perguntas que fizerem sentido para você, em silêncio e sem precisar escrever.</p>
        <table class="sintese"><tbody>
          ${SINTESE.map(([p, c]) => `<tr><td>${esc(p)}</td><td>${esc(c)}</td></tr>`).join('')}
        </tbody></table>
      </section>
      <section class="cartao ${E}" style="--n:3">
        <h3>Para pensar em particular</h3>
        <ul class="limpa">
          <li>Que decisão você manteria, mesmo sabendo o desfecho?</li>
          <li>Que decisão você mudaria, e o que precisaria ter percebido antes?</li>
          <li>Em que momento você tinha menos liberdade do que parecia? E mais?</li>
          <li>Qual das suas escolhas você conseguiria justificar diante de todos os envolvidos?</li>
        </ul>
      </section>
    </div>
    <div class="estreita">
      <details class="conceito"><summary>${esc(BASE_ESTRESSE.titulo)}</summary><p>${esc(BASE_ESTRESSE.texto)}</p><ul class="limpa pequeno">${BASE_ESTRESSE.referencias.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>
      <p class="aviso">Simulação de aprendizagem. As leituras propõem hipóteses para sua reflexão pessoal.${retomarNaAba ? ' O dia está disponível nesta aba.' : ''}</p>

    </div>`;
}

const INTRO = {
  balanco: 'Recupere uma escolha antes de abrir as leituras teóricas.',
  curvas: 'Veja os intervalos registrados na sessão e explore os pesos das alternativas em separado.',
  decisoes: 'Reveja o que estava ao seu alcance antes de abrir as interpretações.',
  sintese: 'Para você comparar suas decisões e as leituras possíveis do roteiro, em particular.',
  aplicar: 'Exercite um conceito do dia em uma nova situação do cotidiano.'
};

const MIN_APLICACAO = 1; // copiar ou baixar apenas se houver texto
function abaAplicar(E, exportar = false) {
  const ok = rev.respostaAplicacao.trim().length >= MIN_APLICACAO;
  return `<div class="estreita"><section class="cartao ${E}" style="--n:1">
    <h2>${esc(D().APLICACAO.titulo)}</h2>
    <p>${esc(D().APLICACAO.situacao)}</p>
    <p><strong>${esc(D().APLICACAO.pergunta)}</strong></p>
    ${exportar ? '' : `<div data-pessoal><label for="resposta-aplicacao">Meu rascunho pessoal, se eu quiser escrever</label>
    <textarea autocomplete="off" id="resposta-aplicacao" rows="5" maxlength="2000" aria-describedby="aviso-aplicacao">${esc(rev.respostaAplicacao)}</textarea>
    <p id="aviso-aplicacao" class="suave pequeno">Pode refletir em silêncio e abrir o conceito sem preencher o campo. Se quiser guardar o rascunho, copie ou baixe o texto antes de recarregar a página.</p>
    <div class="acoes" id="acoes-aplicacao"><button class="btn principal" data-acao="copiar-texto" ${ok ? '' : 'disabled'}>Copiar meu texto</button><button class="btn secundario" data-acao="baixar-texto" ${ok ? '' : 'disabled'}>Baixar (.txt)</button></div></div>`}
    <p id="retorno-texto" class="suave pequeno" role="status"></p>
    <details class="conceito" id="conceito-aplicacao"><summary>Explorar o conceito depois de refletir</summary><p>${esc(D().APLICACAO.leitura)}</p></details>
  </section></div>`;
}
function textoDaAplicacao() {
  const A = D().APLICACAO;
  return `Limiar Ético · ${D().nome}\n${A.titulo}\n\n${A.situacao}\n\n${A.pergunta}\n\nMinha resposta:\n${rev.respostaAplicacao.trim()}\n`;
}
function atualizarAplicacao() {
  const ok = rev.respostaAplicacao.trim().length >= MIN_APLICACAO;
  document.querySelectorAll('#acoes-aplicacao button').forEach(b => { b.disabled = !ok; });

}

function telaRevelacao() {
  const abas = [['balanco', 'Balanço'], ['curvas', 'Curvas'], ['decisoes', 'Decisões'], ['sintese', 'Síntese'], ['aplicar', 'Aplicar']];
  ceu('noite');
  topo.hidden = false;
  topo.innerHTML = `<div class="abas abas-revelacao" role="tablist" aria-label="Revelação do dia">
    ${abas.map(([id, nome]) => `<button class="aba" role="tab" id="aba-${id}" aria-controls="painel-revelacao" tabindex="${rev.aba === id ? 0 : -1}" data-acao="aba" data-aba="${id}" aria-selected="${rev.aba === id}">${nome}</button>`).join('')}
  </div>`;
  const E = rev.anima ? 'entra' : '';
  const corpo = { balanco: abaBalanco, curvas: abaCurvas, decisoes: abaDecisoes, sintese: abaSintese, aplicar: abaAplicar }[rev.aba](E);
  app.innerHTML = `<div id="painel-revelacao" role="tabpanel" aria-labelledby="aba-${rev.aba}" class="${rev.estreia ? 'estreia' : ''}">
      <section class="cartao capa ${E}${rev.aba === 'curvas' ? '' : ' estreita'}">
        <p class="rotulo">Fim do dia</p>
        <h1 tabindex="-1" data-titulo-revelacao>${rev.aba === 'balanco' ? esc(D().nome) : 'Como você decidiu'}</h1>
        <p>${esc(INTRO[rev.aba])}</p>
      </section>
      ${corpo}
      ${cartaoLevar(E)}
    </div>`;
  rev.anima = false;
  rev.estreia = false;
  gravarPartida('revelacao');
}

/* ---------- Eventos ---------- */
// Redesenha a revelação sem perder a rolagem nem o foco do teclado.
function mantendoRolagem(f) {
  const yRol = window.scrollY;
  const ativo = document.activeElement?.dataset?.acao ? { ...document.activeElement.dataset } : null;
  const pesosAbertos = document.querySelector('#pesos-alternativas')?.open;
  const tabelaAberta = document.querySelector('.valores-curvas')?.open;
  f();
  telaRevelacao();
  if (pesosAbertos) document.querySelector('#pesos-alternativas').open = true;
  if (tabelaAberta) document.querySelector('.valores-curvas').open = true;
  if (ativo) {
    const acaoFoco = ativo.acao === 'contestar' ? 'motivo' : ativo.acao;
    const seletor = `[data-acao="${acaoFoco}"][data-i="${ativo.i}"]` + (ativo.k != null ? `[data-k="${ativo.k}"]` : '') + (acaoFoco === 'sel' ? '[tabindex]' : '');
    document.querySelector(seletor)?.focus({ preventScroll: true });
  }
  window.scrollTo({ top: yRol });
}


/* ---------- Retomada na mesma aba ---------- */
const lerJSON = k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } };
const gravarJSON = (k, v) => { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* sem armazenamento */ } };
const CHAVE_PARTIDA = 'le_partida_v1';

function gravarPartida(tela) {
  if (!retomarNaAba || !est) return;
  const cena = tela === 'cena' && visao ? {
    ordem: visao.ordem, inicio: visao.inicio, abriuInfo: visao.abriuInfo,
    posicao: visao.posicao, exibida: visao.exibida, fimConsulta: visao.fimConsulta
  } : null;
  // A autorização de retomada abrange a partida, nunca as reflexões pessoais.
  const painel = rev ? { aba: rev.aba, sel: rev.sel } : null;
  gravarJSON(CHAVE_PARTIDA, { dia, est, retomadas, rev: painel, tela, cena });
}

function descartarPartida() {
  desligarConsulta();
  for (const k of Object.keys(contestacoes)) delete contestacoes[k];
  retomarNaAba = false;
  est = null; retomadas = null; visao = null; rev = null;
  gravarJSON(CHAVE_PARTIDA, null);
}

function retomarPartida(params) {
  const partida = lerJSON(CHAVE_PARTIDA);
  if (!partida || !Object.hasOwn(DIAS, partida.dia) || partida.est?.dia !== partida.dia ||
      partida.alunoId != null || (params.get('dia') && params.get('dia') !== partida.dia)) return false;
  const render = {
    cena: () => telaCena(partida.cena), desfecho: telaDesfecho,
    retomada: apresentarRetomada, revelacao: telaRevelacao
  }[partida.tela];
  if (!render) return false;
  ({ dia, est, retomadas, rev } = partida);
  if (partida.tela === 'revelacao') {
    rev = { dados: resumo(est), aba: rev?.aba ?? 'balanco', sel: rev?.sel ?? 0, abertas: {}, respostaAplicacao: '', anima: false, estreia: false };
  }
  retomarNaAba = true;
  try { render(); foco(); return true; }
  catch { descartarPartida(); return false; }
}

function cartaoLevar(E) {
  return `<div class="estreita"><section class="cartao ${E}">
    <h3>Levar o seu dia</h3>
    <p class="suave pequeno">Salve uma cópia das ações e das leituras em PDF ou imagem. Suas anotações, motivos e respostas pessoais ficam fora da cópia.</p>
    <div class="acoes"><button class="btn principal" data-acao="abrir-salvar">Salvar…</button></div>
  </section></div>`;
}

// Cada aba é renderizada sem animação e quebrada em blocos para a lista de caixas da janela Salvar.
function gruposDaRevelacao() {
  const abas = [['Balanço', abaBalanco], ['Curvas', abaCurvas], ['Decisões', abaDecisoes], ['Síntese', abaSintese], ['Aplicar', abaAplicar]];
  return abas.map(([nome, f]) => ({ nome, blocos: blocosDe(f('', true)) }));
}
function abrirSalvarRevelacao() {
  abrirSalvar({
    titulo: 'Salvar o seu dia',
    cabecalho: D().nome,
    arquivo: `limiar-etico-${dia}`,
    grupos: gruposDaRevelacao()
  });
}

/* ---------- Manual (abre na entrada; reabre no "i") ---------- */
let manualAberto = false;
function abrirManual() {
  if (manualAberto) return;
  manualAberto = true;
  const caixa = document.createElement('div');
  caixa.className = 'manual-fundo';
  caixa.id = 'manual';
  caixa.innerHTML = `<section class="cartao manual" role="dialog" aria-modal="true" aria-labelledby="manual-titulo">
      <h2 id="manual-titulo">${esc(MANUAL.titulo)}</h2>
      <ul class="manual-lista">${MANUAL.itens.map(([t, d]) => `<li><strong>${esc(t)}</strong> ${esc(d)}</li>`).join('')}</ul>
      <p class="manual-gancho">${esc(MANUAL.gancho)}</p>
      <div class="acoes"><button class="btn principal" data-acao="fechar-manual">${esc(MANUAL.botao)}</button></div>
    </section>`;
  document.body.appendChild(caixa);
  caixa.querySelector('[data-acao="fechar-manual"]').focus();
}
function fecharManual() {
  document.querySelector('#manual')?.remove();
  manualAberto = false;
  if (visao && !visao.exibida) visao.verificar?.();
  app.focus({ preventScroll: true });
}
const botaoI = document.createElement('button');
botaoI.className = 'btn botao-i';
botaoI.dataset.acao = 'abrir-manual';
botaoI.setAttribute('aria-label', 'Como funciona');
botaoI.textContent = 'i';
document.body.appendChild(botaoI);
document.addEventListener('keydown', e => { if (e.key === 'Escape') if (manualAberto) fecharManual(); });

function acao(alvo) {
  const a = alvo.dataset.acao, i = Number(alvo.dataset.i);
  if (a === 'copiar-texto' || a === 'baixar-texto') {
    const msg = document.querySelector('#retorno-texto');
    if (a === 'copiar-texto') {
      (navigator.clipboard?.writeText(textoDaAplicacao()) ?? Promise.reject()).then(() => { msg.textContent = 'Texto copiado.'; }, () => { msg.textContent = 'Não consegui copiar. Use "Baixar (.txt)" ou selecione o texto na caixa.'; });
    } else {
      const url = URL.createObjectURL(new Blob([textoDaAplicacao()], { type: 'text/plain;charset=utf-8' }));
      const l = document.createElement('a'); l.href = url; l.download = `limiar-etico-${dia}-aplicar.txt`; document.body.appendChild(l); l.click(); l.remove(); URL.revokeObjectURL(url);
      msg.textContent = 'Arquivo baixado.';
    }
    return;
  }
  if (a === 'limpar-seguranca') {
    guardarReflexao({ seguranca: null });
    const marcada = app.querySelector('input[name="seguranca-escolha"]:checked');
    if (marcada) { marcada.checked = false; marcada.focus(); }
    alvo.disabled = true;
    return;
  }
  if (a === 'abrir-salvar') { abrirSalvarRevelacao(); return; }
  if (a === 'abrir-manual') { abrirManual(); return; }
  if (a === 'fechar-manual') { fecharManual(); return; }
  if (a === 'comecar' || a === 'recomecar') {
    const continuar = a === 'recomecar' ? retomarNaAba : Boolean(document.querySelector('#retomar-nesta-aba')?.checked);
    descartarPartida();
    retomarNaAba = continuar;
    est = novoEstado(sortearNiveis(Math.random, dia), dia); topo.innerHTML = '';
    if (D().completo) {
      retomadas = { rodadas: prepararRodadas(), registros: [[], [], []], rodada: 0, pos: 0, consultou: false };
      apresentarRetomada();
    } else telaCena();
  } else if (a === 'dia') {
    dia = alvo.dataset.dia; telaAbertura();
  } else if (a === 'escolher-dia') {
    descartarPartida();
    telaEscolhaDia();
  } else if (a === 'consultar-retomada') {
    retomadas.consultou = true;
    visao.abriuInfo = visao.exibida = true;
    desligarConsulta();
    mostrarBilhete(retomadas.rodadas[retomadas.rodada][retomadas.pos].forma.fato);
    gravarPartida('retomada');
  } else if (a === 'responder-retomada') responderRetomada(i);
  else if (a === 'info') abrirInfo();
  else if (a === 'escolher') escolher(i);
  else if (a === 'seguir') {
    if (D().completo && est.log.length === 5 && retomadas.rodada === 0) {
      retomadas.rodada = 1;
      retomadas.pos = 0;
      apresentarRetomada();
    } else telaCena();
  }
  else if (a === 'revelar') {
    if (D().completo) {
      retomadas.rodada = 2;
      retomadas.pos = 0;
      apresentarRetomada();
    } else {
      rev = { dados: resumo(est), aba: 'balanco', sel: 0, abertas: {}, respostaAplicacao: '', anima: true, estreia: true };
      telaRevelacao();
      foco();
    }
  }
  else if (a === 'aba') {
    rev.aba = alvo.dataset.aba;
    rev.anima = true;
    telaRevelacao();
    topo.querySelector('[aria-selected="true"]')?.focus();
    window.scrollTo({ top: 0 });
  }
  else if (a === 'sel') mantendoRolagem(() => { rev.sel = i; });
  else if (a === 'contestar') mantendoRolagem(() => { rev.abertas[i] = true; });
  else if (a === 'motivo') mantendoRolagem(() => { if (contestacoes[i] === Number(alvo.dataset.k)) delete contestacoes[i]; else contestacoes[i] = Number(alvo.dataset.k); });
}

document.addEventListener('click', e => {
  const alvo = e.target.closest('[data-acao]');
  if (alvo) acao(alvo);
});
app.addEventListener('change', e => {
  if (e.target.id === 'escolha-reflexao') {
    rev.reflexaoCena = Number(e.target.value);
    app.querySelector('#campos-reflexao').innerHTML = camposReflexao(rev.reflexaoCena);
  }
  if (e.target.name === 'seguranca-escolha') {
    guardarReflexao({ seguranca: Number(e.target.value) });
    app.querySelector('[data-acao="limpar-seguranca"]').disabled = false;
  }
});
app.addEventListener('input', e => {
  if (e.target.id === 'informacao-reflexao') guardarReflexao({ informacao: e.target.value });
  if (e.target.id === 'resposta-aplicacao') { rev.respostaAplicacao = e.target.value; atualizarAplicacao(); }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.ponto-alvo')) { e.preventDefault(); acao(e.target); }
  if (!e.target.matches?.('.abas-revelacao [role="tab"]')) return;
  const abas = Array.from(topo.querySelectorAll('.abas-revelacao [role="tab"]'));
  const atual = abas.indexOf(e.target);
  const alvo = { ArrowLeft: (atual + abas.length - 1) % abas.length, ArrowRight: (atual + 1) % abas.length, Home: 0, End: abas.length - 1 }[e.key];
  if (alvo == null) return;
  e.preventDefault();
  acao(abas[alvo]);
});

// Link direto para um dia: ?dia=escola ou ?dia=bairro (útil para QR code e palestras).
const params = new URLSearchParams(location.search);
const diaDoLink = params.get('dia');
if (retomarPartida(params)) { /* A recuperação já desenhou a etapa. */ }
else if (diaDoLink && Object.hasOwn(DIAS, diaDoLink)) { dia = diaDoLink; telaAbertura(); abrirManual(); }
else { telaEscolhaDia(); abrirManual(); }
