import {getStory,catalog,retomar,proximoCapitulo} from './journey.mjs?v=7';
const requested=new URLSearchParams(location.search).get('historia');
const selected=getStory(requested),active=selected||getStory('antes-do-apito');
const {motto,intro,chapters,chapterFor,echo,previous,epilogue,protagonist,stepsFor,assessStep,stepMap,totalDecisions}=active;
const app=document.getElementById('app'),KEY='historia-etica.'+active.id;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const blank=()=>retomar(null,active);
function restore(){try{return retomar(JSON.parse(sessionStorage.getItem(KEY)),active);}catch{return blank();}}
let state=restore(),resetConfirm=false,storageUnavailable=false,pendingChoice=null,analysis=false,selectedReview=0;
function legend(){return `<ul class="map-legend" aria-label="Legenda do mapa"><li class="legend-good">✓ Verde: escolha adequada e fundamento</li><li class="legend-review">! Vermelho: escolha que precisa de revisão</li><li class="legend-reference">↗ Amarelo: alternativa de referência</li></ul><p class="map-caption">A análise considera os fatos e critérios deste caso. Quando há mais de uma decisão defensável, o mapa reconhece as alternativas e explica suas condições. Cada cor indica a leitura proposta para a ação no contexto da história.</p>`;}
function comparisonHTML(index,step=0){
 const c=stepsFor(index,state.decisions,state.steps)[step],choice=state.steps[index][step],a=assessStep(index,step,choice,state.decisions);
 const ownStatus=a.adequate?'good':'review';
 const alternative=choice!==a.reference;
 return `<div class="comparison ${alternative?'two-paths':'one-path'}" aria-label="Sua escolha e análise fundamentada">
 <section class="decision-path chosen-path"><div class="path-label">Você decidiu</div><div class="decision-node status-${ownStatus}" data-decision="${choice}"><span class="status-label">${a.adequate?'✓ Escolha adequada neste caso':'! Escolha que precisa de revisão'}</span><h3>Sua escolha confirmada</h3><p>${esc(textoUsado(index,step,c,choice))}</p></div><div class="reason-node"><span class="connection-label">${a.adequate?'É defensável porque':'Precisa de revisão porque'}</span><p>${esc(a.reason)}</p>${a.condition?`<p class="condition"><strong>Condição importante:</strong> ${esc(a.condition)}</p>`:''}</div></section>
 ${alternative?`<section class="decision-path reference-path"><div class="path-label">${a.adequate?'Outra possibilidade defensável':'Compare com este caminho'}</div><div class="decision-node status-${a.adequate?'good':'reference'}" data-reference="${a.reference}"><span class="status-label">${a.adequate?'✓ Outra escolha adequada':'↗ Alternativa adequada de referência'}</span><h3>${a.adequate?'Outra alternativa':'O que poderia ter sido feito'}</h3><p>${esc(c.choices[a.reference][0])}</p></div><div class="reason-node"><span class="connection-label">${a.adequate?'Também se sustenta porque':'Responde ao problema porque'}</span><p>${esc(a.referenceReason)}</p></div></section>`:''}
 <section class="foundation-node status-${a.adequate?'good':'reference'}"><span class="connection-label">${a.adequate?'A teoria sustenta a escolha adequada':'A teoria fundamenta a alternativa de referência'}</span><h3>${esc(c.theory.name)}</h3><p>${esc(a.support)}</p></section></div>`;
}
function decisionMapHTML(index,step,compact=false){
 const c=stepsFor(index,state.decisions,state.steps)[step],nodes=stepMap(index,step,state.steps[index][step],state.decisions,state.steps),prior=step===0?previous(index):undefined;
 const facts=nodes.find(n=>n.kind==='facts'),people=nodes.find(n=>n.kind==='people'),effects=nodes.find(n=>n.kind==='effects'),pending=nodes.find(n=>n.kind==='pending');
 return `<section id="map-step-${index}-${step}" tabindex="-1" class="situation-map ${compact?'compact-map':''}" aria-label="Mapa da situação: ${esc(c.title)}">
 ${!compact&&prior!==undefined?`<aside class="memory"><strong>Conexão com o capítulo ${prior+1}</strong><p>Você escolheu: ${esc(chapterFor(prior,state.decisions).choices[state.decisions[prior]][0])}</p><p>${esc(echo(index,state.decisions,state.steps))}</p></aside>`:''}
 <div class="situation-node"><h3>${esc(facts.label)}</h3><p>${esc(facts.text)}</p>${c.ambiente?`<details><summary>Contexto para a releitura</summary><p>${esc(c.ambiente)}</p></details>`:''}</div>
 <div class="map-connector" aria-hidden="true">↓</div>${comparisonHTML(index,step)}
 ${compact?'<details class="consequence-detail"><summary>Ver consequências e pendências da minha escolha</summary>':''}
 <div class="actual-effects"><p class="connection-label">O que aconteceu com a sua escolha, que permanece registrada</p><div class="effect-branches"><section class="effect-node"><h3>${esc(people.label)}</h3><p>${esc(people.text)}</p></section><section class="effect-node"><h3>${esc(effects.label)}</h3><p>${esc(effects.text)}</p></section></div><div class="pending-node"><span class="connection-label">Ficou para acompanhar</span><p>${esc(pending.text)}</p></div></div>
 ${compact?'</details>':''}${!compact?'<p class="map-caption">O resultado narrado é uma possibilidade. A avaliação considera as informações, os deveres e as alternativas disponíveis quando se decidiu.</p>':''}</section>`;
}
function mapHTML(index,compact=false){const chosen=state.steps[index]||[];return `${state.legacy.includes(index)?'<p class="notice">Este capítulo foi concluído na versão anterior. As decisões que você tomou estão preservadas; as cenas acrescentadas depois não receberam respostas automáticas.</p>':''}<ol class="chapter-chain">${chosen.map((_,j)=>`<li class="chain-step"><p class="eyebrow">Decisão ${j+1} de ${chosen.length}</p>${j?`<h3>${esc(stepsFor(index,state.decisions,state.steps)[j].title)}</h3><p class="chain-link">A história continuou após a sua decisão anterior.</p>`:''}${decisionMapHTML(index,j,compact)}</li>`).join('')}</ol>`;}
function epilogueHTML(){const end=epilogue(state.decisions,state.steps);return `<section class="epilogue panel" aria-label="O desenrolar dos personagens"><p class="eyebrow">A vida continua depois da decisão</p><h2>${esc(end.title)}</h2>${end.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}${end.memories?.length?`<h3>O que também ficou na vida dos personagens</h3>${end.memories.map(m=>`<p><strong>${esc(m.title)}:</strong> ${esc(m.text)}</p>`).join('')}`:''}<p class="muted">Este desfecho corresponde ao seu percurso. Reparar não apaga o que aconteceu.</p></section>`;}
function fullMap(){return `<section class="full-mind-map" aria-label="Mapa mental completo das suas ${Object.values(state.steps).reduce((n,x)=>n+x.length,0)} decisões"><div class="mind-root"><span>Seu percurso completo</span><h2>${esc(intro.title)}</h2><p>Uma história · ${Object.values(state.steps).reduce((n,x)=>n+x.length,0)} decisões · seus fundamentos e consequências</p></div><ol class="mind-chapters">${chapters.map((_,i)=>chapterFor(i,state.decisions)).map((c,i)=>`<li class="mind-chapter" id="map-chapter-${i}"><div class="chapter-junction"><span class="chapter-number">${i+1}</span><h2>${esc(c.title)}</h2></div>${previous(i)!==undefined?`<p class="chapter-crosslink">↳ Retoma sua decisão do <a href="#map-chapter-${previous(i)}">capítulo ${previous(i)+1}</a>: ${esc(echo(i,state.decisions,state.steps))}</p>`:''}${mapHTML(i,true)}<a class="no-print map-return" href="#indice">Voltar ao índice das decisões ↑</a></li>`).join('')}</ol><div class="mind-end"><h2>O que levo desta construção?</h2><p>Compare suas escolhas e seus fundamentos. Reconhecer um problema permite pensar em reparação e acompanhamento; não apaga o caminho que você percorreu.</p></div></section>`;}
function save(){try{sessionStorage.setItem(KEY,JSON.stringify(state));}catch{storageUnavailable=true;}}
const button=(label,action,attrs='',secondary=false)=>`<button type="button" data-action="${action}" ${attrs} class="${secondary?'secondary ':''}">${label}</button>`;
function sources(){return `<details class="no-print"><summary>Base teórica e como usar</summary><p>Material de referência <em>Entre o impulso e a escolha</em> e aulas de Ética e Deontologia da Educação Física e Ética do Profissional de Saúde, Prof. Mário César Nascimento (2026). Leitura complementar: Tojal, Da Costa e Beresford, <em>Ética profissional em Educação Física</em> (2004).</p><p>As explicações retomam fatos e valores; cuidado; autonomia e deveres; justiça e equidade; consequências; virtudes e liberdade situada; responsabilidade; complexidade. Os conceitos são retomados na história e não esgotam as teorias.</p><p>Suas escolhas confirmadas ficam registradas e recebem análise de razões, conflitos e consequências; não há pontuação de caráter nem nota automática para as justificativas. As reações narradas são possibilidades de uma história fictícia, não previsões inevitáveis.</p><p>Suas escolhas ficam nesta sessão do navegador, sem nome e sem envio ao professor. Ao terminar, baixe o registro se quiser guardá-lo ou compartilhá-lo. Fechar a sessão pode apagar o progresso.</p><p>${motto}</p><p>Nas histórias de pesquisa, a leitura complementar inclui as <a href="https://www.gov.br/cnpq/pt-br/composicao/comissao-de-integridade/diretrizes" target="_blank" rel="noopener">diretrizes de integridade do CNPq</a> e a <a href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2024/lei/l14874.htm" target="_blank" rel="noopener">Lei 14.874/2024 sobre pesquisa com seres humanos</a>. Os casos discutem fidelidade aos dados, participação esclarecida e proteção das pessoas; não substituem a avaliação institucional de um projeto.</p></details>`;}
function textoUsado(i,j,c,k){
 return j<(state.textosAntigos?.[i]||0)?c.anteriores[k]:c.choices[k][0];
}
function ordemNaTela(){
 // Embaralhar somente a apresentação. O índice salvo sempre identifica a mesma ação.
 const x=state.ordem;
 if(Array.isArray(x)&&x.length===3&&[0,1,2].every(n=>x.includes(n)))return x;
 const ordem=[0,1,2];
 for(let i=ordem.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [ordem[i],ordem[j]]=[ordem[j],ordem[i]];
 }
 state.ordem=ordem;
 save();
 return ordem;
}
function episodes(){
 return Object.entries(state.steps).flatMap(([i,items])=>items.map((choice,j)=>{
  const c=stepsFor(Number(i),state.decisions,state.steps)[j];
  return {i:Number(i),j,c,choice};
 }));
}
function episodeCard({i,j,c,choice}){
 const anterior=state.reflections[chapters[i].id];
 const previa=active.reacao(i,j,state.decisions,state.steps);
 return `<h2>${esc(c.title)}</h2>
 <p><strong>O que eu sabia</strong></p>
 ${previa?`<p>${esc(previa)}</p>`:''}
 <p>${esc(c.scene)}</p>
 <p class="memory"><strong>Minha escolha</strong><br>${esc(textoUsado(i,j,c,choice))}</p>
 <p>O que pesou para mim naquele momento?</p>
 <details><summary>Perguntas para pensar em particular</summary>
 <ul class="prompts">
 <li>Qual foi meu primeiro impulso? O que senti, percebi ou pressupus antes de decidir?</li>
 <li>O que eu queria alcançar? Por que isso importava para mim?</li>
 <li>Quem tinha poder de decidir? Que dúvidas, vínculos, prazos ou recursos limitaram as opções?</li>
 <li>Que meio escolhi? O que fiz ou deixei de fazer? Que outro caminho estava ao meu alcance?</li>
 <li>Que efeitos eu podia prever? Quais eu buscava e quais apenas aceitava como possíveis?</li>
 </ul></details>
 <details><summary>Rever o que aconteceu na história</summary><p>${esc(c.retorno?.[choice]||c.choices[choice][1])}</p>
 <p>O que de fato mudou para as pessoas envolvidas? O que coincidiu com o que eu previa e o que me surpreendeu? O que ainda cabe acompanhar ou reparar?</p></details>
 ${anterior?`<details class="no-print"><summary>Ler minha anotação anterior deste capítulo</summary><p>${esc(anterior)}</p></details>`:''}`;
}
function fechamentoPessoal(){
 const lista=episodes();
 return `<section class="private-review no-print">
 <p class="eyebrow">Fim da história · Reflexão pessoal</p>
 <h1>O que pesou na minha decisão?</h1>
 <p>Escolha um momento para rever ou abra o mapa direto. Tanto em sala quanto no modo individual, estas perguntas são opcionais e só para você. Não é preciso escrever, entregar ou falar em público.</p>
 <div class="actions">${button('Ver desfecho e mapa comentado →','analysis')}</div>
 <label for="episode" class="field">Rever uma decisão</label>
 <select id="episode">${lista.map(({i,j,c},n)=>`<option value="${n}" ${n===selectedReview?'selected':''}>${i+1}.${j+1} · ${esc(c.title)}</option>`).join('')}</select>
 <article id="episode-card" class="panel" aria-live="polite">${episodeCard(lista[selectedReview])}</article>
 <p class="muted">As perguntas se inspiram em <em>Entre o impulso e a escolha</em>, do Prof. Dr. Mário César Nascimento. Não há coleta de respostas pessoais.</p></section>`;
}
function indiceDoMapa(){
 const lista=episodes();
 const {i,j}=lista[selectedReview];
 return `<nav class="no-print map-links" id="indice" tabindex="-1" aria-label="Índice das decisões">
 <a href="#map-step-${i}-${j}">Ver no mapa a decisão ${i+1}.${j+1} selecionada para revisão ↓</a>
 <details><summary>Ir a outra decisão</summary>
 <ol>${lista.map(({i,j,c})=>`<li><a href="#map-step-${i}-${j}">${i+1}.${j+1} · ${esc(c.title)}</a></li>`).join('')}</ol>
 </details></nav>`;
}
function fechamentoTeorico(){
 return `<p class="eyebrow">Depois da história</p><h1>Meu percurso</h1>
 <div class="actions no-print">${button('Voltar à reflexão pessoal','private','',true)}</div>
  ${indiceDoMapa()}
 ${epilogueHTML()}
 <details class="guide-concepts"><summary>Entre o impulso e a escolha</summary>
 <p>O que você desejou primeiro pode diferir do que escolheu fazer. O modo de perceber a situação influencia quais possibilidades parecem reais. A ação acontece dentro dos limites concretos do papel assumido.</p>
 <p>A intenção é o que você quis realizar. O motivo ajuda a entender por que isso importou. Compare o meio usado com os efeitos previsíveis e com o que a história mostrou depois. Prever um prejuízo é diferente de desejá-lo ou usá-lo como meio.</p>
 <p>A mesma conduta pode ter motivos diferentes. Uma escolha rápida pode resultar de experiência. A empatia pode sustentar uma decisão ponderada. O mapa oferece uma leitura da conduta sem atribuir intenções a você.</p></details>
 ${sources()}
 <p class="muted">O registro inclui as decisões e a análise do caso. Anotações pessoais anteriores ficam fora da impressão e do arquivo.</p>
 <div class="actions no-print">${button('Baixar meu registro','download')}${button('Imprimir / salvar PDF','print','',true)}</div>
 ${legend()}${fullMap()}`;
}
function telaCena(i,j,c){
 const efeito=active.reacao(i,j,state.decisions,state.steps);
 const total=stepsFor(i,state.decisions,state.steps).length;
 const tit=c.title.replace(/^Duas semanas depois · Depois do último aplauso$/,'Depois do último aplauso');
 return `<div class="scene-layout">
 <section class="scene-story">
 <p class="progress-label">Capítulo ${i+1} de ${chapters.length} · Cena ${j+1} de ${total}</p>
 <progress value="${(i+j/total)+1/total}" max="${chapters.length}" aria-label="Progresso da história"></progress>
 <h1>${esc(tit)}</h1>
 ${efeito?`<aside class="memory">${esc(efeito)}</aside>`:''}
 <div class="panel scene">${c.scene.split(/\n\n/).map(p=>`<p>${esc(p)}</p>`).join('')}</div>
 </section>
 <section class="scene-actions">
 <fieldset class="decision-options"><legend>${esc(c.question)}</legend>
 ${ordemNaTela().map(k=>`<label class="theme-label"><input type="radio" name="decision" value="${k}" ${pendingChoice===k?'checked':''}><span>${esc(c.choices[k][0])}</span></label>`).join('')}
 </fieldset>
 <div class="actions">${button('Confirmar minha decisão →','confirm',pendingChoice===null?'disabled':'')}</div>
 </section></div>`;
}
function render(focus=true){
 const step=(state.steps[state.chapter]||[]).length;
 let html='';
 if(state.phase==='intro'){
  html=`<p class="eyebrow">${chapters.length} capítulos · ${totalDecisions} decisões</p>
  <h1>${esc(intro.title)}</h1><p class="dialogue">${esc(intro.subtitle)}</p>
  <p>Você acompanha ${esc(protagonist)}. A cada escolha confirmada, a história continua. O mapa e a análise ficam disponíveis no fim.</p>
  <div class="actions">${button('Entrar na história →','start')}</div>
  <details><summary>Conheça os personagens</summary><div class="cast">${intro.cast.map(([name,text])=>`<p><strong>${esc(name)}</strong><br>${esc(text)}</p>`).join('')}</div></details>
  <p class="muted">O progresso fica nesta sessão do navegador. Você decide se quer baixar o registro ao final.</p>`;
 }else if(state.phase==='scene'){
  html=telaCena(state.chapter,step,stepsFor(state.chapter,state.decisions,state.steps)[step]);
 }else{
  html=analysis?fechamentoTeorico():fechamentoPessoal();
 }
if(state.phase!=='intro')html+=`<nav class="bottom-nav no-print">${resetConfirm?`<p>Começar de novo apaga o percurso desta sessão. Você pode baixar o registro ao concluir.</p><div class="actions">${button('Apagar e recomeçar','reset')}${button('Continuar aqui','cancel-reset','',true)}</div>`:button('Recomeçar a história','ask-reset','',true)}</nav>`;
if(storageUnavailable)html+='<p role="status">O navegador não permitiu salvar o progresso. Mantenha esta página aberta e baixe o registro ao concluir.</p>';
document.title=intro.title+' · Histórias Éticas';app.dataset.fase=state.phase;app.innerHTML=`<p class="story-back no-print"><a href="./">← Escolher outra história</a></p><div class="reading ${state.phase==='summary'?'reading-map':state.phase==='scene'?'reading-scene':''}">${html}</div>`;if(focus){app.focus();window.scrollTo({top:0,behavior:'instant'});}
/* progressão explicativa: uma janela por etapa (guia.js + guia-etapas.js) */
if(window.guiarHistorias)window.guiarHistorias(analysis?'analysis':state.phase,step);
}
function record(){const end=epilogue(state.decisions,state.steps);return `${intro.title}\n${motto}\n\n${chapters.map((_,i)=>{const c=chapterFor(i,state.decisions);return `Capítulo ${i+1}: ${c.title}\n${state.legacy.includes(i)?'Decisão preservada da versão anterior.\n':''}${state.steps[i].map((choice,j)=>{const step=stepsFor(i,state.decisions,state.steps)[j],a=assessStep(i,j,choice,state.decisions);return `Decisão ${j+1}: ${step.title}\n${stepMap(i,j,choice,state.decisions,state.steps).map(n=>n.label+': '+(n.kind==='choice'?textoUsado(i,j,step,choice):n.text)).join('\n')}\nAnálise: ${a.adequate?'VERDE — adequada':'VERMELHO — precisa de revisão'}\nJustificativa: ${a.reason}\n${a.condition?'Condição: '+a.condition+'\n':''}Alternativa de referência: ${step.choices[a.reference][0]}\nFundamento teórico: ${a.support}\n`;}).join('\n')}\n`;}).join('\n')}\n${end.title}\n${end.paragraphs.join('\n')}\n${(end.memories||[]).map(m=>m.title+': '+m.text).join('\n')}\nRegistro educativo, sem nota automática.\n© Prof. Mário César Nascimento, PhD · Ética Interativa\nSituações e personagens fictícios, criados para aprendizagem e discussão. Semelhanças com pessoas, instituições ou fatos reais são coincidência. Não há resposta pronta: a atividade não avalia quem participa nem substitui orientação profissional ou jurídica.`;}
app.addEventListener('change',e=>{
 if(e.target.name==='decision'&&state.phase==='scene'){
  pendingChoice=Number(e.target.value);
  app.querySelector('[data-action=confirm]').disabled=false;
 }
 if(e.target.id==='episode'&&state.phase==='summary'){
  selectedReview=Number(e.target.value);
  app.querySelector('#episode-card').innerHTML=episodeCard(episodes()[selectedReview]);
 }
});
app.addEventListener('click',e=>{
 const target=e.target.closest('[data-action]');if(!target||target.disabled)return;
 const action=target.dataset.action;
 if(action==='start'&&state.phase==='intro'){state.phase='scene';}
 else if(action==='confirm'&&state.phase==='scene'){
  const choices=state.steps[state.chapter]||[],count=stepsFor(state.chapter,state.decisions,state.steps).length;
  if(!Number.isInteger(pendingChoice)||pendingChoice<0||pendingChoice>2||choices.length>=count)return;
  if(!choices.length)state.decisions.push(pendingChoice);
  choices.push(pendingChoice);
  state.steps[state.chapter]=choices;
  pendingChoice=null;
  delete state.ordem;
  if(choices.length===count)proximoCapitulo(state,active);
 }
 else if(action==='analysis'&&state.phase==='summary'){analysis=true;resetConfirm=false;render();return;}
 else if(action==='private'&&state.phase==='summary'){analysis=false;resetConfirm=false;render();return;}
else if(action==='ask-reset'){resetConfirm=true;render(false);return;}
else if(action==='cancel-reset'){resetConfirm=false;render(false);return;}
else if(action==='reset'){analysis=false;selectedReview=0;state=blank();pendingChoice=null;resetConfirm=false;}
else if(action==='print'&&analysis&&state.phase==='summary'){const closed=[...app.querySelectorAll('.consequence-detail:not([open])')];closed.forEach(x=>x.open=true);window.print();closed.forEach(x=>x.open=false);return;}
else if(action==='download'&&analysis&&state.phase==='summary'){const url=URL.createObjectURL(new Blob([record()],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=active.id+'-meu-percurso.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
else return;save();render();});
let catalogLimit=6,catalogQuery='';
function catalogItems(){const query=catalogQuery.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return catalog.filter(s=>(s.title+' '+s.description).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(query));}
function catalogResults(){const matches=catalogItems();document.getElementById('catalog-count').textContent=`${matches.length} ${matches.length===1?'história disponível':'histórias disponíveis'}`;document.getElementById('story-list').innerHTML=matches.slice(0,catalogLimit).map(s=>`<article class="story-card has-icon"><img class="story-icon" src="assets/icones/${encodeURIComponent(s.id)}.webp?v=2" alt="" width="96" height="96" loading="lazy" decoding="async" onerror="this.parentNode.classList.remove('has-icon');this.remove()"><p class="eyebrow">${s.chapters} capítulos · ${s.decisions} decisões</p><h2><a href="?historia=${encodeURIComponent(s.id)}">${esc(s.title)}</a></h2><p>${esc(s.description)}</p><a class="story-enter" href="?historia=${encodeURIComponent(s.id)}">Entrar na história <span aria-hidden="true">→</span></a></article>`).join('')||'<p>Nenhuma história encontrada. Tente outra palavra.</p>';const more=document.getElementById('catalog-more');more.hidden=matches.length<=catalogLimit;more.textContent=`Ver mais histórias (${matches.length-Math.min(catalogLimit,matches.length)})`;}
function renderCatalog(){document.title='Escolha uma história · Histórias Éticas';app.innerHTML=`<div class="reading reading-map"><p class="eyebrow">Decisões que continuam depois da aula</p><h1>Histórias Éticas</h1><p>Você decide e acompanha a história. No fim, pode rever as suas escolhas em particular e abrir o mapa comentado.</p>${requested?'<p role="status">Essa história não foi encontrada. Escolha uma das opções abaixo.</p>':''}<label class="field" for="story-search">Buscar uma história</label><input id="story-search" type="search" placeholder="Ex.: pesquisa, escola, trabalho…" autocomplete="off"><p id="catalog-count" role="status" aria-live="polite"></p><div id="story-list" class="story-grid"></div><div class="actions"><button id="catalog-more" type="button">Ver mais histórias</button></div><p class="muted">Cada história guarda seu próprio progresso nesta sessão do navegador. O mapa e o desfecho ficam disponíveis ao concluir.</p></div>`;document.getElementById('story-search').addEventListener('input',e=>{catalogQuery=e.target.value;catalogLimit=6;catalogResults();});document.getElementById('catalog-more').addEventListener('click',()=>{catalogLimit+=6;catalogResults();});catalogResults();;if(window.guiarHistorias)window.guiarHistorias('catalog');}
if(selected)render(false);else renderCatalog();
