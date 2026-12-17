// Na pasta um-dia, execute com Node 22.7+ usando node --test tests/revisao.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIAS } from '../dias.js';
import { CONDICOES, NIVEIS, SINTESE } from '../dados.js';
import { novoEstado, decidir, resumo, cenaAtual, terminou, sortearNiveis, janelaInfo } from '../motor.js';
import { gerarRetorno } from '../retorno.js';
import { indicadoresDaSessao } from '../balanco.js';

function episodio(dia, id, nivel = 'medio') {
  const est = novoEstado({ [id]: nivel }, dia);
  est.fila = [id];
  return est;
}

test('Nove dias, todas as opções e todos os níveis, inclusive as cenas condicionais', () => {
  let cenas = 0, opcoes = 0, novas = 0, decisoes = 0;
  assert.equal(Object.keys(DIAS).length, 9);
  for (const dia of Object.values(DIAS)) {
    const ids = dia.CENAS.map(c => c.id);
    if (dia.completo) ids.push('negada', 'volta');
    for (const id of ids) {
      const chave = dia.id + '/' + id;
      const original = cenaAtual(episodio(dia.id, id));
      const rotulos = original.opcoes.map(o => o.t);
      cenas++;
      opcoes += rotulos.length;
      assert.equal(new Set(rotulos).size, rotulos.length, chave);
      for (const o of original.opcoes.slice(-2)) {
        assert.ok(o.leitura && o.valores.p && o.valores.s, chave);
        assert.equal(o.referencia, undefined, chave);
        novas++;
      }
      for (const nivel of dia.CONTEXTOS[id] ? NIVEIS : [null]) {
        const base = episodio(dia.id, id, nivel);
        const cena = cenaAtual(base);
        assert.equal(cena.nivel ?? null, nivel, chave);
        assert.deepEqual(cena.opcoes.map(o => o.t), rotulos, chave);
        for (const [i, o] of cena.opcoes.entries()) {
          const est = structuredClone(base);
          const desfecho = decidir(est, i, { abriuInfo: !!cena.info, tempoMs: 5750 });
          const r = resumo(est), p = r.pontos[0];
          assert.equal(p.escolha, o.t, chave);
          assert.ok(p.escolha && p.desfecho && p.dilema && p.cond.length && p.prot.length + p.sac.length, chave);
          assert.ok(p.cond.every(k => Object.hasOwn(CONDICOES, k)), chave);
          assert.equal(p.situacao, cena.texto);
          assert.equal(p.desfecho, desfecho);
          assert.equal(p.informacao, cena.info?.texto ?? null);
          assert.equal(p.tempoS, 6);
          if (o.valores) assert.deepEqual([p.prot, p.sac], [o.valores.p, o.valores.s]);
          assert.deepEqual([p.impulso, p.emocao, p.razao], [o.w.i, o.w.e, o.w.r]);
          assert.ok(Object.values(r.medias).every(n => n >= 0 && n <= 1), chave);
          assert.ok(Math.abs(p.impulso + p.emocao + p.razao - 1) < 1e-9, chave);
          assert.ok(r.escala.every(l => Number.isFinite(l.parte)), chave);
          decisoes++;
        }
      }
    }
  }
  assert.deepEqual({ cenas, opcoes, novas, decisoes }, { cenas: 93, opcoes: 464, novas: 186, decisoes: 1374 });
});

test('O dia governa os marcadores, mesmo com identificadores de cena repetidos', () => {
  for (const dia of Object.values(DIAS)) {
    const est = novoEstado(sortearNiveis(Math.random, dia.id), dia.id);
    while (!terminou(est)) decidir(est, 0);
    const r = resumo(est);
    assert.equal(r.pontos.length, est.fila.length);
    assert.ok(r.contextos.every(c => c.cenas.length > 0), dia.id);
    const retorno = gerarRetorno(r.pontos, { instituicao: dia.instituicao });
    assert.ok(retorno.temComparacao);
    assert.ok(retorno.porNivel.every(n => n.total === 3 || n.total === 4));
    assert.ok(retorno.achados.every(a => !/undefined|NaN/.test(a.texto)));
  }
  const condicoes = dia => {
    const est = episodio(dia, 'verba');
    decidir(est, 0);
    return resumo(est).pontos[0].cond;
  };
  assert.notDeepEqual(condicoes('empresa'), condicoes('escola'));
  assert.equal(SINTESE.length, 7);
});

test('O mesmo peso de razão comporta distribuições diferentes entre impulso e emoção', () => {
  function comparar(impulso, emocao) {
    const base = { prot: [], sac: [], virtude: 0, certoDesfecho: 0 };
    const baixo = { ...base, nivel: 'baixo', impulso: .15, emocao: .15, razao: .70 };
    const alto = { ...base, nivel: 'alto', impulso, emocao, razao: .20 };
    const r = gerarRetorno([baixo, baixo, alto, alto]);
    const ag = r.porNivel.find(g => g.nivel === 'alto');
    assert.deepEqual([ag.impulso, ag.emocao, ag.razao], [impulso, emocao, .20]);
    return r.achados.find(a => a.id === 'razao-emocao').texto;
  }
  const a = comparar(.70, .10), b = comparar(.10, .70);
  assert.notEqual(a, b);
  assert.match(a, /impulso[^%]+% para 70%/);
  assert.match(b, /emoção[^%]+% para 70%/);
  assert.equal(gerarRetorno([]).temComparacao, false);
  assert.ok(gerarRetorno([]).porNivel.every(n => n.impulso === null && n.emocao === null && n.razao === null));
});

test('A consulta diferencia ausência de tempo, botão fora da tela, prazo encerrado e abertura', () => {
  const pontos = [];
  for (const [cansaco, segundos, consulta, visivel] of [
    [0, Infinity, 'disponivel', true], [2, 15, 'fora', false], [2, 15, 'expirada', true],
    [2, 15, 'aberta', true], [3, 0, 'indisponivel', false]
  ]) {
    const est = episodio('empresa', 'fotos');
    est.cansaco = cansaco;
    assert.equal(janelaInfo(est, cenaAtual(est)), segundos);
    decidir(est, 0, { abriuInfo: consulta === 'aberta', infoDisponivel: visivel, consulta });
    const p = resumo(est).pontos[0];
    assert.equal(p.consulta, consulta);
    assert.equal(p.tinhaInfo, visivel);
    if (consulta !== 'aberta') assert.equal(p.informacao, null);
    pontos.push(p);
  }
  const r = indicadoresDaSessao(pontos);
  assert.equal(r.oportunidades, 3);
  assert.equal(r.consultas, 1);
});

test('Uma partida antiga conserva o texto das escolhas e os índices do roteiro anterior', () => {
  const antigo = episodio('empresa', 'mensagem');
  delete antigo.escolhasRevisadas;
  const original = DIAS.empresa.CENAS[0];
  assert.deepEqual(cenaAtual(antigo).opcoes, original.opcoes);
  decidir(antigo, 0);
  const registro = antigo.log[0];
  registro.opcao = { ...registro.opcao, referencia: 0, t: 'Texto do registro anterior' };
  registro.indice = 4;
  const p = resumo(antigo).pontos[0];
  assert.equal(p.escolha, 'Texto do registro anterior');
  assert.deepEqual(p.prot, DIAS.empresa.VALORES.mensagem[0].p);
});

test('O registro preserva o desfecho efetivo quando a equipe interfere', () => {
  const est = episodio('empresa', 'interprete');
  est.conf.equipe = 2;
  const padrao = cenaAtual(est).opcoes[1].d;
  const aconteceu = decidir(est, 1);
  assert.notEqual(aconteceu, padrao);
  assert.equal(resumo(est).pontos[0].desfecho, aconteceu);
});

test('As retomadas comparam as ações, independentemente da ordem sorteada', async () => {
  const { prepararRodadas, cruzarRodadas } = await import('../retomadas.js');
  const [primeira, papeis, ultima] = prepararRodadas(() => .33);
  assert.deepEqual([primeira.length, papeis.length, ultima.length], [4, 5, 4]);
  for (const r of [...primeira, ...papeis, ...ultima]) {
    assert.deepEqual([...r.ordem].sort(), [0, 1, 2, 3, 4]);
    assert.equal(r.opcoes.length, r.leituras.length);
    r.escolha = r.par;
    r.exibida = true;
    r.consultou = true;
  }
  ultima[0].escolha = 4;
  ultima[1].consultou = false;
  const pares = cruzarRodadas(primeira, ultima);
  assert.equal(pares.filter(p => p.repetiuEscolha).length, 3);
  assert.equal(pares.filter(p => p.repetiuConsulta).length, 3);
  for (const p of pares) {
    assert.equal(p.antes.nivel, p.depois.nivel);
    assert.notEqual(p.antes.forma.texto, p.depois.forma.texto);
    assert.deepEqual(p.antes.opcoes, p.depois.opcoes);
  }
  const r = indicadoresDaSessao([], [primeira, papeis, ultima]);
  assert.deepEqual([r.pares, r.antes, r.depois, r.repetidas], [4, 4, 3, 3]);
});

test('Uma consulta fora da tela não entra na comparação, mas as duas ações permanecem', async () => {
  const { prepararRodadas, cruzarRodadas } = await import('../retomadas.js');
  const rodadas = prepararRodadas(() => .42);
  const [primeira, , ultima] = rodadas;
  for (const r of [...primeira, ...ultima]) {
    r.escolha = 0;
    r.exibida = r.par !== 0;
    r.consultou = false;
  }
  const porPar = (rodada, n) => rodada.find(x => x.par === n);
  porPar(primeira, 0).consultou = true;
  porPar(primeira, 1).consultou = true;
  // Versão anterior sem registro de visibilidade.
  delete porPar(ultima, 2).exibida;
  const pares = cruzarRodadas(primeira, ultima);
  assert.deepEqual(pares.map(p => p.repetiuConsulta), [null, false, null, true]);
  const r = indicadoresDaSessao([], rodadas);
  assert.deepEqual([r.pares, r.repetidas, r.paresConsulta, r.antes, r.depois], [4, 4, 2, 1, 0]);
  for (const r of ultima) r.exibida = false;
  const sem = indicadoresDaSessao([], rodadas);
  assert.deepEqual([sem.pares, sem.repetidas, sem.paresConsulta, sem.antes, sem.depois], [4, 4, 0, 0, 0]);
});
