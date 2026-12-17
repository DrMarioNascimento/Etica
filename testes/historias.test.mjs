// Execute com Node.js 24. Não depende de rede nem de contas.
import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,getStory,retomar} from '../historias-eticas/journey.mjs';

const logica=(id,k)=>{
  const s=getStory(id), d=[], h={};
  let soma=0,nova=0,antiga=0,amplitude=0,maior=0;
  for(const [i] of s.chapters.entries()){
    h[i]=[];
    for(let j=0;j<s.stepsFor(i,d,h).length;j++){
      const c=s.stepsFor(i,d,h)[j],key=[id,i,j,k].join(' ');
      const r=s.reacao(i,j,d,h);
      assert.equal(Boolean(r),soma>0,key);
      const rubrica=s.assessStep(i,j,0,d), indice=k==='referencia'?rubrica.reference:k;
      const opcoes=c.choices.map(([texto])=>texto);
      assert.equal(new Set(opcoes).size,3,key);
      assert.ok(c.retorno.length===3&&c.retorno.every(t=>t.trim().length>15),key);
      assert.ok(c.scene&&c.title&&c.question,key);
      for(const [n,t] of opcoes.entries()){
        assert.match(t,/^.{15,85}\.$/u,key+' '+t);
        assert.doesNotMatch(t,/\.\.\.|…|escolha adequada|resposta correta|alternativa de referência/iu);
        const mapa=s.stepMap(i,j,n,d,h);
        const a=s.assessStep(i,j,n,d);
        assert.ok(a.support&&a.reason&&a.referenceReason,key);
        assert.ok(a.accepted?.includes(a.reference),key);
        for(const campo of ['facts','people','effects','choice','theory','pending']){
          assert.ok(mapa.find(m=>m.kind===campo)?.text,key+' '+campo);
        }
        assert.equal(mapa.find(m=>m.kind==='facts').text,c.scene);
      }
      const tamanhos=opcoes.map(o=>o.length);
      const maisLonga=lista=>lista.every((t,n)=>n===rubrica.reference||t.length<lista[rubrica.reference].length);
      nova+=maisLonga(opcoes);
      antiga+=maisLonga(c.anteriores);
      maior=Math.max(maior,...tamanhos);
      amplitude=Math.max(amplitude,Math.max(...tamanhos)-Math.min(...tamanhos));
      soma++;
      if(j===0)d.push(indice);
      h[i].push(indice);
    }
  }
  assert.equal(soma,s.totalDecisions,id);
  assert.ok(s.epilogue(d,h).paragraphs.every(Boolean));
  return {soma,nova,antiga,maior,amplitude};
};

test('13 histórias e 152 decisões, incluindo todos os rumos e seus mapas',t=>{
  assert.equal(catalog.length,13);
  for(const k of ['referencia',0,1,2]){
    const v=catalog.map(({id})=>logica(id,k));
    const soma=x=>v.reduce((n,f)=>n+f[x],0);
    assert.equal(soma('soma'),152);
    const maior=Math.max(...v.map(f=>f.maior));
    const amplitude=Math.max(...v.map(f=>f.amplitude));
    t.diagnostic('Caminho '+k+' | referência é a única mais longa em '+soma('nova')+'/152 (antes '+soma('antiga')+') | máximo '+maior+' | amplitude '+amplitude);
    assert.ok(amplitude<=20);
    assert.ok(soma('nova')<60);
  }
});

test('RH, mesmo arquivo agregado não elimina cópia ou empréstimo de senha',()=>{
  const s=getStory('relatorio-rh'), d=[0,2,0,1,2,1];
  for(const n of [0,1,2]){
    const h={2:[0,n],4:[2]};
    const c=s.stepsFor(4,d,h)[0];
    assert.match(c.scene,[/campos liberar/,/conta de Gian/,/cópia com os registros/][n]);
    assert.match(c.choices[2][0],[/campos/,/histórico/,/cópia/][n]);
    const final=s.stepsFor(5,d,h)[0].scene;
    const pendente={...h,4:[0]}, d2=[...d];d2[4]=0;
    assert.notEqual(final,s.stepsFor(5,d2,pendente)[0].scene);
    assert.notEqual(s.epilogue(d,h).memories.at(-1).text,s.epilogue(d2,pendente).memories.at(-1).text);
    if(n===2){
      assert.match(final,/reenvios/);
      assert.match(s.epilogue(d,h).memories.at(-1).text,/cópia/);
    }
  }
});

test('uma divulgação já feita não se desfaz ao revisar o painel',()=>{
  const s=getStory('mapa-caminho'),d=[0,1,0,0,0,2];
  assert.match(s.stepsFor(3,d)[0].scene,/Gilmar/);
  assert.match(s.stepsFor(4,d)[0].scene,/Gilmar/);
  d[2]=1;
  assert.doesNotMatch(s.stepsFor(3,d)[0].scene,/já foi copiado/);
  assert.match(s.stepsFor(4,d)[0].scene,/sem mostrar/);
});

test('retoma mapas de versões anteriores sem fabricar decisões ou reflexões',()=>{
  const s=getStory('antes-do-apito');
  const legado={version:'antes-do-apito-1',phase:'learning',chapter:0,decisions:[1],reflections:{a:'nota anterior'}};
  const novo=retomar(legado,s);
  assert.equal(novo.phase,'scene');
  assert.equal(novo.chapter,1);
  assert.deepEqual(novo.steps,{0:[1]});
  assert.deepEqual(novo.textosAntigos,{0:1});
  assert.equal(novo.reflections.a,legado.reflections.a);
  assert.deepEqual(retomar(novo,s),novo);
  const v2={...legado,version:s.version,phase:'map',format:2,steps:{0:[1]},legacy:[]};
  assert.deepEqual(retomar(v2,s).steps,{0:[1]});
  const v3={...v2,format:3,steps:{0:[1,0]},legacyCounts:{}};
  assert.equal(retomar(v3,s).chapter,1);
  const salvo=retomar({...v3,phase:'scene',steps:{0:[1]}},s);
  assert.equal(salvo.chapter,0);
  assert.equal(salvo.textosAntigos[0],1);
  assert.equal(retomar({...v3,steps:{0:[1,9]}},s).phase,'intro');
  const fim=retomar({...legado,chapter:s.chapters.length-1,decisions:s.chapters.map(()=>0)},s);
  assert.equal(fim.phase,'summary');
  assert.equal(Object.values(fim.steps).flat().length,s.chapters.length);
});

test('fluxo de tela, privacidade no arquivo, mapa somente após o encerramento',async t=>{
  let arquivo, impressao, contador=0;
  const dados=new Map();
  const tela={dataset:{},focus(){},querySelector:()=>({}),querySelectorAll:()=>[],
    addEventListener(tipo,f){this[tipo]=f}};
  const click=action=>tela.click({target:{closest:()=>({dataset:{action}})}});
  const janela={scrollTo(){},print(){impressao=true;}};
  const campos={
    location:{search:''},
    document:{getElementById:()=>tela,createElement:()=>({click(){}})},
    window:janela,
    sessionStorage:{getItem:k=>dados.get(k),setItem:(k,v)=>dados.set(k,v)}
  };
  for(const [nome,v] of Object.entries(campos)){globalThis[nome]=v;t.after(()=>{delete globalThis[nome];});}
  t.mock.method(URL,'createObjectURL',blob=>{arquivo=blob;return 'blob:teste';});
  t.mock.method(URL,'revokeObjectURL',()=>{});
  const carregar=()=>import('../historias-eticas/app.js?test='+(++contador));
  for(const {id,decisions} of catalog){
    const key='historia-etica.'+id;
    const s=getStory(id);
    location.search='?historia='+id;
    await carregar();
    click('start');
    const ordem=JSON.parse(dados.get(key)).ordem;
    await carregar();
    assert.deepEqual(JSON.parse(dados.get(key)).ordem,ordem);
    const ordemVisivel=[...tela.innerHTML.matchAll(/name="decision" value="([012])"/g)].map(m=>Number(m[1]));
    assert.deepEqual(ordemVisivel,ordem);
    for(let i=0;i<decisions;i++){
      assert.equal(tela.dataset.fase,'scene',id);
      assert.equal(tela.innerHTML.match(/type="radio"/g)?.length,3);
      assert.doesNotMatch(tela.innerHTML,/textarea|situation-map|reference-path|comparison|fundamento teórico|status-label|guide-concepts/iu);
      click('analysis');
      click('download');
      assert.equal(arquivo,undefined);
      tela.change({target:{name:'decision',value:String(i%3)}});
      click('confirm');
    }
    assert.equal(tela.dataset.fase,'summary');
    const st=JSON.parse(dados.get(key));
    assert.equal(st.finished,true);
    // Simula um capítulo com uma escolha de edição anterior e os demais da edição atual.
    st.textosAntigos[0]=1;
    const textoAntigo=s.stepsFor(0,st.decisions,st.steps)[0].anteriores[st.steps[0][0]];
    st.reflections[s.chapters[0].id]='SEGREDO DE EXEMPLO';
    dados.set(key,JSON.stringify(st));
    await carregar();
    assert.match(tela.innerHTML,/SEGREDO DE EXEMPLO/);
    assert.match(tela.innerHTML,/perguntas são opcionais/);
    assert.doesNotMatch(tela.innerHTML,/textarea|situation-map|reference-path|comparison|<input/);
    click('analysis');
    assert.equal(tela.innerHTML.match(/class="situation-map/g)?.length,decisions);
    assert.doesNotMatch(tela.innerHTML,/SEGREDO DE EXEMPLO|undefined/);
    const ancoras=[...tela.innerHTML.matchAll(/href="#(map-step-\d+-\d+)"/g)].map(m=>m[1]);
    assert.equal(new Set(ancoras).size,decisions);
    for(const ancora of ancoras)assert.ok(tela.innerHTML.includes('id="'+ancora+'"'));
    click('print');
    assert.ok(impressao);
    click('download');
    const texto=await arquivo.text();
    assert.doesNotMatch(texto,/SEGREDO DE EXEMPLO|undefined/);
    assert.ok(texto.includes(textoAntigo));
    assert.equal(texto.match(/Fundamento teórico:/g)?.length,decisions);
    arquivo=undefined;impressao=false;
    click('private');
    assert.match(tela.innerHTML,/SEGREDO DE EXEMPLO/);
  }
});
