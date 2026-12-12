// Limiar Ético · Um dia — interface.
import { SINTESE, MOTIVOS, VERSAO, CONDICOES, BASE_ESTRESSE, NOME_NIVEL } from './dados.js?v=2.10';
import { DIAS, ORDEM_DIAS } from './dias.js?v=2.10';
import { GLOSSARIO } from './glossario.js?v=2.10';
import { gerarRetorno } from './retorno.js?v=2.10';
import { mapaDoDia } from './programa.js?v=2.10';
import { MANUAL } from './manual.js?v=2.10';
import { abrirSalvar, blocosDe } from './salvar.js?v=2.10';
import { novoEstado, sortearNiveis, cenaAtual, totalCenas, janelaInfo, decidir, terminou, resumo } from './motor.js?v=2.10';

import { registrosDoBalanco, consultaDoBalanco, indicadoresDaSessao } from './balanco.js?v=2.10';
import { EXIGENCIAS, prepararRodadas, cruzarRodadas } from './retomadas.js?v=2.10';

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
        <p>Ao final, você poderá reconhecer padrões nas suas escolhas, comparar sua justificativa com as leituras do percurso e aplicar um conceito em outra situação. Se alguma situação pesar para você, pode só observar ou conversar com quem conduz a atividade. Reserve cerca de 30 minutos para a atividade. As respostas ficam nesta página. Você pode escolher se quer recuperá-las após recarregar a mesma aba.</p>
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

function botaoConsulta(acao, tempo) {
  const contado = Number.isFinite(tempo);
  return `<button type="button" id="zona-info" class="btn entra${contado ? ' com-tempo' : ''}" ${contado ? `style="--janela:${tempo}s"` : ''} data-acao="${acao}">Consultar informação adicional</button>`;
}

function opcoesComConsulta(botoes, consulta) {
  if (consulta) botoes.splice(Math.min(3, botoes.length - 1), 0, consulta);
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

function telaCena(retomada = null) {
  const cena = cenaAtual(est);
  const prevista = janelaInfo(est, cena);
  const inicio = retomada?.inicio ?? Date.now();
  const janela = Number.isFinite(prevista) ? Math.max(0, prevista - (Date.now() - inicio) / 1000) : prevista;
  visao = { cena, ordem: retomada?.ordem ?? embaralhar(cena.opcoes.length), inicio, abriuInfo: !!retomada?.abriuInfo, teveOportunidade: prevista > 0, relogio: null };
  ceu(faseDe(cena.hora));
  barraDoDia(cena);
  const contado = cena.info && !visao.abriuInfo && Number.isFinite(janela) && janela > 0;
  const consulta = cena.info
    ? (visao.abriuInfo
        ? bilheteConsulta(cena.info.texto)
        : janela > 0
        ? botaoConsulta('info', janela)
        : `<p class="sem-tempo" id="zona-info">Não há tempo para conferir mais nada agora.</p>`)
    : '';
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
          ${opcoesComConsulta(visao.ordem.map((i, k) => `<button class="btn entra" style="--n:${k + 2}" data-acao="escolher" data-i="${i}">${esc(cena.opcoes[i].t)}</button>`), consulta)}
        </div>
      </section>
    </div>`;
  if (contado) {
    visao.relogio = setTimeout(() => {
      const zona = document.querySelector('#zona-info');
      if (zona && !visao.abriuInfo) {
        zona.outerHTML = `<p class="sem-tempo" id="zona-info">Não há mais tempo para conferir isso agora.</p>`;
      }
    }, janela * 1000);
  }
  gravarPartida('cena');
  foco();
}

function abrirInfo() {
  visao.abriuInfo = true;
  clearTimeout(visao.relogio);
  mostrarBilhete(visao.cena.info.texto);
  gravarPartida('cena');
}

function escolher(i) {
  clearTimeout(visao.relogio);
  decidir(est, i, {
    tempoMs: Date.now() - visao.inicio,
    abriuInfo: visao.abriuInfo,
    infoDisponivel: visao.teveOportunidade
  });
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

import { graficoLinhas, graficoCertoDesfecho, graficoMargem, graficoEscala, graficoRadar, COR, NOME, COR_CERTO, COR_DESFECHO } from './graficos.js?v=2.10';

/* ---------- Revelação ---------- */
function sinaisDe(p) {
  const s = [];
  if (p.tinhaInfo) s.push(p.abriuInfo ? 'Conferiu a informação antes de decidir' : 'Decidiu sem conferir a informação');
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
        <h3>O que pressionava o seu dia</h3>
        <p class="sub">Condições que a história colocou em cada momento. Descrevem a situação, não você.</p>
        <ul class="limpa">${r.contextos.map(c => `<li><strong>${esc(c.nome)}</strong> · ${c.cenas.length} de ${total} momentos<br><span class="suave pequeno">${esc(c.texto)}</span>
          <span class="barra-pressao" aria-hidden="true"><i style="width:${Math.round(100 * c.cenas.length / total)}%"></i></span></li>`).join('')}</ul>
      </div>`;
}

function cartaoDetalhe(p, E) {
  return `<section class="cartao detalhe ${E}" style="--n:2" aria-live="polite">
      <p class="rotulo">Decisão ${p.n} · ${esc(p.hora)}</p>
      <h3>${esc(p.titulo)}</h3>
      <p class="escolhido">${esc(p.escolha)}</p>
      ${p.caracteristica ? `<p class="car">Uma leitura possível: ${esc(p.caracteristica)}</p>` : ''}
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
  return `<section class="cartao" aria-labelledby="comparacao-retomadas">
    <h2 id="comparacao-retomadas">Consulta antes e depois do dia</h2>
    <p>Informações abertas em ${dados.pares} pares de situações com o mesmo tema e nível de exigência. Cada barra vai de 0 a ${dados.pares} consultas.</p>
    <ul class="limpa registros-barras">
      ${barraRegistro('Antes', dados.antes, dados.pares, `${dados.antes} de ${dados.pares}`)}
      ${barraRegistro('Depois', dados.depois, dados.pares, `${dados.depois} de ${dados.pares}`)}
    </ul>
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
      `<label><input type="radio" name="seguranca-escolha" value="${i + 1}"${r.seguranca === i + 1 ? ' checked' : ''}> ${label}</label>`).join('')}
    </div>
    <button class="btn secundario pequeno-btn" type="button" data-acao="limpar-seguranca"${r.seguranca ? '' : ' disabled'}>Limpar resposta</button>
  </fieldset>
  <label for="informacao-reflexao">Que informação poderia mudar sua decisão?</label>
  <textarea id="informacao-reflexao" rows="3" maxlength="1500">${esc(r.informacao || '')}</textarea>`;
}
function reflexaoDaEscolha(pontos, exportar) {
  if (exportar) {
    const respondidas = pontos.filter(p => {
      const r = rev.reflexoes?.[p.n];
      return r?.seguranca || r?.informacao?.trim();
    });
    if (!respondidas.length) return '';
    return `<section class="cartao"><h2>Reflexão sobre as escolhas</h2>
      ${respondidas.map(p => {
        const r = rev.reflexoes[p.n];
        return `<h3>${esc(p.hora)} · ${esc(p.titulo)}</h3>
          ${r.seguranca ? `<p>Segurança lembrada antes do desfecho: ${SEGURANCA_DA_ESCOLHA[r.seguranca - 1]}.</p>` : ''}
          ${r.informacao?.trim() ? `<p><strong>Informação que poderia mudar a decisão:</strong> ${esc(r.informacao.trim())}</p>` : ''}`;
      }).join('')}
    </section>`;
  }
  return `<section class="cartao"><h2>Segurança na escolha</h2>
    <p class="sub">Reflexão opcional sobre o que você lembra de sentir naquele momento.</p>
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
  gravarPartida('revelacao');
}
function abaBalanco(E, exportar = false) {
  const r = rev.dados, registros = registrosDoBalanco(r.pontos);
  const dados = indicadoresDaSessao(r.pontos, retomadas?.registros);
  const ultimo = r.pontos.at(-1), total = r.pontos.length;
  if (!ultimo) return '<section class="cartao estreita"><h2>Sem decisões registradas</h2><p>Este resultado não contém registros suficientes para montar o balanço.</p></section>';
  const totalRetomadas = retomadas?.registros?.flat().length || 0;
  const pergunta = 'Escolha uma decisão registrada. O que você pretendia, o que podia prever naquele momento e como justificaria a ação diante de quem foi afetado? Cite uma evidência da sessão.';
  return `<div class="estreita">
    <section class="cartao ${E}" aria-labelledby="resultado-dia">
      <h2 id="resultado-dia">Dia concluído</h2>
      <p><strong>Objetivo.</strong> Tomar decisões ao longo do dia e refletir sobre os conflitos éticos envolvidos.</p>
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
        ${p.tinhaInfo ? `<dt>Informação adicional</dt><dd>${p.abriuInfo ? 'Consultada antes de decidir.' : 'Disponível, ficou sem consulta.'}</dd>` : ''}
        ${p.caracteristica ? `<dt>Uma leitura possível</dt><dd>${esc(p.caracteristica)}</dd>` : ''}</dl>
      </li>`).join('')}</ol>
    </section>
    ${comparacaoRetomadas(dados)}
    ${reflexaoDaEscolha(r.pontos, exportar)}
    <section class="cartao ${E}"><details class="conceito"><summary>Como os registros são contados</summary>
      <dl><dt>Decisões</dt><dd>Uma por cena concluída, em ordem de ocorrência. As retomadas são contadas à parte.</dd>
      <dt>Consulta</dt><dd>Uma abertura por cena em que a informação estava disponível. Cenas sem informação disponível ficam fora do denominador.</dd>
      <dt>Intervalo até escolher</dt><dd>Segundos entre abrir a cena e confirmar a escolha. A mediana usa só as cenas com tempo registrado. O intervalo inclui pausas, por isso descreve o uso da atividade.</dd>
      ${dados.pares ? '<dt>Retomadas comparáveis</dt><dd>Entram somente os pares com registros antes e depois, no mesmo tema e nível de exigência. O par conta como estratégia repetida quando a alternativa equivalente é escolhida nos dois casos.</dd>' : ''}
      <dt>Privacidade</dt><dd>Os registros são da sessão individual. Você decide se quer salvar uma cópia.</dd></dl>
    </details></section>
    <section class="cartao ${E}">
      <h2>Para refletir</h2>
      <p>${pergunta}</p>
      <details class="conceito"><summary>Entre o impulso e a escolha</summary>
        <dl>
          <dt>O que você percebia?</dt><dd>Recupere o que sabia naquele momento. Considere o tempo, as regras e as possibilidades de ação que você via.</dd>
          <dt>O que você pretendia e por quê?</dt><dd>O objetivo da ação é a intenção. A razão que levou você a buscá-lo é o motivo.</dd>
          <dt>O que você fez e o que aconteceu?</dt><dd>Compare a ação registrada com o efeito mostrado na história. Pense quais efeitos poderiam ser previstos antes da decisão.</dd>
        </dl>
        <p>Ao aplicar a reflexão a outro caso, escolha uma informação que você verificaria antes de agir.</p>
        <p class="suave pequeno">Adaptado do material didático <cite>Entre o impulso e a escolha</cite>, do Prof. Dr. Mário César Nascimento.</p>
      </details>
      <div class="acoes">${botaoAba('decisoes', 'Rever decisões')}${botaoAba('aplicar', 'Aplicar a outro caso', 'principal')}${totalRetomadas ? botaoAba('sintese', 'Comparar retomadas') : ''}</div>
      <div class="acoes"><button class="btn secundario" data-acao="recomecar">Viver o dia de novo</button>
        <button class="btn secundario" data-acao="escolher-dia">Escolher outro dia</button></div>
    </section>
  </div>`;
}
function abaCurvas(E) {
  const r = rev.dados, sel = rev.sel;
  const dados = indicadoresDaSessao(r.pontos);
  if (!r.pontos.length) return '<p class="cartao estreita">Sem pontos para exibir.</p>';
  return `
    <section class="cartao painel ${E}">
      <h2>Intervalo até cada decisão</h2>
      ${graficoTempo(r.pontos, dados)}
    </section>
    <details id="pesos-alternativas" class="cartao ${E}"><summary>Explorar os pesos das alternativas</summary>
    <p class="sub">Estas curvas vêm da autoria do percurso. Os valores descrevem as alternativas em cada cena.</p>
    <div class="revela-topo">
      <section class="cartao painel ${E}" style="--n:1">
        <div class="bloco-grafico">
          <h3>Razão, emoção e impulso</h3>
          <p class="sub">Peso de 0 a 100% por decisão, em ordem de ocorrência. Selecione um ponto para rever a cena.</p>
          <div class="legenda">${['razao', 'emocao', 'impulso'].map(s => `<span><i style="background:${COR[s]}"></i>${NOME[s]}</span>`).join('')}</div>
          ${graficoLinhas(r.pontos, sel)}
        </div>
      </section>
      ${cartaoDetalhe(r.pontos[sel], E)}
    </div>
    <section class="cartao painel ${E}" style="--n:3">
      <div class="duas">
        <div class="bloco-grafico">
          <h3>O certo ou o desfecho</h3>
          <p class="sub">Acima, aproximação com dever ou princípio. Abaixo, com a consideração das consequências.</p>
          ${graficoCertoDesfecho(r.pontos, sel)}
        </div>
        <div class="bloco-grafico">
          <h3>Margem de escolha</h3>
          <p class="sub">Quanto cada momento deixava você escolher. Barra baixa: pouca liberdade real.</p>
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
    <section class="cartao ${E}">${valoresDasCurvas(r.pontos)}</section>
    </details>`;
}

function abaDecisoes(E) {
  const r = rev.dados;
  return `<div class="estreita"><section class="cartao ${E}" style="--n:1">
      ${r.pontos.map((p, i) => {
        const minha = contestacoes[i];
        return `<article class="decisao">
          <p class="rotulo">Decisão ${p.n} · ${esc(p.hora)}</p>
          <h3>${esc(p.titulo)}</h3>
          <p class="escolhido">${esc(p.escolha)}</p>
          ${p.caracteristica ? `<p>Uma leitura possível: ${esc(p.caracteristica)}</p>` : ''}
          <div class="sinais">${sinaisDe(p)}${condicoesDe(p)}</div>
          <p class="desfecho">${esc(p.desfecho)}</p>
          <div class="conceito"><strong>${esc(p.conceito.titulo)}</strong><p>${esc(p.conceito.texto)}</p></div>
          ${rev.abertas[i]
            ? `<div class="chips" role="group" aria-label="Qual foi o seu motivo?">${MOTIVOS.map((m, k) => `<button class="chip" data-acao="motivo" data-i="${i}" data-k="${k}" aria-pressed="${minha === k}">${esc(m)}</button>`).join('')}</div>`
            : `<div class="acoes"><button class="btn secundario" data-acao="contestar" data-i="${i}">Registrar o que pesou</button></div>`}
          ${minha != null ? `<p class="sua-leitura">Sua leitura: ${esc(MOTIVOS[minha])}.</p>` : ''}
        </article>`;
      }).join('')}
    </section></div>`;
}

function telaRetomadas() {
  const { rodada, pos, rodadas, consultou } = retomadas;
  const caso = rodadas[rodada][pos];
  const { forma } = caso;
  const opcoes = caso.opcoes;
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
            consultou ? bilheteConsulta(forma.fato) : botaoConsulta('consultar-retomada'))}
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
}

function responderRetomada(escolha) {
  const { rodada, pos, rodadas, consultou, registros } = retomadas;
  registros[rodada].push({ ...rodadas[rodada][pos], escolha, consultou });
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

function relatorioRepeticao(E) {
  const pares = cruzarRodadas(retomadas.registros[0], retomadas.registros[2]);
  const grupos = EXIGENCIAS.map((titulo, nivel) => [titulo, pares.filter(p => p.nivel === nivel)]);
  return `<section class="cartao ${E}" style="--n:2">
    <h3>O que se repetiu nas suas decisões</h3>
    <p>Antes e depois do dia, você respondeu a situações diferentes com conflitos semelhantes. Em cada par, o nível de exigência foi o mesmo nas duas situações. Agora você pode ver onde seu modo de agir ou de buscar informação se repetiu e interpretar suas escolhas pelos conceitos de ética.</p>
    <div class="par">${grupos.map(([titulo, itens]) => `<div>
      <h4>${titulo}</h4>
      <p>Consulta em ${itens.flatMap(p => [p.antes, p.depois]).filter(r => r.consultou).length} de ${itens.length * 2} decisões.</p>
      <p>Mesma estratégia em ${itens.filter(p => p.repetiuEscolha).length} de ${itens.length} pares.
        Mesmo comportamento de consulta em ${itens.filter(p => p.repetiuConsulta).length} de ${itens.length}.</p>
      ${itens.map(p => `<details class="conceito">
        <summary>${esc(p.tema)} · ${p.repetiuEscolha ? 'estratégia repetida' : 'estratégia diferente'}</summary>
        <p><strong>Conceito ético:</strong> ${esc(p.lente.titulo)}</p>
        <ol>${[p.antes, p.depois].map(registro => `<li>
          <strong>${esc(registro.forma.titulo)}</strong>
          <p>${esc(registro.opcoes[registro.escolha])}</p>
          <p>${esc(registro.leituras[registro.escolha])}</p>
          <p class="suave pequeno">${registro.consultou ? 'Consultou a informação adicional.' : 'Seguiu sem abrir a informação adicional.'}</p>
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
        <p class="suave pequeno">${r.consultou ? 'Consultou a informação adicional.' : 'Seguiu sem abrir a informação adicional.'}</p>
      </li>`).join('')}</ol>
    </details>`).join('')}
    <p class="suave pequeno">As situações têm contextos diferentes e aconteceram na mesma sessão. A urgência faz parte do contexto. As leituras éticas são interpretações das ações, e uma mesma ação pode ter motivos diferentes.</p>
  </section>`;
}

function relatorioTensao(E) {
  const pontos = rev.dados.pontos;
  const conflito = pontos.find(p => p.cenaId === 'horario');
  return `<section class="cartao ${E}" style="--n:2">
    <h3>Quando trabalho e faculdade disputaram o mesmo tempo</h3>
    <p>A escala do trabalho, a possibilidade de outra advertência, a entrega e a prova colocaram compromissos importantes em conflito.</p>
    <p><strong>Sua escolha:</strong> ${esc(conflito.escolha)}</p>
    <p><strong>O que aconteceu:</strong> ${esc(conflito.desfecho)}</p>
    <p class="suave pequeno">${conflito.abriuInfo ? 'Você perguntou sobre a possibilidade de trocar a escala.' : 'Você decidiu sem perguntar sobre a possibilidade de trocar a escala.'}</p>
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
    <h3>Nas situações de mais e de menos estresse</h3>
    <p class="suave pequeno">Cada cena do seu dia foi sorteada com um nível de estresse na história (baixo, médio ou alto). É o nível da situação, não o que você sentiu. As cenas mudam de um nível para outro, então use o que segue para conversar e discordar, não como veredito.</p>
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
    <p class="suave pequeno">Cada cena exercita uma competência ética. Aqui estão as que apareceram no seu dia, com a pergunta para levar à discussão.</p>
    <ul class="achados">${mapa.map(e => `<li><strong>${esc(e.titulo)}.</strong> ${esc(e.competencia)} <span class="suave">Cenas: ${e.cenas.map(esc).join(' · ')}.</span><br><em>${esc(e.pergunta)}</em>
      <details class="conceito mini"><summary>Conceitos deste eixo</summary><ul class="limpa pequeno">${verb(e.verbetes).map(c => `<li><strong>${esc(c.termo)}${c.autor ? ` (${esc(c.autor)})` : ''}.</strong> ${esc(c.def)}</li>`).join('')}</ul></details></li>`).join('')}</ul>
  </section>`;
}

function abaSintese(E) {
  const r = rev.dados;
  const motivos = MOTIVOS.map((texto, i) => ({
    texto, total: Object.values(contestacoes).filter(motivo => motivo === i).length
  })).filter(motivo => motivo.total > 0).sort((a, b) => b.total - a.total);
  const leituras = Object.entries(r.medias).sort((a, b) => b[1] - a[1]);
  return `
    <section class="cartao ${E}" style="--n:1">
      <h2>O seu dia, em resumo</h2>
      <ul class="limpa">
        <li><strong>Leitura das alternativas do percurso</strong>
          <ul>${leituras.map(([chave, valor]) => `<li>${NOME[chave]} · ${Math.round(valor * 100)}%</li>`).join('')}</ul>
        </li>
        <li>${consultaDoBalanco(r.conferiu, r.podiaConferir)}</li>
        <li><strong>O que você disse que pesou</strong>
          ${motivos.length
            ? `<ul>${motivos.map(m => `<li>${esc(m.texto)} · ${m.total} ${m.total === 1 ? 'decisão' : 'decisões'}</li>`).join('')}</ul>`
            : 'Você pode registrar seus motivos na aba Decisões.'}
        </li>
      </ul>
      <p class="suave pequeno" style="margin-top:12px">Compare os pesos das alternativas com os motivos que você relatou. Pense onde convergem e onde a mesma ação pode ter justificativas diferentes.</p>
    </section>
    ${relatorioNiveis(E)}
    ${relatorioEixos(E)}
    ${D().completo && retomadas?.registros?.[0] ? relatorioRepeticao(E) + relatorioTensao(E) : ''}
    <div class="par">
      <section class="cartao ${E}" style="--n:2">
        <h3>Sete perguntas para rever o dia</h3>
        <table class="sintese"><tbody>
          ${SINTESE.map(([p, c]) => `<tr><td>${esc(p)}</td><td>${esc(c)}</td></tr>`).join('')}
        </tbody></table>
      </section>
      <section class="cartao ${E}" style="--n:3">
        <h3>Para argumentar</h3>
        <ul class="limpa">
          <li>Que decisão você manteria, mesmo sabendo o desfecho?</li>
          <li>Que decisão você mudaria, e o que precisaria ter percebido antes?</li>
          <li>Em que momento você tinha menos liberdade do que parecia? E mais?</li>
          <li>Qual das suas escolhas você conseguiria justificar diante de todos os envolvidos?</li>
        </ul>
      </section>
    </div>
    <div class="estreita">
      ${D().completo ? `<details class="conceito"><summary>${esc(BASE_ESTRESSE.titulo)}</summary><p>${esc(BASE_ESTRESSE.texto)}</p><ul class="limpa pequeno">${BASE_ESTRESSE.referencias.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
      <p class="aviso">Simulação de aprendizagem. As leituras são interpretações para discutir em aula.${retomarNaAba ? ' O dia está disponível nesta aba.' : ''}</p>

    </div>`;
}

const INTRO = {
  balanco: 'O que aconteceu, quais escolhas ajudam a explicar e uma pergunta para levar adiante.',
  curvas: 'Veja os intervalos registrados na sessão e explore os pesos das alternativas em separado.',
  decisoes: 'Reveja a ação, o desfecho e o conceito. Se quiser, registre o que pesou para você em cada decisão.',
  sintese: 'O percurso inteiro, para rever e argumentar.',
  aplicar: 'Exercite um conceito do dia em uma nova situação do cotidiano.'
};

const MIN_APLICACAO = 40; // caracteres para liberar o conceito e a cópia do texto
function abaAplicar(E) {
  const ok = rev.respostaAplicacao.trim().length >= MIN_APLICACAO;
  return `<div class="estreita"><section class="cartao ${E}" style="--n:1">
    <h2>${esc(D().APLICACAO.titulo)}</h2>
    <p>${esc(D().APLICACAO.situacao)}</p>
    <label for="resposta-aplicacao"><strong>${esc(D().APLICACAO.pergunta)}</strong></label>
    <textarea id="resposta-aplicacao" rows="6" maxlength="2000" aria-describedby="aviso-aplicacao">${esc(rev.respostaAplicacao)}</textarea>
    <p id="aviso-aplicacao" class="suave pequeno">Escreva a sua decisão e o porquê, com as suas palavras (pelo menos uma ou duas frases). Sem nota. O texto fica nesta aba. Você pode copiar ou baixar para levar à discussão.</p>
    <div class="acoes" id="acoes-aplicacao"><button class="btn principal" data-acao="copiar-texto" ${ok ? '' : 'disabled'}>Copiar meu texto</button><button class="btn secundario" data-acao="baixar-texto" ${ok ? '' : 'disabled'}>Baixar (.txt)</button></div>
    <p id="retorno-texto" class="suave pequeno" role="status"></p>
    <details class="conceito" id="conceito-aplicacao"${ok ? '' : ' hidden'}><summary>Explorar o conceito depois de refletir</summary><p>${esc(D().APLICACAO.leitura)}</p></details>
  </section></div>`;
}
function textoDaAplicacao() {
  const A = D().APLICACAO;
  return `Limiar Ético · ${D().nome}\n${A.titulo}\n\n${A.situacao}\n\n${A.pergunta}\n\nMinha resposta:\n${rev.respostaAplicacao.trim()}\n`;
}
function atualizarAplicacao() {
  const ok = rev.respostaAplicacao.trim().length >= MIN_APLICACAO;
  document.querySelectorAll('#acoes-aplicacao button').forEach(b => { b.disabled = !ok; });
  const c = document.querySelector('#conceito-aplicacao');
  if (c) c.hidden = !ok;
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
  const cena = tela === 'cena' && visao ? { ordem: visao.ordem, inicio: visao.inicio, abriuInfo: visao.abriuInfo } : null;
  gravarJSON(CHAVE_PARTIDA, { dia, est, retomadas, rev, contestacoes, tela, cena });
}

function descartarPartida() {
  clearTimeout(visao?.relogio);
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
  Object.assign(contestacoes, partida.contestacoes);
  retomarNaAba = true;
  try { render(); foco(); return true; }
  catch { descartarPartida(); return false; }
}

function cartaoLevar(E) {
  return `<div class="estreita"><section class="cartao ${E}">
    <h3>Levar o seu dia</h3>
    <p class="suave pequeno">Escolha os blocos que quer salvar, em PDF ou em imagem.</p>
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
    for (const k of Object.keys(contestacoes)) delete contestacoes[k];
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
  else if (a === 'motivo') mantendoRolagem(() => { contestacoes[i] = Number(alvo.dataset.k); });
}

document.addEventListener('click', e => {
  const alvo = e.target.closest('[data-acao]');
  if (alvo) acao(alvo);
});
app.addEventListener('change', e => {
  if (e.target.id === 'escolha-reflexao') {
    rev.reflexaoCena = Number(e.target.value);
    app.querySelector('#campos-reflexao').innerHTML = camposReflexao(rev.reflexaoCena);
    gravarPartida('revelacao');
  }
  if (e.target.name === 'seguranca-escolha') {
    guardarReflexao({ seguranca: Number(e.target.value) });
    app.querySelector('[data-acao="limpar-seguranca"]').disabled = false;
  }
});
app.addEventListener('input', e => {
  if (e.target.id === 'informacao-reflexao') guardarReflexao({ informacao: e.target.value });
  if (e.target.id === 'resposta-aplicacao') { rev.respostaAplicacao = e.target.value; atualizarAplicacao(); gravarPartida('revelacao'); }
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
