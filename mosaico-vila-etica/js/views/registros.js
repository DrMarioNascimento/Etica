// Histórico de decisões para o próprio aluno e para o professor, depois da partida.
import { cartaAno4, cartaPequena, cartaComFala } from "../content/cartas.js";
const esc = (s) => String(s ?? "").replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

export function historicoPessoal(st, id) {
  const anos = [1, 2, 3, 4, 5].map((ano) => {
    const p = st.props?.[ano]?.[id], l = st.lances?.[ano]?.[id];
    const origem = !p ? "Sem registro" : p.auto ? "Sem envio, valor automático" : "Enviada";
    const valor = p ? ` · bem público ${p.pub}%${ano > 1 ? ` · replantio ${p.rep}% · ${p.car} cargas` : ""}` : "";
    const lance = !l?.lanceEnviado ? "" : l.semLote ? " · não quis lote" : ` · lance de ${Math.round(100 * l.lance)}%`;
    return `<li>Ano ${ano} · ${origem}${valor}${lance}</li>`;
  }).join("");
  const resposta = (c, v) => v == null ? "sem envio" : v ? c.sim || "Acertei" : c.nao || "Não acertei";
  const cartas = st.cartas ? [
    [cartaPequena(st, id), st.pequena.votos[id]],
    ...(!st.semTroco ? [[cartaAno4(st, id), st.mente[id]]] : []),
    [cartaComFala(st, id, st.cartas.grande), st.alvara.votos[id]]
  ].map(([c, v]) => `<li>${esc(c.titulo)} · ${esc(resposta(c, v))}</li>`).join("") : "";
  return `<ul class="muted">${anos}${cartas}</ul>`;
}
