// Professor: o "cérebro" do jogo roda neste aparelho. Entra com Google (lista de mestres), abre a sala, publica o estado
// para o telão e para os celulares e processa os pedidos da turma. O desenho é o mesmo do Comitê de Ética.
import { estadoInicial, reduzir, progresso } from "../engine.js";
import { renderProfessor, acaoProfessor, ligarSinal, SEM_SINAL_S, itensTurma } from "../views/professor.js";
import { renderTelao } from "../views/telao.js";
import { abrirTelaDaVila } from "./tela-da-vila.js";
import { novoLocal } from "../views/aluno.js";
import { passoAuto, perfilBot, papelBully } from "../bots.js";
import { ico } from "../views/desenho.js";
import { montar } from "../ui.js";
import { conectar, abrirSala, retomarSala, lerSala, agoraSala, chaveEtapa } from "./transporte.js";

import { JOGO, EMOJIS, CONDUCOES, linkAluno, linkTelao } from "./entrada.js";
const CHAVE = "vilaetica-prof-sala";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const app = document.getElementById("app");
let st = estadoInicial(), sala = null, liberada = true, preparo = false, deslocado = false;
// Como você conduz: celular + telão (padrão), só celular ou só telão. Fica guardado neste aparelho.
const CH_CONDUZ = "vilaetica-conduz";
const lerConduz = () => { const v = localStorage.getItem(CH_CONDUZ); return CONDUCOES.includes(v) ? v : "ambos"; };
let conduz = lerConduz();
// campos da sala que não passam pelo motor do jogo (modo de condução e sala em preparo): vão junto no estado publicado
function marcar(campos) { if (deslocado) return; st = { ...st, ...campos }; sala?.publicar(); subs.forEach((f) => f()); }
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
    <div role="radiogroup" aria-label="Como você conduz" class="cz-grupo"><p class="ent-field" style="margin:0">Como você conduz</p>
      ${[["ambos", "Celular + telão", "Você comanda pelo celular e a turma vê o telão. A sala nasce em preparo: você abre o telão e libera a entrada."],
         ["celular", "Só celular", "Sem projetor. A tela da vila abre no celular de cada pessoa. A entrada já nasce liberada."],
         ["telao", "Só telão", "O computador ligado à TV é o painel e o telão. Os controles ficam num menu que você abre e fecha."]]
        .map(([v, t, d]) => `<label class="cz-op"><input type="radio" name="conduz" value="${v}" ${conduz === v ? "checked" : ""}><span><b>${t}</b><small>${d}</small></span></label>`).join("")}</div>
    ${guardado ? '<button class="btn block" id="retomar">Retomar minha sala</button>' : ""}
    <button class="btn block" id="criar">Criar sala</button>
    <button class="btn block" id="codigo-sala">Retomar por código</button>
    <p class="ent-erro" role="alert">${esc(msg || "")}</p><a class="ent-link" href="../index.html">Voltar à abertura</a></section></main>`;
  app.querySelectorAll('input[name="conduz"]').forEach((r) => { r.onchange = () => { conduz = r.value; localStorage.setItem(CH_CONDUZ, conduz); }; });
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
      liberada = info.liberada; preparo = !!info.preparo;
    } else {
      liberada = conduz === "celular"; preparo = !liberada;   // só celular: entra na hora; com telão: nasce em preparo
      sala = await abrirSala(JOGO, aoEntrar, aoAcao, { liberada }); st = estadoInicial();
    }
    seq = Number(localStorage.getItem(CHAVE + ":seq:" + sala.codigo)) || 0;
    // a sala fica guardada no banco: outro aparelho retoma o comando e a aba anterior perde os botões
    await sala.iniciar(
      () => ({ privado: { st, seq }, publico: st, liberada: liberada && !st.encerrada, preparo: preparo && !liberada }),
      (mem) => { st = mem.st; seq = mem.seq; },
      (texto, fim) => {
        const aviso = document.getElementById("rede-sala");
        if (aviso) aviso.textContent = texto;
        if (fim) {
          deslocado = true;
          document.querySelectorAll("button,input,select").forEach((el) => { el.disabled = true; });
          // o painel se redesenha sozinho: a cortina garante que nenhum botão desta aba volte a parecer ativo
          if (!document.getElementById("painel-parado")) {
            window.TurmaAoVivo?.fechar();
            document.body.insertAdjacentHTML("beforeend", `<div id="painel-parado" role="alertdialog" aria-modal="true" aria-label="Painel parado"><div class="ent-card escuro"><h2>Outro painel assumiu a sala</h2><p class="ent-aviso">Esta aba não comanda mais a aula. Nada do que foi feito se perdeu.</p><button class="btn block" id="recarregar-painel">Recarregar para retomar o comando aqui</button></div></div>`);
            document.getElementById("recarregar-painel").onclick = () => location.reload();
          }
        }
      }
    );
    if (!st) throw new Error("A sala antiga depende da cópia do navegador original.");
    if (codigo && CONDUCOES.includes(st.conduz)) conduz = st.conduz;   // a sala retomada segue como foi criada
    st.conduz = conduz; st.preparo = preparo && !liberada;
    st.inicioFase ||= agoraSala();
    st.codigo = sala.codigo;
    localStorage.setItem(CHAVE, sala.codigo);
    localStorage.setItem(CHAVE + ":" + sala.codigo, JSON.stringify(st));
    ligarSinal((id) => (st.alunos[id]?.auto ? null : sala.sinalDe(id)));
    painel();
  } catch (e) { sala?.cancelar(); preparar(e.message || "Não consegui abrir a sala."); }
}

let seq = 0;
function aoEntrar(nome, uid, reassumir, atual, forma, emoji) {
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
  if (!liberada) return { ok: false, erro: preparo ? "Sala em preparo. Aguarde o professor liberar a entrada e toque em Entrar de novo." : "Novas entradas estão fechadas. Fale com o professor." };
  if (st.fase !== "entrada") return { ok: false, erro: "As famílias já foram formadas. Fale com o professor." };
  seq = Math.max(seq, ...st.ordem.map((i) => (/^a\d+$/.test(i) ? +i.slice(1) : 0))) + 1;   // ids nunca se repetem, mesmo depois de expulsões
  const id = `a${seq}`;
  localStorage.setItem(CHAVE + ":seq:" + sala.codigo, String(seq));
  // figurinha: até 40 pessoas ninguém repete; sem figurinha (link antigo), o painel dá uma livre
  const humanos = st.ordem.filter((i) => !st.alunos[i]?.auto), usadas = new Set(humanos.map((i) => st.alunos[i].emoji).filter(Boolean));
  let fig = EMOJIS.includes(emoji) ? emoji : "";
  if (fig && humanos.length < EMOJIS.length && usadas.has(fig)) return { ok: false, cod: 413, erro: "Essa figurinha já foi escolhida. Escolha outra." };
  if (!fig) fig = EMOJIS.find((e) => !usadas.has(e)) || EMOJIS[seq % EMOJIS.length];
  dispatch({ t: "entrar", id, nome, emoji: fig });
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
  const soTelao = conduz === "telao", soCelular = conduz === "celular";
  const ROT = { ambos: "Celular + telão", celular: "Só celular", telao: "Só telão" };
  document.body.classList.toggle("modo-telao", soTelao);
  const convite = `<div class="ent-card escuro"><div class="pro-faixa"><div class="pro-qr">${qr}</div>
      <div><p class="ent-rot">Código da sala</p><div class="pro-cod">${sala.codigo}</div><p class="ent-aviso">A turma entra por este código ou pelo QR, sem cadastro.</p></div></div>
      <p class="ent-aviso cz-modo">Como você conduz: <b>${ROT[conduz]}</b></p>
      <button class="btn ok block" id="liberar" hidden>Liberar entrada</button>
      <div class="row pro-convite-acoes"><button class="btn sm sec" id="copiar">Copiar link de entrada</button>${soTelao ? "" : soCelular ? `<button class="btn contorno" id="ver-vila">${ico("telao")}Ver a tela da vila</button>` : `<a class="btn contorno" href="${telaoLink}" target="_blank" rel="noopener">Abrir telão</a>`}
      <button class="btn sm sec" id="lib"></button><button class="btn sm sec" id="turma">Turma · relatórios</button></div><p id="rede-sala" class="ent-erro" role="alert"></p><p id="convite-status" class="ent-aviso" role="status"></p><input class="ent-nome" hidden readonly aria-label="Link de entrada" id="link-copiavel" value="${esc(link)}"></div>`;
  const corpo = `<div class="ent-wrap">${convite}<div id="prof" class="card"></div></div>
    <div class="pro-barra"><button class="btn sm red" id="encerrar">Encerrar a aula</button><button class="btn sm sec" id="sair2">Sair do painel</button></div>`;
  // Só telão: a projeção ocupa a tela e o painel fica numa gaveta que quem conduz abre e fecha
  app.innerHTML = soTelao
    ? `<div class="telao" id="telao"><div id="telaoIn"></div><div class="tl-preparo" role="status">Sala em preparo · a entrada abre em instantes</div></div>
       <button class="btn sm sec tl-fs" id="fs">⛶ Tela cheia</button><button class="btn professor tl-abre" id="gaveta-abre" aria-expanded="false" aria-controls="gaveta">☰ Painel do professor</button>
       <aside class="pro-gaveta" id="gaveta" aria-label="Painel do professor" hidden><div class="row" style="justify-content:space-between;padding:10px 14px 0"><b>Painel do professor</b><button class="btn sm sec" id="gaveta-fecha">Fechar ✕</button></div>${corpo}</aside>`
    : topo() + corpo;
  if (soTelao) {
    const tin = document.getElementById("telaoIn"), tel = document.getElementById("telao"), gav = document.getElementById("gaveta"), abre = document.getElementById("gaveta-abre");
    const desenhaTelao = () => { tin.innerHTML = renderTelao(st, qr ? `<div class="pro-qr">${qr}</div>` : ""); tel.dataset.ano = st.ano || 1; tel.classList.toggle("em-preparo", !!st.preparo && st.fase === "entrada" && !st.encerrada); };
    let some = 0; const mostrar = () => { document.body.classList.add("mostra-botoes"); clearTimeout(some); some = setTimeout(() => document.body.classList.remove("mostra-botoes"), 3000); };
    ["mousemove", "touchstart", "pointerdown", "keydown"].forEach((ev) => addEventListener(ev, mostrar, { passive: true }));
    let visto = ""; subs.add(() => { const j = JSON.stringify(st); if (j !== visto) { visto = j; desenhaTelao(); } }); desenhaTelao();
    const gaveta = (ab) => { gav.hidden = !ab; abre.setAttribute("aria-expanded", String(ab)); abre.hidden = ab; };
    abre.onclick = () => gaveta(true); document.getElementById("gaveta-fecha").onclick = () => gaveta(false);
    gaveta(true);   // começa aberta: é aqui que se libera a entrada
    const fs = document.getElementById("fs");
    fs.onclick = () => {
      const raizEl = document.documentElement;   // a página inteira: a gaveta continua ao alcance em tela cheia
      if (document.fullscreenElement) document.exitFullscreen(); else if (raizEl.requestFullscreen) raizEl.requestFullscreen().catch(() => {});
    };
    document.addEventListener("fullscreenchange", () => { fs.textContent = document.fullscreenElement ? "✕ Sair da tela cheia" : "⛶ Tela cheia"; });
  }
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
  const lib = document.getElementById("lib"), liberar = document.getElementById("liberar");
  const atualizarLib = () => {
    const emPreparo = preparo && !liberada;
    liberar.hidden = !emPreparo || !!st.encerrada;
    lib.hidden = emPreparo;
    lib.textContent = liberada ? "Fechar novas entradas" : "Reabrir entradas";
    lib.className = "btn sm " + (liberada ? "sec" : "warn");
    lib.disabled = !!st.encerrada || st.fase !== "entrada";
    if (emPreparo && !status.textContent) status.textContent = soTelao ? "Sala em preparo: ninguém entra ainda. Quando a turma estiver olhando para a TV, toque em Liberar entrada." : "Sala em preparo: ninguém entra ainda. Abra o telão no computador da sala e toque em Liberar entrada.";
  };
  liberar.onclick = async () => {
    liberar.disabled = true;
    liberada = true; preparo = false; marcar({ preparo: false });
    try { await sala.salvar(); status.textContent = "Entrada liberada. Mostre o QR ou o código."; }
    catch { status.textContent = "Entrada liberada neste painel. A gravação ainda não foi confirmada: mantenha a página aberta."; }
    liberar.disabled = false; atualizarLib();
  };
  lib.onclick = async () => {
    lib.disabled = true;
    try {
      liberada = !liberada; preparo = false; sala.publicar(); await sala.salvar();
      status.textContent = liberada ? "Novas entradas abertas." : "Novas entradas fechadas. Quem já entrou pode voltar.";
    } catch { status.textContent = "Não consegui alterar as entradas. Tente de novo."; }
    atualizarLib();
  };
  atualizarLib(); subs.add(atualizarLib);
  document.getElementById("turma").onclick = () => {
    if (!window.TurmaAoVivo) { status.textContent = "Não consegui abrir a turma. Recarregue a página."; return; }
    window.TurmaAoVivo.abrir({ titulo: "Mosaico Vila Ética", sala: sala.codigo, unidade: "participante", encerrada: !!st.encerrada, itens: () => itensTurma(st),
      nota: "As respostas de cada pessoa são secretas no jogo. Este relatório mostra a participação e os números públicos da família." });
  };
  const verVila = document.getElementById("ver-vila");
  if (verVila) verVila.onclick = () => abrirTelaDaVila(() => st, qr);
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
