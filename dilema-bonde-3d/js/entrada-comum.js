// Política de carregamento compartilhada; só a tentativa seleciona a qualidade.
export function qualidadeInicial(navegador, retomada=false) {
  const rede = navegador?.connection;
  return retomada || rede?.saveData || ['slow-2g','2g'].includes(rede?.effectiveType) ? 'economica' : 'auto';
}
export function erroEntrada(erro) {
  const texto=(String(erro?.message ?? '')).toLowerCase();
  if (erro?.code==='SEM_3D' || /contexto 3d|webgl context|webgl not supported/.test(texto)) return 'sem-3d';
  if (erro?.code==='SEM_RA' || erro?.name==='NotSupportedError' || /não oferece rastreamento/.test(texto)) return 'sem-ra';
  if (['NotAllowedError','SecurityError'].includes(erro?.name)) return 'permissao';
  if (['NotFoundError','DevicesNotFoundError'].includes(erro?.name)) return 'sem-camera';
  return 'carga';
}
export async function prepararComAlternativa({ qualidade, preparar, informar }) {
  try { return await preparar(qualidade); }
  catch (erro) {
    // Ausência de suporte/permissão independe de resolução. Não repetir a câmera.
    if (qualidade==='economica'||erroEntrada(erro)!=='carga') throw erro;
    informar('Carregando versão mais leve…');
    return await preparar('economica');
  }
}
export function marcadorCarga(chave) {
  let anterior=false;
  try { anterior=!!localStorage.getItem(chave); } catch {}
  const marcar=valor=>{try {
    if(valor)localStorage.setItem(chave,String(Date.now()));
    else localStorage.removeItem(chave);
  } catch {}};
  return {anterior,marcar};
}
