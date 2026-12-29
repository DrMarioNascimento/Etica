// Tela da vila no celular (modo "Só celular", sem projetor): o mesmo desenho do telão, deitado para caber no aparelho.
// Só mostra o que o telão mostraria (totais e informação pública). Fecha no botão ou tocando em Voltar.
import { renderTelao } from "../views/telao.js";

let relogio = 0;
export function fecharTelaDaVila() { clearInterval(relogio); relogio = 0; document.getElementById("vila-tela")?.remove(); }
export const telaDaVilaAberta = () => !!document.getElementById("vila-tela");

export function abrirTelaDaVila(lerEstado, convite = "") {
  fecharTelaDaVila();
  const el = document.createElement("div");
  el.id = "vila-tela"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Tela da vila");
  el.innerHTML = `<div class="vt-gira"><div class="telao" id="vt-telao"><div id="vt-in"></div></div></div><button class="btn sm sec vt-fecha" id="vt-fecha">✕ Voltar</button>`;
  document.body.appendChild(el);
  const gira = el.querySelector(".vt-gira"), tel = el.querySelector("#vt-telao"), dentro = el.querySelector("#vt-in");
  const ajustar = () => {
    const L = innerWidth, A = innerHeight, deitar = A > L;   // celular em pé: a tela vira para aproveitar o lado maior
    const w = deitar ? A : L, h = deitar ? L : A;
    const tw = Math.min(w, h * 16 / 9), th = tw * 9 / 16;
    gira.style.width = w + "px"; gira.style.height = h + "px";
    gira.style.transform = deitar ? `translate(${L}px,0) rotate(90deg)` : "none";
    tel.style.width = tw + "px"; tel.style.height = th + "px";
    el.classList.toggle("deitada", deitar);
  };
  let visto = "";
  const desenhar = () => {
    const st = lerEstado(); if (!st) return;
    const j = JSON.stringify(st); if (j === visto) return; visto = j;
    dentro.innerHTML = renderTelao(st, convite ? `<div class="pro-qr">${convite}</div>` : ""); tel.dataset.ano = st.ano || 1;
  };
  ajustar(); desenhar();
  addEventListener("resize", ajustar);
  relogio = setInterval(desenhar, 400);
  el.querySelector("#vt-fecha").onclick = () => { removeEventListener("resize", ajustar); fecharTelaDaVila(); };
}
