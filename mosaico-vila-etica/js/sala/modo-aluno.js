// Aluno: entra pelo código (ou QR), recebe o estado publicado pelo professor e manda as ações como pedidos.
import { renderAluno, acaoAluno, novoLocal, temaFamilia } from "../views/aluno.js";
import { tickLazer, tocar } from "../views/lazer.js";
import { ico } from "../views/desenho.js";
import { montar, setPath } from "../ui.js";
import { ouvirEstado, entrarNaSala, enviarAcao, lerSala, normalizar, marcarPresencaAluno } from "./transporte.js";
import { EMOJIS } from "./entrada.js";
import { abrirTelaDaVila, fecharTelaDaVila } from "./tela-da-vila.js";

const app = document.getElementById("app");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const codigo = normalizar(new URLSearchParams(location.search).get("sala"));
const CH = "vilaetica-aluno-" + codigo;

function telaEntrada(msg, fechar = false, info = null) {
  const nomeSalvo = localStorage.getItem("vilaetica-nome") || "";
  let fig = localStorage.getItem("vilaetica-fig") || "";
  app.innerHTML = `<div class="al-entrada"><div class="row">${ico("app-mosaico-vila", "g")}<div><div class="ent-kicker">Sala de jogo</div><h1 class="ent-titulo">Mosaico Vila Ética</h1></div></div>
    <form class="ent-card" id="entrada" novalidate><p class="ent-rot">Participar</p><h2>Entrar com o código</h2>
    <label class="ent-field" for="cod">Código da sala</label>
    <input class="ent-cod" id="cod" maxlength="5" placeholder="CÓDIGO" value="${esc(codigo)}" autocomplete="off" autocapitalize="characters" aria-label="Código da sala">
    <label class="ent-field" for="nome">Seu nome para a sala</label><input class="ent-nome" id="nome" maxlength="24" placeholder="Seu nome" value="${esc(nomeSalvo)}" autocomplete="given-name" aria-label="Seu nome">
    <p class="ent-field" id="fig-rot" style="margin:0">Escolha a sua figurinha</p>
    <div class="fig-grade" id="figs" role="radiogroup" aria-labelledby="fig-rot">${EMOJIS.map((e) => `<button type="button" role="radio" data-fig="${e}" aria-checked="false" aria-label="Figurinha ${e}">${e}</button>`).join("")}</div>
    ${info?.preparo ? '<p class="sala-preparo" role="status">Sala em preparo. O professor ainda vai liberar a entrada.</p>' : ""}
    <button class="btn block" type="submit" id="ir">Entrar</button><p class="ent-erro" id="erro" role="alert">${esc(msg || "")}</p><p class="ent-aviso">Não precisa de cadastro.</p><a class="ent-link" href="../index.html">Voltar à abertura</a></form></div>`;
  const c = document.getElementById("cod"), n = document.getElementById("nome"), ir = document.getElementById("ir");
  c.oninput = () => { c.value = normalizar(c.value); document.getElementById("erro").textContent = ""; };
  if (fechar) n.focus();
  // figurinhas: a já escolhida por outra pessoa aparece apagada (até 40 pessoas ninguém repete)
  const figs = document.getElementById("figs"); let usadas = new Set(), todas = false;
  const pintarFigs = () => {
    if (!todas && fig && usadas.has(fig)) fig = "";
    figs.querySelectorAll("[data-fig]").forEach((b) => { const e = b.dataset.fig; b.setAttribute("aria-checked", String(e === fig)); b.disabled = !todas && usadas.has(e); });
  };
  figs.onclick = (ev) => { const b = ev.target.closest("[data-fig]"); if (!b || b.disabled) return; fig = b.dataset.fig; document.getElementById("erro").textContent = ""; pintarFigs(); };
  pintarFigs();
  if (codigo.length === 5 && info) ouvirEstado(codigo, (st) => {
    if (!document.body.contains(figs)) return;
    const hum = st.ordem.filter((i) => !st.alunos[i]?.auto);
    usadas = new Set(hum.map((i) => st.alunos[i].emoji).filter(Boolean)); todas = hum.length >= EMOJIS.length; pintarFigs();
  }, () => {}).catch(() => {});
  const entrar = async (reassumir) => {
    const cod = normalizar(c.value), nome = n.value.trim(), erro = document.getElementById("erro");
    if (cod.length < 5) { erro.textContent = "Digite o código de 5 letras ou números."; return; }
    if (!nome) { erro.textContent = "Digite seu nome."; return; }
    if (nome.replace(/[^\p{L}]/gu, "").length < 2) { erro.textContent = "Digite um nome com pelo menos 2 letras."; return; }
    if (!fig && !reassumir) { erro.textContent = "Escolha uma figurinha."; return; }
    ir.disabled = true; erro.textContent = "Entrando…"; document.getElementById("eu-box")?.remove();
    try {
      const id = await entrarNaSala(cod, nome, !!reassumir, fig);
      localStorage.setItem("vilaetica-nome", nome); if (fig) localStorage.setItem("vilaetica-fig", fig); sessionStorage.setItem("vilaetica-aluno-" + cod, id);
      if (cod !== codigo) { location.search = "?sala=" + cod; return; }
      jogar(id);
    } catch (e) {
      ir.disabled = false;
      if (e.cod === 412) {   // R43: o mesmo nome, mas ninguém está usando: pode ser a pessoa voltando
        erro.textContent = "";
        erro.insertAdjacentHTML("afterend", `<div id="eu-box" class="ent-confirma"><p><b>Já existe “${esc(nome)}” na sala, mas ninguém está usando agora.</b></p><button class="btn block" id="eu">Sou eu, voltar</button><button class="btn sec block" id="outro">Não sou eu, mudar o nome</button></div>`);
        document.getElementById("eu").onclick = () => entrar(true);
        document.getElementById("outro").onclick = () => { document.getElementById("eu-box")?.remove(); n.focus(); n.select(); };
      } else { if (e.cod === 413) { usadas.add(fig); fig = ""; pintarFigs(); } erro.textContent = e.message || "Não foi possível entrar."; }
    }
  };
  document.getElementById("entrada").onsubmit = (e) => { e.preventDefault(); if (!ir.disabled) entrar(false); };
}

function jogar(id) {
  document.body.classList.add("so-aluno");
  app.innerHTML = `<div class="vila-barra" id="vila-barra" hidden><button class="btn sm sec" id="ver-vila">${ico("telao")}Telão no celular: ver a vila</button></div><div id="tela" class="ph-screen" style="min-height:100vh"></div>`;
  const barraVila = document.getElementById("vila-barra");
  document.getElementById("ver-vila").onclick = () => abrirTelaDaVila(() => st);
  const root = document.getElementById("tela");
  let st = null; const loc = novoLocal();
  loc.manual = false;  // confirmação de ingresso vem antes do manual
  const dispatch = (a) => { enviarAcao(codigo, a).catch(() => {}); };
  const m = montar(root, () => (st ? (st.alunos[id] ? `<div class="phone"${temaFamilia(st, id)}>${renderAluno(st, id, loc)}</div>` : `<div class="phone"><div class="bd"><h2>Você saiu desta sala</h2><p class="muted">O professor tirou você da sala ou a sala foi reiniciada. Se foi engano, toque em “Entrar de novo” e use o mesmo nome.</p><button class="btn" data-a="sair-sala">Entrar de novo</button></div></div>`) : `<div class="phone"><div class="bd"><p class="muted">Conectando à sala…</p></div></div>`),
    (a, el) => { if (a === "sair-sala") { sessionStorage.removeItem(CH); location.reload(); return false; } return acaoAluno(a, el, { st, id, loc, dispatch }); },
    (path, v) => setPath(loc, path, v));
  ouvirEstado(codigo, (novo) => {
    st = novo; m.draw();
    const semProjetor = novo.conduz === "celular" && !!novo.alunos[id] && !novo.encerrada;   // Só celular: a tela da vila abre aqui
    barraVila.hidden = !semProjetor; if (!semProjetor) fecharTelaDaVila();
  }, () => {});
  marcarPresencaAluno(codigo);   // R43: o professor vê quem está com a tela aberta
  m.draw(true);
  // Momento do Lazer: o relógio dos mini jogos roda neste celular
  setInterval(() => {
    if (!st || st.fase !== "lazer" || !loc?.lz) return;
    const som = tickLazer(st, id, loc, dispatch);
    if (som) tocar(som);
    m.draw();
  }, 110);
  window.__aluno = { get st() { return st; }, id };
}

(async () => {
  if (codigo.length === 5) {
    const id = sessionStorage.getItem(CH);
    try {
      const info = await lerSala(codigo);
      if (id && info) { jogar(id); return; }
      telaEntrada(info ? "" : "Sala não encontrada. Confira o código.", !!info, info);
    } catch { telaEntrada("Não consegui verificar a sala. Confira a conexão e tente de novo."); }
  } else telaEntrada(codigo ? "Digite o código de 5 letras ou números." : "");
})();
