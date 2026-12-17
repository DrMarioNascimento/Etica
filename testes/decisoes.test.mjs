// Node 22.18+  •  node --test testes/decisoes.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {refletir} from '../dilema-bonde-3d/js/etica.js';
import {criarRodada} from '../dilema-bonde-3d/js/rodada.js';
import {normalizar,PAPEIS} from '../dilema-bonde-3d/js/configuracao.js';
import {casos,themes} from '../percursos-eticos/cenas.mjs';

test('Bonde · as interfaces usam o mesmo fechamento',()=>{
 for(const d of ['dilema-bonde','dilema-bonde-mobile']){
   const html=readFileSync(new URL('../'+d+'/index.html',import.meta.url),'utf8');
   assert.match(html,/assets\/bonde\/fechamento\.js/);
   assert.match(html,/EticaBonde\.refletir\(/);
   assert.doesNotMatch(html,/computeEthicalScores/);
 }
 assert.equal(refletir,globalThis.EticaBonde.refletir);
});
test('Bonde · 9.720 cenários, incluindo inversão, empate e ramal vazio',()=>{
 let n=0;
 for(let p=1;p<=5;p++)for(let r=0;r<=5;r++)for(const rota of ['principal','ramal']){
  const atingidos=rota==='principal'?p:r;
  const poupados=p+r-atingidos;
  const esperado=refletir({nPrincipal:p,nRamal:r},rota);
  assert.equal(esperado.atingidos,atingidos);
  assert.equal(esperado.poupados,poupados);
  assert.match(esperado.comparacao,atingidos===poupados?/mesmo número/:atingidos>poupados?/a menos/:/a mais/);
  for(const principal of Object.keys(PAPEIS))for(const ramal of Object.keys(PAPEIS))for(const pressao of [true,false]){
   const c=normalizar({nPrincipal:p,nRamal:r,principal,ramal,pressao});
   assert.deepEqual(refletir(c,rota),esperado); n++;
  }
 }
 assert.equal(n,9720);
});
test('Bonde · sem comando, decisão explícita e relato são registros distintos',()=>{
 const c=normalizar({modo:'classico',nPrincipal:1,nRamal:4});
 assert.equal(c.nPrincipal,3);assert.equal(c.nRamal,1);
 const a=refletir(c,'principal','padrao'),b=refletir(c,'principal','manual');
 assert.equal(a.atingidos,b.atingidos);assert.notEqual(a.titulo,b.titulo);
 assert.match(a.acao,/Nenhum comando/);
 assert.match(refletir(c,'ramal','relato').titulo,/relato/);
 for(const n of [-1,6,0.5,NaN,undefined])assert.throws(()=>refletir({...c,nPrincipal:n},'ramal'),RangeError);
 assert.throws(()=>refletir(c,'ramal','padrao'),RangeError);
});
test('Maquete · pausa, bloqueio, mudança de ideia, reinício e prazo',async()=>{
 const m={estado:{travado:false},rota:'principal',
  definirRota(r){if(this.rota===r)return false;this.rota=r;return true;},
  reiniciar(){this.estado.travado=false;},configurar(){},
  partir(){this.estado.travado=true;this.estado.aoImpacto(this.rota);this.estado.aoFim();},update(){}};
 const resultados=[];
 const rodada=criarRodada(m,{pressao:true},{aoResultado:r=>resultados.push(r)});
 rodada.bloquear('menu',true);assert.equal(rodada.escolher('ramal'),false);
 rodada.bloquear('menu',false);rodada.play();rodada.atualizar(2);rodada.play();
 rodada.atualizar(10);assert.equal(rodada.estado().tempo,1);rodada.play();rodada.atualizar(1);
 assert.equal(resultados[0].registro,'padrao');assert.equal(rodada.escolher('principal'),false);
 for(const seq of [['principal'],['ramal'],['ramal','principal'],[]]){
  await rodada.nova({tempo:0,nPrincipal:1,nRamal:4});
  for(const rota of seq)assert.ok(rodada.escolher(rota));
  rodada.play();rodada.atualizar(.1);
  assert.equal(resultados.at(-1).registro,seq.length?'manual':'padrao');
  assert.equal(resultados.at(-1).rota,seq.at(-1)||'principal');
 }
 assert.equal(resultados.length,5);
});
test('Percursos · doze cenas, 72 caminhos e dossiês completos',()=>{
 assert.equal(new Set(casos.map(c=>c.id)).size,12);
 let total=0;
 for(const c of casos){
  assert.equal(c.fontes.length,3);assert.equal(c.facts.length,themes.length);
  assert.equal(c.caminhos.length,3);assert.equal(c.respostas.length,2);
  for(const [acao,fato] of c.caminhos)for(const [resp,fim] of c.respostas){
   for(const texto of [c.opening,...c.fontes,acao,fato,c.pergunta,resp,fim])assert.ok(texto.trim().length);
   assert.doesNotMatch(acao+resp,/negligência|imprudência|imperícia|conduta correta|ético|irresponsável|deontologia/i);total++;
  }
 }
 assert.equal(total,72);
});
