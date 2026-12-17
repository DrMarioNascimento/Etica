// O Quick Look executa a animação fora da página. A rota deve ser informada
// pela pessoa. Usar a configuração da abertura, nunca a próxima maquete.
import { refletir, montar } from '../js/etica.js?v=20261217';
export function retornoNativo(entrada) {
  const rever = document.createElement('button');
  rever.type='button'; rever.id='eb-voltar'; rever.className='secundario';
  rever.textContent='Após a rodada · refletir'; rever.hidden=true;
  const dlg=document.createElement('dialog');
  dlg.id='eb-nativo'; dlg.setAttribute('aria-label','Reflexão pessoal após a maquete');
  entrada.append(rever); document.body.append(dlg);
  dlg.onclose=()=>dlg.replaceChildren();
  let ultima;
  rever.onclick=()=>{
    dlg.innerHTML='<h2>Rever a maquete</h2><p>O visualizador do iPhone não informa o trajeto à página. Confira as quantidades que você viu e indique o percurso para refletir em particular. É opcional.</p>';
    const form=document.createElement('form');
    form.autocomplete='off';
    form.innerHTML='<p><label>Trilho principal <input name="nPrincipal" required type="number" inputmode="numeric" min="1" max="5"></label> <label>Desvio <input name="nRamal" required type="number" inputmode="numeric" min="0" max="5"></label></p><button type="button" value="principal">Seguiu pelo principal</button><button type="button" value="ramal">Seguiu pelo desvio</button>';
    if(ultima) for (const key of ['nPrincipal','nRamal']) form.elements[key].value=ultima[key];
    const saida=document.createElement('div');
    // Enter nos campos de quantidade não pode escolher o primeiro trajeto.
    form.onsubmit=ev=>ev.preventDefault();
    for(const botao of form.querySelectorAll('button')) botao.onclick=()=>{
      if(form.hidden || !form.reportValidity())return;
      const dados={nPrincipal:form.elements.nPrincipal.valueAsNumber,nRamal:form.elements.nRamal.valueAsNumber};
      montar(saida,refletir(dados,botao.value,'relato'));
      form.hidden=true;
      saida.querySelector('button').focus();
    };
    const fechar=document.createElement('button');
    fechar.type='button';fechar.textContent='Fechar';fechar.onclick=()=>dlg.close();
    dlg.append(form,saida,fechar);dlg.showModal();
  };
  return c=>{ultima=c?{...c}:null;rever.hidden=false;};
}
