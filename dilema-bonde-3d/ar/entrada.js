import { retornoNativo } from './retorno.js?v=20261217';
import {qualidadeInicial,erroEntrada,prepararComAlternativa,marcadorCarga} from '../js/entrada-comum.js?v=20261210-entrada1';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
const interativo=params.get('modo')==='interativo'||(standalone&&params.get('modo')!=='nativo');
const link=$('linkAR');
let suporta=false;
try { suporta=link.relList.supports('ar'); } catch {}
// Mostra só a modalidade escolhida. Evita a instrução do iPhone piscar em outros aparelhos.
const nativo=(!interativo&&(suporta||ios||params.has('quicklook')));
$('nativo').hidden=!nativo;
$('web').hidden=nativo;
const carregarConfig=()=>import('../js/configuracao.js?v=20261107-ra12');

if(nativo){
  // O arquivo pronto já está disponível no primeiro toque. O próximo cenário é montado
  // em segundo plano e só substitui a maquete quando estiver inteiramente disponível.
  let url=null,ocupado=false,ultimo=null;
  const status=$('statusAR');
  if(ios&&!suporta)status.textContent='Se a maquete não abrir aqui, abra esta página no Safari.';
  async function prepararVariante(){
    if(ocupado||document.hidden)return;
    ocupado=true;
    try{
      const cfg=await carregarConfig();
      const c=cfg.novaEntrada(cfg.lerConfig(),ultimo);
      const {prepararPersonagens}=await import('./personagens.js?v=20261108-ra14');
      const nova=await prepararPersonagens({...c,qualidade:qualidadeInicial(navigator)});
      const anterior=url;url=nova.url;
      link.href=url+'#allowsContentScaling=1';link.setAttribute('download','dilema-bonde.usdz');
      ultimo=cfg.registrarEntrada(c);
      if(anterior)URL.revokeObjectURL(anterior);
    } catch(erro){console.warn('[Bonde RA] Mantendo a maquete nativa disponível:',erro);}
    finally{ocupado=false;}
  }
  let aberto=false;
  const registrar = retornoNativo($('nativo'));
  link.addEventListener('click',evento=>{
    aberto=true;
    registrar(ultimo);
    try{
      if(window.top!==window && window.top.document) {
        evento.preventDefault();
        const host=window.top.document,a=host.createElement('a');
        a.rel='ar';a.href=link.href;
        if(link.hasAttribute('download'))a.setAttribute('download','dilema-bonde.usdz');
        a.appendChild(host.createElement('img'));
        a.hidden=true;host.body.appendChild(a);a.click();setTimeout(()=>a.remove(),4000);
      }
    }catch{} // O gesto normal continua válido quando não é possível usar o documento superior.
  });
  document.addEventListener('visibilitychange',()=>{if(aberto&&!document.hidden)prepararVariante();});
  addEventListener('pageshow',e=>{if(aberto&&e.persisted)prepararVariante();});
  addEventListener('pagehide',e=>{if(!e.persisted&&url)URL.revokeObjectURL(url);});
  if(navigator.connection?.saveData!==true){
    if(typeof requestIdleCallback==='function')requestIdleCallback(()=>prepararVariante(),{timeout:2500});
    else setTimeout(()=>prepararVariante(),600);
  }
} else {
  const botao=$('comecar'),estado=$('estadoEntrada'),alternativa=$('alternativaRA');
  const indicador=marcadorCarga('bonde-carga-pendente-ra');
  const atual=qualidadeInicial(navigator,indicador.anterior);
  let app=null,preparando=null,abrindo=false;
  let cfg;
  const informar=texto=>{estado.textContent=texto;};
  const falhar=erro=>{
    const tipo=erroEntrada(erro);
    const mensagens={
      'sem-3d':'O 3D não está disponível neste navegador.',
      'sem-ra':'A realidade aumentada não está disponível neste navegador.',
      'sem-camera':'Não foi possível localizar a câmera.',
      permissao:'A câmera não foi autorizada. Você pode permitir o acesso e tentar novamente.',
      carga:'Não foi possível carregar a maquete. Confira a conexão e tente novamente.'
    };
    informar(mensagens[tipo]);
    alternativa.hidden=false;
    botao.hidden=['sem-3d','sem-ra','sem-camera'].includes(tipo);
    botao.disabled=false;
    botao.textContent=tipo==='permissao'?'Abrir em RA':'Tentar novamente';
    console.warn('[Bonde RA] Entrada indisponível:',erro);
  };
  function preparar(){
    if(preparando)return preparando;
    botao.disabled=true;
    informar(atual==='economica'?'Carregando versão mais leve…':'Carregando a maquete…');
    let leve=atual==='economica';
    indicador.marcar(true);
    preparando=(async()=>{
      try{
        cfg??=await carregarConfig();
        const partida=cfg.novaEntrada(cfg.lerConfig(),app?.configAtual?.());
        if(app){
          await app.prepararNova({...partida,qualidade:app.qualidade});
        }else{
          const mod=await import('./web.js?v=20261217');
          app=await prepararComAlternativa({
            qualidade:atual,
            informar:t=>{leve=true;informar(t);},
            preparar:qualidade=>mod.preparar({config:{...partida,qualidade},informar:t=>{if(!leve)informar(t);}})
          });
        }
        cfg.registrarEntrada(partida);
        botao.textContent='Abrir em RA';botao.hidden=false;botao.disabled=false;alternativa.hidden=true;
        informar('Permita a câmera e aponte para a mesa ou o chão.');
      }catch(erro){falhar(erro);}
      finally{preparando=null;indicador.marcar(false);}
    })();
    return preparando;
  }
  botao.onclick=async()=>{
    if(abrindo||preparando)return;
    if(!app||app.precisaNova?.()){preparar();return;}
    abrindo=true;botao.disabled=true;indicador.marcar(true);
    try{
      // Solicita a sessão no gesto real do usuário; não o substitui por um clique automático.
      await app.entrar();
      setTimeout(()=>indicador.marcar(false),7000);
    }catch(erro){indicador.marcar(false);falhar(erro);}
    finally{abrindo=false;botao.disabled=false;}
  };
  // Sem botão "Preparar": chega carregando e só habilita o botão que abre a câmera.
  document.addEventListener('bonde-nova-entrada',preparar);
  preparar();
}
