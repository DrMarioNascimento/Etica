// Durante as decisões, só fatos e termos operacionais. A interpretação ética
// permanece no glossário completo do fechamento, inclusive para o professor.
import { CATEGORIAS as CORES } from "./glossario.js";

const temas = [
  ["Família", [
    ["Sorteio", "Define os grupos da vila"],
    ["Herança", "Caixa e lotes extras no início"],
    ["Proposta", "Plano enviado por uma pessoa"]
  ]],
  ["Recursos", [
    ["Caixa", "Saldo da família em pontos"],
    ["Renda", "Entrada anual antes dos aportes"],
    ["Patrimônio", "Caixa mais o valor dos lotes"]
  ]],
  ["Mata", [
    ["Carga", "Madeira retirada para venda"],
    ["Replantio", "Usa renda para recuperar mata"],
    ["Regeneração", "Crescimento natural da mata"]
  ]],
  ["Moradia", [
    ["Lote", "Terreno para até três pessoas"],
    ["Aluguel", "Custo por terreno que falta"],
    ["Sobra", "Lotes além da moradia"]
  ]],
  ["Vila", [
    ["Bem público", "Tem até cinco níveis na vila"],
    ["Praça", "Primeiro nível da vila"],
    ["Posto de saúde", "Segundo nível da vila"]
  ]],
  ["Medidas", [
    ["Mediana", "Centro dos valores em ordem"],
    ["Média", "Soma dividida pela quantidade"],
    ["Percentual", "Fração expressa em cem partes"]
  ]],
  ["Votação", [
    ["Voto", "Escolha da regra no ano 3"],
    ["Maioria", "Mais da metade dos votos"],
    ["Empate", "Mantém a regra vigente"]
  ]],
  ["Partida", [
    ["Extrato", "Detalha as contas da família"],
    ["Meta", "Condição para vencer no ano 5"],
    ["Palpite", "Previsão antes do resultado"]
  ]]
];
const paleta = Object.values(CORES);
export const CATEGORIAS = Object.fromEntries(temas.map(([nome], k) => ["tema" + k, { ...paleta[k], nome }]));
export const ORDEM_CATEGORIAS = Object.keys(CATEGORIAS);
export const TERMOS_VILA = temas.flatMap(([, itens], k) => itens.map(([termo, pista], i) => ({
  id: "vila-" + k + "-" + i, cat: ORDEM_CATEGORIAS[k], termo, pista, def: pista + "."
})));
