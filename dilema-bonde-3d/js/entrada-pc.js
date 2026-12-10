import {lerConfig,novaEntrada,registrarEntrada} from './configuracao.js?v=20261107-ra12';
import {qualidadeInicial,erroEntrada,prepararComAlternativa,marcadorCarga} from './entrada-comum.js?v=20261210-entrada1';
const estado=document.getElementById('estadoCarga'),botao=document.getElementById('carregarMaquete'),alternativa=document.getElementById('alternativaPC');
const indicador=marcadorCarga('bonde-carga-pendente-pc');
const inicial=qualidadeInicial(navigator,indicador.anterior);
let emAndamento=false;
async function abrir(){
  if(emAndamento)return;
  emAndamento=true;botao.hidden=true;alternativa.hidden=true;
  estado.textContent=inicial==='economica'?'Carregando versão mais leve…':'Carregando a maquete…';
  indicador.marcar(true);
  try{
    const rodada=novaEntrada(lerConfig()), {iniciar}=await import('./app.js?v=20261210-entrada1');
    await prepararComAlternativa({
      qualidade:inicial,
      informar:txt=>{estado.textContent=txt;},
      preparar:qualidade=>iniciar({...rodada,qualidade})
    });
    registrarEntrada(rodada);
    setTimeout(()=>indicador.marcar(false),8000);
  }catch(e){
    indicador.marcar(false);
    const suporte=erroEntrada(e)==='sem-3d';
    estado.textContent=suporte?'O 3D não está disponível neste navegador.':'A maquete não carregou. Confira a conexão e tente novamente.';
    alternativa.hidden=false;botao.hidden=suporte;
    console.warn('[Bonde 3D] Entrada indisponível:',e);
  }finally{emAndamento=false;}
}
botao.onclick=abrir;
abrir();
