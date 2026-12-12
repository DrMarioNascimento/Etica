// Usa somente registros da sessão. Quando houve escolhas diferentes sobre a consulta,
// mostra esse contraste. Senão, recupera o primeiro e o último momento do dia.
export function registrosDoBalanco(pontos) {
  if (pontos.length < 2) return pontos;
  const consultada = pontos.find(p => p.tinhaInfo === true && p.abriuInfo === true);
  const semConsulta = pontos.find(p => p.tinhaInfo === true && p.abriuInfo === false);
  return consultada && semConsulta
    ? [consultada, semConsulta].sort((a, b) => a.n - b.n)
    : [pontos[0], pontos.at(-1)];
}

export function consultaDoBalanco(consultas, oportunidades) {
  if (!Number.isInteger(consultas) || !Number.isInteger(oportunidades) || consultas < 0 || consultas > oportunidades) {
    return 'A consulta de informação não foi registrada neste dia.';
  }
  return oportunidades
    ? `Você consultou a informação em ${consultas} de ${oportunidades} oportunidades.`
    : 'Nenhuma informação complementar esteve disponível nas decisões registradas.';
}

export function indicadoresDaSessao(pontos, registros = []) {
  const oportunidades = pontos.filter(p => p.tinhaInfo === true);
  const tempos = pontos.map(p => Number.isFinite(p.tempoS) && p.tempoS >= 0 ? p.tempoS : null);
  const arr = tempos.filter(t => t != null).sort((a, b) => a - b);
  const meio = Math.floor(arr.length / 2);
  const mediana = arr.length ? (arr[meio] + arr[Math.ceil(arr.length / 2) - 1]) / 2 : null;

  const fim = new Map((registros[2] || []).map(r => [r.par, r]));
  const pares = (registros[0] || []).flatMap(antes => {
    const depois = fim.get(antes.par);
    return depois?.nivel === antes.nivel && typeof antes.consultou === 'boolean' &&
      typeof depois.consultou === 'boolean' ? [{ antes, depois }] : [];
  });
  return {
    oportunidades: oportunidades.length,
    consultas: oportunidades.filter(p => p.abriuInfo === true).length,
    tempos, nTempos: arr.length, mediana, pares: pares.length,
    antes: pares.filter(p => p.antes.consultou).length,
    depois: pares.filter(p => p.depois.consultou).length,
    repetidas: pares.filter(p => p.antes.escolha === p.depois.escolha).length
  };
}
