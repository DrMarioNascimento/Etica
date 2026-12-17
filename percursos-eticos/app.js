import {casos, themes} from './cenas.mjs?v=20261217';
const app=document.querySelector('#app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(label,action,id='',secondary=false)=>`<button type="button" data-action="${action}" data-id="${id}" class="${secondary?'secondary':''}">${esc(label)}</button>`;
const fields=[
 ['motivo','O que eu queria fazer? Por que isso me importava?'],
 ['facts','Quais fatos eu tinha? O que só descobri depois?'],
 ['people','Quem sentiu os efeitos da minha decisão? O que eu ouviria no lugar dessa pessoa?'],
 ['duties','O que cabia a mim? O que eu realmente podia fazer ou deixar de fazer?'],
 ['alternatives','Que outro caminho considerei? De que abri mão?'],
 ['responsibility','Que efeito eu pretendia produzir? Que consequência eu previa, mesmo sem desejá-la?'],
 ['plan','O que eu manteria ou mudaria? Quem acompanharia o resultado e quando?']
];
const hipoteses=['Negligência','Imprudência','Imperícia','Faltam evidências','Não identifico essas falhas'];
const fontes=['Registro','Relato','Circunstâncias'];
const titulo=i=>i?'Revisão '+i:'Primeira passagem';
let page=0,c,screen,attempts=[],selected=0,seen=new Set(),first;
const active=()=>attempts[selected];
function heading(k,title){return `<p class="eyebrow">${esc(k)}</p><h1>${esc(title)}</h1>`;}
function catalogo(){
 const total=Math.ceil(casos.length/4);
 return heading('Casos Éticos 3','Escolha uma situação')+`<div class="grid">${casos.slice(page*4,page*4+4).map(o=>
   `<article class="card"><h2>${esc(o.title)}</h2><p>${esc(o.opening)}</p>${btn('Entrar na cena','case',o.id)}</article>`).join('')}</div>
   <nav class="pagination" aria-label="Histórias">${page?btn('Anterior','page',page-1,true):''}<span>${page+1} de ${total}</span>${page+1<total?btn('Próxima','page',page+1,true):''}</nav>`;
}
function opcoes(items,action){
 const ids=items.map((_,i)=>i);
 for(let j=ids.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[ids[j],ids[k]]=[ids[k],ids[j]];}
 return `<div class="branches">${ids.map(i=>`<button type="button" class="branch" data-action="${action}" data-id="${i}">${esc(items[i][0])}</button>`).join('')}</div>`;
}
function cena(){
 const one=screen==='first';
 return '<div class="situacao">'+heading(titulo(attempts.length)+' · '+(one?'1':'2')+' de 2',c.title)+(one?
   `<p>${esc(c.opening)}</p><div class="fontes">${c.fontes.map((t,i)=>`<details><summary data-source="${i}">${fontes[i]}</summary><p>${esc(t)}</p></details>`).join('')}</div>
   </div><div class="acoes-cena"><h2>O que você faz?</h2>${opcoes(c.caminhos,'choose')}`:
   `<p>${esc(c.caminhos[first][0])}</p><div class="notice">${esc(c.caminhos[first][1])}</div></div><div class="acoes-cena"><h2>${esc(c.pergunta)}</h2>${opcoes(c.respostas,'follow')}`)+
   `<div class="actions">${btn(attempts.length?'Cancelar revisão':'Voltar às situações','back','',true)}</div></div>`;
}
function relato(a){
 return [c.opening,...a.seen.map(i=>fontes[i]+' — '+c.fontes[i]),'Primeira ação — '+c.caminhos[a.first][0],
  c.caminhos[a.first][1],c.pergunta,'Segunda ação — '+c.respostas[a.second][0],c.respostas[a.second][1]];
}
function texto(privado){
 return [c.title,...attempts.flatMap((a,i)=>['',titulo(i),...relato(a),...(privado?
   [...fields.flatMap(([id,p])=>a.notes[id]?.trim()?[p,a.notes[id]]:[]),
    ...a.hip.map(h=>'Hipótese para examinar — '+hipoteses[h])]:[])])].join('\n\n');
}
function report(){
 const a=active(),A=c.caminhos[a.first],B=c.respostas[a.second];
 return heading('Percurso concluído',c.title)+
  `<div class="actions">${attempts.map((_,i)=>i===selected?`<strong aria-current="true">${titulo(i)}</strong>`:btn(titulo(i),'view',i,true)).join('')}</div>
   <div class="panel"><p>${esc(A[0])}</p><p class="fact">${esc(A[1])}</p><p>${esc(B[0])}</p><p class="fact">${esc(B[1])}</p></div>
   <h2>O que você procurava resolver?</h2>
   <p>Reflexão pessoal e opcional. Mesmo em sala, você pode pensar em silêncio e encerrar sem responder. As anotações ficam nesta página enquanto o caso estiver aberto. Se a tela estiver projetada, deixe os campos em branco.</p>
   <details><summary>Rever o que estava disponível</summary><p>${esc(c.opening)}</p>
    ${c.fontes.map((s,i)=>`<h3>${fontes[i]} · ${a.seen.includes(i)?'aberto nesta passagem':'não aberto nesta passagem'}</h3><p>${esc(s)}</p>`).join('')}
    <p>O que você usou de fato? Havia uma lacuna que precisava aceitar para agir?</p></details>
   <details><summary>Para mim · motivos e consequências</summary>
    <p>Que impulso surgiu? O que senti? Que possibilidades comparei? Posso ter agido depressa e com cuidado. Se não intervim, o que sabia, podia e tinha o dever de fazer?</p>
    ${fields.map(([id,q])=>`<label class="field" for="${id}">${esc(q)}</label><textarea id="${id}" data-note="${id}" autocomplete="off" rows="2">${esc(a.notes[id])}</textarea>`).join('')}</details>
   <details><summary>Abrir o dossiê e as leituras éticas</summary><p>Escolha os temas que quiser retomar. Que informação mudaria sua decisão?</p>
    ${themes.map((t,i)=>`<details><summary>${esc(t.title)}</summary><p>${esc(c.facts[i])}</p><strong>${esc(t.prompt)}</strong></details>`).join('')}
    <fieldset><legend>Hipóteses sobre uma conduta</legend><p>Qual ação você está examinando? Que evidência sustenta ou enfraquece cada hipótese? As hipóteses podem coexistir e não geram nota.</p>
    ${hipoteses.map((h,i)=>`<label class="theme-label"><input type="checkbox" data-hip="${i}" ${a.hip.includes(i)?'checked':''}>${esc(h)}</label>`).join('')}</fieldset>
    <p>Para aprofundar, consulte <em>Entre o impulso e a escolha</em> e os materiais de Ética e Deontologia do Prof. Mário César Nascimento. Compare com Tojal, Da Costa e Beresford, <em>Ética profissional em Educação Física</em> (2004) e com o <a href="https://www.confef.org.br/resolucoes/592" target="_blank" rel="noopener noreferrer">Código de Ética Profissional</a>.</p></details>
   ${attempts.length>1?`<details><summary>Comparar percursos</summary>${attempts.map((r,i)=>`<h3>${titulo(i)}</h3><p>${esc(c.caminhos[r.first][0])} → ${esc(c.respostas[r.second][0])}</p><p>${esc(c.respostas[r.second][1])}</p>`).join('')}<p>Como o que você já sabia mudou a sua maneira de agir?</p></details>`:''}
   <p>A revisão preserva a primeira passagem. Você já conhece parte dos desdobramentos.</p>
   <div class="actions">${btn('Experimentar outro caminho','again')}${btn('Encerrar e apagar registros','clear','',true)}</div>
   <details><summary>Guardar uma cópia dos percursos neste aparelho</summary>
    <label class="theme-label"><input id="privado" type="checkbox" autocomplete="off">Incluir minhas anotações e hipóteses de todas as passagens</label>
    <p>A cópia ficará disponível a quem tiver acesso ao arquivo ou à impressão.</p>
    <div class="actions">${btn('Baixar TXT','save')}${btn('Imprimir ou salvar PDF','print','',true)}</div></details>`;
}
function render(next){
 screen=next;app.dataset.tela=next;
 app.innerHTML=next==='catalogo'?catalogo():next==='report'?report():cena();
 app.focus();window.scrollTo(0,0);window.guiarPercursos?.(next);
}
function reset(){attempts=[];selected=0;seen.clear();first=null;c=null;}
function input(e){
 if(screen!=='report')return;
 const {note,hip}=e.target.dataset;
 if(note)active().notes[note]=e.target.value;
 if(hip!==undefined)active().hip=Array.from(app.querySelectorAll('[data-hip]:checked'),el=>Number(el.dataset.hip));
}
function printContent(privado=false){
 if(screen!=='report')return;
 const txt=document.createElement('div');txt.className='print-only report-block';txt.textContent=texto(privado);
 app.querySelector('.print-only')?.remove();app.append(txt);
}
function beforePrint(){printContent(!!app.querySelector('#privado:checked'));}
function afterPrint(){app.querySelector('.print-only')?.remove();const opt=app.querySelector('#privado');if(opt)opt.checked=false;}
function click(e){
 const source=e.target.closest('[data-source]');
 if(source&&!source.parentNode.open)seen.add(Number(source.dataset.source));
 const b=e.target.closest('button[data-action]');if(!b||!app.contains(b))return;
 const {action,id}=b.dataset;
 switch(action){
  case 'page': page=Number(id);render('catalogo');break;
  case 'case': c=casos.find(o=>o.id===id);seen.clear();render('first');break;
  case 'back': render(attempts.length?'report':'catalogo');break;
  case 'choose': first=Number(id);render('second');break;
  case 'follow':
   attempts.push({first,second:Number(id),seen:[...seen],notes:{},hip:[]});
   selected=attempts.length-1;render('report');break;
  case 'view': selected=Number(id);render('report');break;
  case 'again': seen.clear();render('first');break;
  case 'clear':
   if(attempts.some(a=>a.hip.length||Object.values(a.notes).some(v=>v.trim()))&&!confirm('Encerrar e apagar as anotações desta história?'))return;
   reset();render('catalogo');break;
  case 'save': {
   const opt=app.querySelector('#privado'),a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([texto(opt.checked)],{type:'text/plain;charset=utf-8'}));
   a.download='percursos-'+c.id+'.txt';a.click();opt.checked=false;setTimeout(()=>URL.revokeObjectURL(a.href),5000);break;
  }
  case 'print': beforePrint();window.print();break;
 }
}
function warn(e){if(attempts.length||screen==='second'){e.preventDefault();e.returnValue='';}}
export function stopActivity(){
 app.removeEventListener('click',click);app.removeEventListener('input',input);
 window.removeEventListener('beforeprint',beforePrint);window.removeEventListener('afterprint',afterPrint);
 window.removeEventListener('beforeunload',warn);window.guiaPercursosEticos?.sem();reset();app.replaceChildren();
}
export function startActivity(){
 stopActivity();page=0;app.addEventListener('click',click);app.addEventListener('input',input);
 window.addEventListener('beforeprint',beforePrint);window.addEventListener('afterprint',afterPrint);
 window.addEventListener('beforeunload',warn);render('catalogo');
}
