// A mesa do professor conserva o estado do motor. O documento público recebe
// somente dados coletivos. Cada celular recebe os próprios registros em visoes/{uid}.
import { agregadoOk, progresso, vista } from "../engine.js";
import { falasPequena, falasGrande, variacaoPropostas, golpesPorSituacao } from "../views/telao.js";

const porPessoa = ["voto", "mente", "golpe", "quem", "pessoal", "prev5", "fala", "situacao"];
const porEtapa = ["props", "lances", "previsao", "controle", "palpite", "palpitePct"];
const etapa = (s) => s.ano + "/" + s.fase;
const agregado = (mapa, exibir) => {
  const valores = Object.values(mapa || {});
  return exibir && agregadoOk(valores.length) ? valores.sort() : [];
};

export function visaoPublica(s) {
  const v = vista(s);
  const resultado = s.fase === "resultado", fim = s.fase === "fechamento";
  const ano4 = (resultado && s.ano === 4) || fim;
  const ano5 = s.ano === 5 && s.alvara.aceito != null;
  const posVoto = s.ano >= 4 && s.votoTrocou != null;
  const p = { formato: 2, andamento: progresso(s) };
  // Lista explícita para novos campos do motor continuarem privados por padrão.
  for (const k of ["codigo", "fase", "ano", "regra", "ordem", "fams", "lotes", "mata", "teto", "publico",
    "acumulado", "colapsou", "colapsouAlguma", "renda", "rendaAbertura", "historico", "semTroco", "vizinhos",
    "cartas", "painel", "curto", "vitoria", "outra", "pergunta", "encerrada", "estragoMata", "estragoPublico",
    "votoTrocou"]) p[k] = v[k];
  p.alunos = Object.fromEntries(Object.entries(s.alunos).map(([id, a]) => [id, s.fase === "familias"
    ? { nome: a.nome, achou: a.achou, parente: a.parente } : { parente: a.parente }]));
  p.leilao = s.leilao && { ano: s.leilao.ano, vendidos: s.leilao.vendidos, semLote: s.leilao.semLote, noTeto: s.leilao.noTeto };
  if (resultado && s.fechamento) {
    const { fams, extrato, ...saldo } = s.fechamento;
    const aPub = Object.values(extrato || {}).reduce((t, x) => t + (x.aPub || 0), 0);
    p.fechamento = { ...saldo, extrato: [{ aPub }] };
  }
  // Durante a coleta o telão recebe só o número de envios. Depois, os valores
  // são ordenados sem chaves de aluno e sem a ordem em que foram recebidos.
  p.voto = agregado(s.voto, posVoto);
  p.mente = agregado(s.mente, ano4);
  p.golpe = agregado(s.golpe, ano4);
  p.quem = agregado(Object.values(s.quem).filter((x) => x >= 0), ano4);
  p.prev5 = agregado(s.prev5, ano5 && resultado);
  p.previsao = { [s.ano]: agregado(s.previsao[s.ano], resultado) };
  p.palpite = { [s.ano]: agregado(s.palpite[s.ano], resultado) };
  p.palpitePct = {
    pequena: agregado(s.palpitePct.pequena, resultado && s.ano === 2),
    voto: agregado(s.palpitePct.voto, posVoto), alvara: agregado(s.palpitePct.alvara, ano5 && resultado)
  };
  p.pequena = { ...s.pequena, votos: {} };
  const { pessoa, votos, aceitariam, ...grande } = s.alvara;
  p.alvara = { ...grande, votos: agregado(votos, ano5), aceitariam: ano5 ? (agregadoOk(Object.keys(votos).length) ? aceitariam : 0) : null };
  if (ano4) {
    const porTipo = golpesPorSituacao(s);
    p.porTipo = porTipo.every((t) => agregadoOk(t.n)) ? porTipo : null;
  }
  if (fim) {
    const segura = (f) => f.ok ? f : { ok: false };
    p.falasPequena = segura(falasPequena(s));
    p.falasGrande = segura(falasGrande(s));
    p.variacao = agregadoOk(s.pequena.n) && p.alvara.votos.length > 0 && variacaoPropostas(s);
  }
  const res = Object.values(s.lazer.res || {}).sort((a, b) => a.pontos - b.pontos || Number(a.fim) - Number(b.fim));
  p.lazer = { tipo: s.lazer.tipo, bonus: s.lazer.bonus, res };
  return p;
}

export function visaoIndividual(s, id) {
  const eu = s.alunos[id];
  if (!eu) return { id, saiu: true };
  const unica = (m) => m?.[id] == null ? {} : { [id]: m[id] };
  const v = { id, etapa: etapa(s), eu, pequena: unica(s.pequena.votos), alvara: unica(s.alvara.votos), lazer: unica(s.lazer.res) };
  for (const k of porPessoa) v[k] = unica(s[k]);
  for (const k of porEtapa) v[k] = Object.fromEntries(Object.entries(s[k] || {}).map(([e, mapa]) => [e, unica(mapa)]));
  if (s.fase === "resultado") v.extrato = s.fechamento?.extrato?.[eu.fam];
  if (s.fase === "lazer") v.seed = s.seed;
  return v;
}

// Os dois documentos podem chegar em qualquer ordem na mudança de etapa.
export function juntarVisoes(p, v, id) {
  if (!p || !v || v.id !== id) return null;
  if (v.saiu) return { alunos: {} };
  if (etapa(p) !== v.etapa || !p.alunos[id] || (v.eu.fam && !p.fams[v.eu.fam])) return null;
  const s = { ...p, alunos: { ...p.alunos, [id]: v.eu }, seed: v.seed };
  for (const k of [...porPessoa, ...porEtapa]) s[k] = v[k];
  s.pequena = { ...p.pequena, votos: v.pequena };
  s.alvara = { ...p.alvara, votos: v.alvara };
  s.lazer = { ...p.lazer, res: v.lazer };
  if (p.fechamento) s.fechamento = { ...p.fechamento, extrato: { [v.eu.fam]: v.extrato } };
  return s;
}
