// Professor: o "cérebro" do jogo roda neste aparelho. Entra com Google (lista de mestres), abre a sala, publica o estado
// para o telão e para os celulares e processa os pedidos da turma. O desenho é o mesmo do Comitê de Ética.
import { estadoInicial, reduzir, progresso } from "../engine.js";
import { renderProfessor, acaoProfessor, ligarSinal, SEM_SINAL_S } from "../views/professor.js";
import { novoLocal } from "../views/aluno.js";
import { passoAuto, perfilBot, papelBully } from "../bots.js";
import { ico } from "../views/desenho.js";
import { montar } from "../ui.js";
import { conectar, abrirSala, retomarSala, lerSala, agoraSala, chaveEtapa } from "./transporte.js";

import { JOGO, linkAluno, linkTelao } from "./entrada.js";
const CHAVE = "vilaetica-prof-sala";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const app = document.getElementById("app");
let st = estadoInicial(), sala = null, liberada = true, deslocado = false;
const subs = new Set(); let agendado = false;
function dispatch(a) {
  if (deslocado) return;
  const antes = chaveEtapa(st);
  if (a.t === "remover" && st.alunos[a.id] && !st.alunos[a.id].auto) sala?.removerVinculo(a.id);
  st = reduzir(st, a);
  if (chaveEtapa(st) !== antes || a.t === "voltar") st.inicioFase = agoraSala();
  sala?.publicar();
  if (!agendado) { agendado = true; requestAnimationFrame(() => { agendado = false; subs.forEach((f) => f()); }); }
}
const topo = (sub) => `<div class="ent-topo">${ico("app-mosaico-vila")}<div><div class="ent-kicker">Sala de jogo · professor</div><div class="ent-titulo">Mosaico Vila Ética</div></div></div>${sub || ""}`;
const lacre = `<img class="cadeado" src="../assets/icones/cadeado-fechado.png" width="36" height="36" alt="" aria-hidden="true">`;

async function telaLogin(msg) {
  app.innerHTML = topo() + `<div class="ent-wrap"><div class="ent-card escuro" style="max-width:460px;margin:0 auto;width:100%"><p class="ent-rot">Conduzir</p><h2>Entrar como professor</h2>
    <p class="ent-aviso">Entre com a conta Google que está na lista de professores autorizados. A turma entra pelo código ou pelo QR, sem cadastro.</p>
    <button class="btn professor block" id="google"><span class="entrada-prof">${lacre}Entrar com Google</span><small>Só o Professor tem a chave</small></button>
    <p class="ent-erro" id="erro" role="alert">${esc(msg || "")}</p><a class="ent-link" href="../index.html">Voltar</a></div></div>`;
  const b = await conectar();
  document.getElementById("google").onclick = () => {
    // sem await antes do signInWithPopup: o Safari do iPhone bloqueia a janela do Google se houver
    b.entrarGoogleNoToque().then(async (u) => {
      if (!(await b.ehMestre(u.email))) { await b.sair(); telaLogin("Esta conta não está na lista de professores autorizados."); return; }
      preparar();
    }).catch((e) => { document.getElementById("erro").textContent = e && e.code === "auth/popup-closed-by-user" ? "A janela do Google foi fechada." : "Não consegui entrar. Tente de novo."; });
  };
}

function preparar(msg) {
  const guardado = sessionStorage.getItem(CHAVE) || localStorage.getItem(CHAVE);
  app.innerHTML = topo() + `<main class="ent-wrap"><section class="ent-card escuro"><p class="ent-rot">Conduzir</p><h2>Preparar sala</h2>
    <p class="ent-aviso">Crie uma sala para mostrar o código e o QR. A partida começa só depois de formar as famílias.</p>
    ${guardado ? '<button class="btn block" id="retomar">Retomar minha sala</button>' : ""}
    <button class="btn block" id="codigo-sala">Retomar por código</button>
    <button class="btn block" id="criar">Criar sala</button>
    <p class="ent-erro" role="alert">${esc(msg || "")}</p><a class="ent-link" href="../index.html">Voltar à abertura</a></section></main>`;
  document.getElementById("criar").onclick = () => abrir();
  document.getElementById("codigo-sala").onclick = () => {
    const cod = (prompt("Código da sua sala") || "").toUpperCase().trim();
    if (cod && /^[A-Z0-9]{5}$/.test(cod)) abrir(cod);
  };
  const retomar = document.getElementById("retomar");
  if (retomar) retomar.onclick = () => abrir(guardado);
}
async function abrir(codigo) {
  app.innerHTML = topo() + `<div class="ent-wrap"><p class="ent-aviso" role="status">Abrindo a sala…</p></div>`;
  try {
    if (codigo) {
      const sv = localStorage.getItem(CHAVE + ":" + codigo);
      const info = await lerSala(codigo);
      if (!info) throw new Error("Não encontrei o estado salvo da sua sala. Você pode criar uma nova.");
      st = sv ? JSON.parse(sv) : null;
      sala = await retomarSala(codigo, aoEntrar, aoAcao);
      liberada = info.liberada;
    } else {
      sala = await abrirSala(JOGO, aoEntrar, aoAcao); st = estadoInicial(); liberada = true;
    }
    seq = Number(localStorage.getItem(CHAVE + ":seq:" + sala.codigo)) || 0;
    await sala.iniciar(
      () => ({ privado: { st, seq }, publico: st, liberada: liberada && !st.encerrada }),
      (mem) => { st = mem.st; seq = mem.seq; },
      (texto, fim) => {
        const aviso = document.getElementById("rede-sala");
        if (aviso) aviso.textContent = texto;
        if (fim) {
          deslocado = true;
          document.querySelectorAll("button,input,select").forEach((el) => { el.disabled = true; });
        }
      }
    );
    if (!st) throw new Error("A sala antiga depende da cópia do navegador original.");
    st.codigo = sala.codigo;
    st.inicioFase ||= agoraSala();
    localStorage.setItem(CHAVE, sala.codigo);
    localStorage.setItem(CHAVE + ":" + sala.codigo, JSON.stringify(st));
    ligarSinal((id) => (st.alunos[id]?.auto ? null : sala.sinalDe(id)));
    painel();
  } catch (e) { sala?.cancelar(); preparar(e.message || "Não consegui abrir a sala."); }
}

let seq = 0;
function aoEntrar(nome, uid, reassumir, atual) {
  if (st.encerrada) return { ok: false, erro: "Esta aula foi encerrada pelo professor." };
  if (atual && st.alunos[atual]) return { ok: true, id: atual };   // o mesmo celular de volta
  if (!nome) return { ok: false, erro: "Digite seu nome." };
  const chave = (x) => String(x || "").trim().toLowerCase();
  const ex = st.ordem.find((i) => !st.alunos[i]?.auto && chave(st.alunos[i]?.nome) === chave(nome));
  if (ex) {   // R43: o mesmo nome. Com sinal: ocupado. Sem sinal: pode ser a mesma pessoa voltando de outro aparelho
    const sem = sala ? sala.sinalDe(ex) : Infinity;
    if (sem <= SEM_SINAL_S) return { ok: false, erro: "Esse nome já está na sala. Use outro nome (por exemplo, com o sobrenome)." };
    if (!reassumir) return { ok: false, cod: 412, erro: "Esse nome já está na sala, mas ninguém está usando agora. Se for você, toque em “Sou eu, voltar”." };
    return { ok: true, id: ex };
  }
  if (!liberada) return { ok: false, erro: "Novas entradas estão fechadas. Fale com o professor." };
  if (st.fase !== "entrada") return { ok: false, erro: "As famílias já foram formadas. Fale com o professor." };
  seq = Math.max(seq, ...st.ordem.map((i) => (/^a\d+$/.test(i) ? +i.slice(1) : 0))) + 1;   // ids nunca se repetem, mesmo depois de expulsões
  const id = `a${seq}`;
  localStorage.setItem(CHAVE + ":seq:" + sala.codigo, String(seq));
  dispatch({ t: "entrar", id, nome });
  return { ok: true, id };
}
function aoAcao(a, id, etapa) {
  if (st.encerrada || !st.alunos[id] || (etapa && etapa !== chaveEtapa(st))) return false;
  dispatch(a);
  return true;
}

function painel() {
  const raiz = new URL("../", location.href);
  const link = linkAluno(raiz, sala.codigo);
  const telaoLink = linkTelao(raiz, sala.codigo);
  let qr = ""; try { qr = window.MosaicoQR ? window.MosaicoQR.svg(link, { rotulo: "Código QR para entrar na sala " + sala.codigo }) : ""; } catch {}
  app.innerHTML = topo() + `<div class="ent-wrap"><div class="ent-card escuro"><div class="pro-faixa"><div class="pro-qr">${qr}</div>
      <div><p class="ent-rot">Código da sala</p><div class="pro-cod">${sala.codigo}</div><p class="ent-aviso">A turma entra por este código ou pelo QR, sem cadastro.</p></div></div>
      <div class="row pro-convite-acoes"><button class="btn sm sec" id="copiar">Copiar link de entrada</button><a class="btn contorno" href="${telaoLink}" target="_blank" rel="noopener">Abrir telão</a>
      <button class="btn sm sec" id="lib"></button></div><p id="rede-sala" class="ent-erro" role="alert"></p><p id="convite-status" class="ent-aviso" role="status"></p><input class="ent-nome" hidden readonly aria-label="Link de entrada" id="link-copiavel" value="${esc(link)}"></div>
    <div id="prof" class="card"></div></div>
    <div class="pro-barra"><button class="btn sm red" id="encerrar">Encerrar a aula</button><button class="btn sm sec" id="sair2">Sair do painel</button></div>`;
  const prof = montar(document.getElementById("prof"), () => renderProfessor(st), (a, el) => acaoProfessor(a, el, dispatch), () => {});
  subs.add(() => prof.draw()); prof.draw(true);
  setInterval(() => prof.draw(), 5000);   // o sinal dos celulares muda sem o estado mudar
  subs.add(() => { sala.publicar(); localStorage.setItem(CHAVE + ":" + sala.codigo, JSON.stringify(st)); });
  sala.publicar();
  const status = document.getElementById("convite-status");
  document.getElementById("copiar").onclick = async () => {
    const campo = document.getElementById("link-copiavel");
    try { await navigator.clipboard.writeText(link); campo.hidden = true; status.textContent = "Link copiado."; }
    catch { campo.hidden = false; campo.focus(); campo.select(); status.textContent = "Selecione e copie o link de entrada."; }
  };
  const lib = document.getElementById("lib");
  const atualizarLib = () => {
    lib.textContent = liberada ? "Fechar novas entradas" : "Reabrir entradas";
    lib.className = "btn sm " + (liberada ? "sec" : "warn");
    lib.disabled = !!st.encerrada || st.fase !== "entrada";
  };
  lib.onclick = async () => {
    lib.disabled = true;
    try {
      liberada = !liberada; sala.publicar(); await sala.salvar();
      status.textContent = liberada ? "Novas entradas abertas." : "Novas entradas fechadas. Quem já entrou pode voltar.";
    } catch { status.textContent = "Não consegui alterar as entradas. Tente de novo."; }
    atualizarLib();
  };
  atualizarLib(); subs.add(atualizarLib);
  const sairDoPainel = async () => {
    if (!st.encerrada && !confirm("Sair sem encerrar a aula? O telão e os celulares precisarão esperar até você voltar ao painel.")) return;
    try { await sala.encerrar(); } catch { return; } const b = await conectar(); await b.sair(); location.href = "../index.html";
  };
  document.getElementById("sair2").onclick = sairDoPainel;
  // R44: encerrar a aula para todos (reabrir desfaz); a barra fica sempre visível, mesmo rolando a tela
  const enc = document.getElementById("encerrar");
  enc.onclick = async () => {
    if (st.encerrada) { dispatch({ t: "reabrir" }); return; }
    if (!confirm("Encerrar a aula para todos? O telão e os celulares mostram “Aula encerrada”. Os dados ficam guardados e você pode reabrir depois.")) return;
    liberada = false; dispatch({ t: "encerrar" });
    await sala.salvar().catch(() => {});
  };
  const barra = () => { enc.textContent = st.encerrada ? "Reabrir a aula" : "Encerrar a aula"; enc.className = "btn sm " + (st.encerrada ? "ok" : "red"); };
  subs.add(barra); barra();
  // os vizinhos automáticos jogam sempre; na sala real, quem roda isto é o aparelho de quem conduz
  const locs = {};
  setInterval(() => {
    if (st.encerrada || deslocado) return;
    for (const id of st.ordem) {
      if (!st.alunos[id]?.auto) continue;
      const i = 500 + +id.slice(1);
      locs[id] ??= Object.assign(novoLocal(), { perfil: perfilBot(i), papelBully: papelBully(i) });
      passoAuto(st, id, locs[id], dispatch);
    }
  }, 600);
  window.__sala = { get st() { return st; }, dispatch, codigo: sala.codigo };
}

(async () => {
  const b = await conectar();
  const u = await b.usuario();
  if (u && (await b.ehMestre(u.email))) preparar(); else telaLogin();
})();
