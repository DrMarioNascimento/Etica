import assert from 'node:assert/strict';
import { test } from 'node:test';
import { graficoRadar } from '../graficos.js';
import { DIAS } from '../dias.js';
import { cenaAtual, decidir, novoEstado, resumo, terminou } from '../motor.js';
import { cruzarRodadas, prepararRodadas } from '../retomadas.js';

for (const [id, dia] of Object.entries(DIAS)) {
  test(`[${id}] todas as opções novas chegam ao desfecho correspondente`, () => {
    const estado = novoEstado(null, id);
    const cenas = [...estado.fila, ...(dia.completo ? ['negada'] : [])];
    for (const cenaId of cenas) {
      const inicial = { ...estado, fila: [cenaId], pos: 0 };
      const cena = cenaAtual(inicial);
      assert.equal(cena.opcoes.length, cenaId === 'negada' ? 4 : 5);
      const nomes = new Set(cena.opcoes.map(o => o.t));
      assert.equal(nomes.size, cena.opcoes.length);
      const desfechos = new Set();
      for (const [i, opcao] of cena.opcoes.entries()) {
        const copia = structuredClone(inicial);
        const desfecho = decidir(copia, i);
        const ponto = resumo(copia).pontos.at(-1);
        assert.equal(ponto.escolha, opcao.t);
        assert.equal(ponto.desfecho, desfecho);
        assert.ok(copia.pos === 1);
        assert.ok([ponto.razao, ponto.emocao, ponto.impulso, ponto.certoDesfecho].every(Number.isFinite));
        desfechos.add(desfecho);
      }
      assert.equal(desfechos.size, cena.opcoes.length);
    }
    for (const i of [3, 4]) {
      const e = novoEstado(null, id);
      while (!terminou(e)) decidir(e, Math.min(i, cenaAtual(e).opcoes.length - 1));
      assert.equal(resumo(e).pontos.length, e.fila.length);
    }
  });
}

test('uma partida anterior preserva a redação das opções originais', () => {
  const partida = novoEstado(null, 'empresa');
  delete partida.escolhasRevisadas;
  assert.equal(cenaAtual(partida).opcoes.length, 3);
  assert.equal(cenaAtual(partida).opcoes[0].t, DIAS.empresa.CENAS[0].opcoes[0].t);
});

test('as retomadas preservam as mesmas cinco estratégias antes e depois', () => {
  const rodadas = prepararRodadas(() => .61);
  for (const rodada of rodadas) for (const cena of rodada) {
    assert.equal(cena.opcoes.length, 5);
    assert.equal(cena.leituras.length, 5);
    assert.equal(new Set(cena.opcoes).size, 5);
  }
  const registro = rodada => rodada.map(cena => ({ ...cena, escolha: 4, consultou: true }));
  for (const par of cruzarRodadas(registro(rodadas[0]), registro(rodadas[2]))) {
    assert.equal(par.antes.opcoes[4], par.depois.opcoes[4]);
    assert.equal(par.antes.nivel, par.depois.nivel);
    assert.equal(par.repetiuEscolha, true);
  }
});

test('combinações variadas no dia completo preservam as ramificações e o resumo', () => {
  let negadas = 0;
  const pendencias = new Set();
  for (let k = 1; k <= 1000; k++) {
    let seed = k;
    const estado = novoEstado(null, 'empresa');
    while (!terminou(estado)) {
      const cena = cenaAtual(estado);
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      if (cena.id === 'negada') negadas++;
      if (cena.id === 'volta') estado.pend.forEach(pendencia => pendencias.add(pendencia));
      decidir(estado, Math.floor(seed / 2 ** 32 * cena.opcoes.length));
    }
    const r = resumo(estado);
    assert.equal(r.pontos.length, estado.fila.length);
    assert.ok(r.metas.evento && r.metas.trabalho && r.metas.familia);
    assert.ok(Math.abs(r.escala.reduce((s, e) => s + e.parte, 0) - 1) < 1e-9);
  }
  assert.ok(negadas > 0);
  assert.ok(pendencias.size > 3);
});

test('o radar usa as cinco lentes do roteiro e trata ausência de pesos', () => {
  const escala = ['Utilitarismo', 'Virtudes', 'Intenção', 'Existencialismo', 'Complexidade']
    .map((nome, i) => ({ nome, parte: [.4, .2, 0, .3, .1][i] }));
  const html = graficoRadar(escala);
  assert.match(html, /Utilitarismo 40%, Virtudes 20%, Intenção 0%, Existencialismo 30%, Complexidade 10%/);
  assert.equal((html.match(/<circle/g) || []).length, 5);
  assert.match(graficoRadar([]), /Sem pesos/);
  assert.match(graficoRadar(escala.map(e => ({ ...e, parte: 0 }))), /Sem pesos/);
});
