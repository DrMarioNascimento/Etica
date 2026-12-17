// Aluno: entra pelo código (ou QR), recebe o estado publicado pelo professor e manda as ações como pedidos.
import { renderAluno, acaoAluno, novoLocal, temaFamilia } from "../views/aluno.js";
import { tickLazer, tocar } from "../views/lazer.js";
import { ico } from "../views/desenho.js";
import { montar, setPath } from "../ui.js";
import { ouvirAluno, entrarNaSala, enviarAcao, lerSala, normalizar, marcarPresencaAluno, gerarCodigo, AVISO_VERSAO } from "./transporte.js";

const app = document.getElementById("app");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const codigo = normalizar(new URLSearchParams(location.search).get("sala"));
const CH = "vilaetica-aluno-" + codigo;

function telaEntrada(msg, fechar = false) {
  const nomeSalvo = localStorage.getItem("vilaetica-nome") || "";
  app.innerHTML = `<div class="al-entrada"><div class="row">${ico("app-mosaico-vila", "g")}<div><div class="ent-kicker">Sala de jogo</div><h1 class="ent-titulo">Mosaico Vila Ética</h1></div></div>
    <form class="ent-card" id="entrada" novalidate><p class="ent-rot">Participar</p><h2>Entrar com o código</h2>
    <label class="ent-field" for="cod">Código da sala</label>
    <input class="ent-cod" id="cod" maxlength="5" placeholder="CÓDIGO" value="${esc(codigo)}" autocomplete="off" autocapitalize="characters" aria-label="Código da sala">
    <label class="ent-field" for="nome">Seu nome para a sala</label><input class="ent-nome" id="nome" maxlength="24" placeholder="Seu nome" value="${esc(nomeSalvo)}" autocomplete="given-name" aria-label="Seu nome">
    <button class="btn block" type="submit" id="ir">Entrar</button><p class="ent-erro" id="erro" role="alert">${esc(msg || "")}</p><p class="ent-aviso">Não precisa de cadastro.</p><a class="ent-link" href="../index.html">Voltar à abertura</a></form></div>`;
  const c = document.getElementById("cod"), n = document.getElementById("nome"), ir = document.getElementById("ir");
  c.oninput = () => { c.value = normalizar(c.value); document.getElementById("erro").textContent = ""; };
  if (fechar) n.focus();
  const entrar = async (reassumir) => {
    const cod = normalizar(c.value), nome = n.value.trim(), erro = document.getElementById("erro");
    if (cod.length < 5) { erro.textContent = "Digite o código de 5 letras ou números."; return; }
    if (!nome) { erro.textContent = "Digite seu nome."; return; }
    const confirmacao = reassumir ? gerarCodigo() : undefined;
    ir.disabled = true; erro.textContent = reassumir ? `Mostre ${confirmacao} ao professor para confirmar a troca de aparelho.` : "Entrando…"; document.getElementById("eu-box")?.remove();
    try {
      const id = await entrarNaSala(cod, nome, !!reassumir, confirmacao);
      localStorage.setItem("vilaetica-nome", nome); sessionStorage.setItem("vilaetica-aluno-" + cod, id);
      if (cod !== codigo) { location.search = "?sala=" + cod; return; }
      jogar(id);
    } catch (e) {
      ir.disabled = false;
      if (e.cod === 412) {   // R43: o mesmo nome, mas ninguém está usando: pode ser a pessoa voltando
        erro.textContent = "";
        erro.insertAdjacentHTML("afterend", `<div id="eu-box" class="ent-confirma"><p><b>Já existe “${esc(nome)}” na sala, mas ninguém está usando agora.</b></p><button class="btn block" id="eu">Sou eu, voltar</button><button class="btn sec block" id="outro">Não sou eu, mudar o nome</button></div>`);
        document.getElementById("eu").onclick = () => entrar(true);
        document.getElementById("outro").onclick = () => { document.getElementById("eu-box")?.remove(); n.focus(); n.select(); };
      } else erro.textContent = e.message || "Não foi possível entrar.";
    }
  };
  document.getElementById("entrada").onsubmit = (e) => { e.preventDefault(); if (!ir.disabled) entrar(false); };
}

function jogar(id) {
  document.body.classList.add("so-aluno");
  app.innerHTML = `<div id="tela" class="ph-screen" style="min-height:100vh"></div>`;
  const root = document.getElementById("tela");
  let st = null; const loc = novoLocal();
  loc.manual = false;  // confirmação de ingresso vem antes do manual
  const dispatch = (a) => { enviarAcao(codigo, a).catch(() => {}); };
  const m = montar(root, () => (st ? (st.alunos[id] ? `<div class="phone"${temaFamilia(st, id)}>${renderAluno(st, id, loc)}</div>` : `<div class="phone"><div class="bd"><h2>Você saiu desta sala</h2><p class="muted">O professor tirou você da sala ou a sala foi reiniciada. Se foi engano, toque em “Entrar de novo” e use o mesmo nome.</p><button class="btn" data-a="sair-sala">Entrar de novo</button></div></div>`) : `<div class="phone"><div class="bd"><p class="muted">Conectando à sala…</p></div></div>`),
    (a, el) => { if (a === "sair-sala") { sessionStorage.removeItem(CH); location.reload(); return false; } return acaoAluno(a, el, { st, id, loc, dispatch }); },
    (path, v) => setPath(loc, path, v));
  const falhou = (erro) => {
    st = null;
    const aviso = erro?.message === AVISO_VERSAO ? AVISO_VERSAO : "Não foi possível abrir seu registro nesta sala.";
    root.innerHTML = `<div class="phone"><div class="bd"><p class="muted">${esc(aviso)}</p><button class="btn" data-a="sair-sala">Entrar de novo</button></div></div>`;
  };
  const espera = setTimeout(() => { if (!st) falhou(); }, 15000);
  ouvirAluno(codigo, id, (novo) => { clearTimeout(espera); st = novo; m.draw(); }, (erro) => { clearTimeout(espera); falhou(erro); });
  marcarPresencaAluno(codigo);   // R43: o professor vê quem está com a tela aberta
  m.draw(true);
  // Momento do Lazer: o relógio dos mini jogos roda neste celular
  setInterval(() => {
    if (!st || st.fase !== "lazer" || !loc?.lz) return;
    const som = tickLazer(st, id, loc, dispatch);
    if (som) tocar(som);
    m.draw();
  }, 110);
  if (localStorage.getItem("SALA_FALSA") === "1") window.__aluno = { get st() { return st; }, id };
}

(async () => {
  if (codigo.length === 5) {
    const id = sessionStorage.getItem(CH);
    try {
      const info = await lerSala(codigo);
      if (info && !info.compativel) { telaEntrada(AVISO_VERSAO); return; }
      if (id && info) { jogar(id); return; }
      telaEntrada(info ? "" : "Sala não encontrada. Confira o código.", !!info);
    } catch { telaEntrada("Não consegui verificar a sala. Confira a conexão e tente de novo."); }
  } else telaEntrada(codigo ? "Digite o código de 5 letras ou números." : "");
})();
