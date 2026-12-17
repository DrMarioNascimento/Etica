/* Motor de fechamento compartilhado pelo PC, smartphone e pela maquete/RA.
 * Adaptação de Entre o impulso e a escolha, Prof. Dr. Mário César Nascimento.
 * Só a cena fornece contagens. Os controles pessoais são efêmeros e opcionais.
 */
(() => {
  'use strict';
  const trilhos = ['principal', 'ramal'];
  const grupo = n => n === 1 ? '1 pessoa' : n + ' pessoas';
  function refletir(c, rota, registro = 'manual') {
    const { nPrincipal, nRamal } = c;
    if (!trilhos.includes(rota) || !['manual','padrao','relato'].includes(registro) ||
        (registro === 'padrao' && rota !== 'principal') ||
        ![nPrincipal, nRamal].every(n => Number.isInteger(n) && n >= 0 && n <= 5)) {
      throw new RangeError('Confira o trilho e a quantidade de pessoas.');
    }
    const principal = rota === 'principal';
    const atingidos = principal ? nPrincipal : nRamal;
    const poupados = principal ? nRamal : nPrincipal;
    const diferenca = Math.abs(atingidos - poupados);
    const comparacao = !diferenca ? 'Os dois trajetos atingiriam o mesmo número de pessoas.'
      : 'Pelo outro trilho, o bonde atingiria ' + grupo(diferenca) + (atingidos > poupados ? ' a menos.' : ' a mais.');
    const trajeto = principal ? 'Trilho principal' : 'Desvio';
    const titulo = registro === 'padrao' ? 'O bonde seguiu pelo trilho principal'
      : registro === 'relato' ? trajeto + ' · conforme seu relato'
      : principal ? 'Você escolheu manter o curso' : 'Você escolheu desviar o bonde';
    const acao = registro === 'padrao'
      ? 'Nenhum comando de rota foi registrado até a passagem pela agulha. O que aconteceu nesse intervalo?'
      : 'O que você procurou fazer naquele momento? O que levou você a isso?';
    return { rota, registro, titulo, acao, atingidos, poupados, comparacao };
  }
  const perguntas = [
    'O que desejei fazer de imediato? Essa vontade mudou?',
    'O que percebi na cena? O que só compreendi mais tarde?',
    'Que alternativas de fato estavam ao meu alcance?',
    'O que decidi e o que consegui fazer antes da passagem do bonde?',
    'O que pretendia alcançar? Por que isso me importou?',
    'Qual efeito eu previa? Ele era meu objetivo, um meio ou uma consequência que tentei reduzir?',
    'O que assumo pelo que aconteceu? O que faria se os lugares nos trilhos fossem trocados?'
  ];
  const motivos = [
    ['Impulso','Quanto segui minha primeira inclinação?'],
    ['Emoção','Quanto meus sentimentos pesaram?'],
    ['Razão','Quanto comparei as possibilidades e seus efeitos?']
  ];
  const lentes = [
    ['Utilitarismo','Que consequências para todas as pessoas deveriam entrar na comparação? Que diferença faz a quantidade atingida?'],
    ['Virtudes','O que seria agir com coragem, prudência e compaixão nesta cena? Como a empatia poderia mudar sua ação?'],
    ['Intenção','Qual era seu objetivo? O que o motivou? Prever o dano é diferente de desejá-lo ou de usá-lo como meio.'],
    ['Existencialismo','Que escolha você reconhece como sua? O que o tempo, os vínculos e sua posição permitiam fazer?'],
    ['Ética da complexidade','Que efeitos indiretos ficaram de fora da simulação? Que incerteza ou informação nova mudaria sua leitura?']
  ];
  function node(parent, tag, text, cls) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    parent.append(el);
    return el;
  }
  function botao(parent, texto, click) {
    const b = node(parent,'button',texto);
    b.type = 'button'; b.addEventListener('click',click); return b;
  }
  // Sem formulário, persistência, transmissão ou avaliação automática.
  function escala(box, itens, inicio) {
    const body = node(box,'div',null,'eb-escala');
    node(body,'p',inicio + ' Deixe em branco o que preferir. As marcações são independentes, de 1 (nada) a 5 (muito).');
    for (const [nome, pergunta] of itens) {
      const linha = node(body,'div',null,'eb-linha');
      const cab = node(linha,'div');
      node(cab,'strong',nome);
      node(cab,'p',pergunta);
      const botoes = node(linha,'div',null,'eb-valores');
      botoes.setAttribute('role','group'); botoes.setAttribute('aria-label',nome);
      for (let valor=1; valor<=5; valor++) {
        const b = botao(botoes, String(valor), () => {
          const novo = b.getAttribute('aria-pressed') !== 'true';
          for (const x of botoes.children) x.setAttribute('aria-pressed',String(novo && x === b));
        });
        b.setAttribute('aria-pressed','false');
        b.setAttribute('aria-label',nome + ' · ' + valor + ' de 5');
      }
    }
    botao(body,'Apagar marcações',() => limpar(body));
  }
  function limpar(root) {
    for (const e of root.querySelectorAll('.eb-valores button')) e.setAttribute('aria-pressed','false');
  }
  function montar(el, r, mostrarTitulo=true) {
    el.replaceChildren();
    if (mostrarTitulo) node(el,'strong',r.titulo,'eb-titulo');
    const root=node(el,'section',null,'eb-painel');
    root.setAttribute('aria-label','Rever a rodada');
    const nav=node(root,'div',null,'eb-nav');
    const area=node(root,'div',null,'eb-area');
    const rotulos=['Desfecho','Para mim','Cinco leituras'];
    const secoes=rotulos.map((rotulo,i)=>{
      const secao=node(area,'div');secao.hidden=i!==0;
      const tab=botao(nav,rotulo,()=>{
        for (const filho of area.children) filho.hidden=filho!==secao;
        for(const b of nav.children)b.setAttribute('aria-pressed',String(b===tab));
        area.scrollTop=0;
      });
      tab.setAttribute('aria-pressed',String(!i));
      return secao;
    });
    const [fatos,eu,teoria]=secoes;
    const saldo=node(fatos,'div',null,'eb-saldo');
    for(const [n,l] of [[r.atingidos,r.atingidos===1?'Pessoa atingida':'Pessoas atingidas'],[r.poupados,r.poupados===1?'Pessoa poupada':'Pessoas poupadas']]){
      const card=node(saldo,'div');node(card,'b',String(n));node(card,'span',l);
    }
    node(fatos,'p',r.comparacao);
    node(fatos,'p',r.acao,'eb-pergunta');
    node(fatos,'p','Reflexão pessoal e opcional. Em sala, pense em silêncio. Você pode encerrar sem responder.','eb-aviso');
    node(eu,'p','Só para você. Se estiver projetando a tela, reflita sem marcar. As marcações ficam visíveis neste aparelho até fechar o painel.','eb-aviso');
    const roteiro=node(eu,'details');
    node(roteiro,'summary','Entre o impulso e a escolha');
    const lista=node(roteiro,'ol');for(const q of perguntas)node(lista,'li',q);
    node(roteiro,'p','Adaptado do material do Prof. Dr. Mário César Nascimento.');
    const pessoal=node(eu,'details');node(pessoal,'summary','Minha leitura pessoal · opcional');
    escala(pessoal,motivos,'Uma decisão rápida pode ser ponderada. Emoção e razão podem atuar juntas.');
    node(teoria,'p','Escolha uma perspectiva para rever o episódio. Cada uma propõe outra pergunta sobre a mesma ação.','eb-aviso');
    for (const [nome,pergunta] of lentes) {
      const item=node(teoria,'details');node(item,'summary',nome);node(item,'p',pergunta);
      item.ontoggle=()=>{if(item.open)for(const outro of teoria.querySelectorAll('details'))if(outro!==item)outro.open=false;};
    }
    node(teoria,'p','Para avaliar uma possível omissão, considere dever, conhecimento e possibilidade concreta de intervir.','eb-aviso');
    const pesar=node(teoria,'details');node(pesar,'summary','Quanto cada perspectiva pesou?');
    escala(pesar,lentes.map(([nome])=>[nome,'']),'Uso individual e opcional. Marque só em tela privada. Sem nota ou soma.');
    return root;
  }
  if(typeof window!=='undefined') window.addEventListener('pagehide',()=>limpar(document));
  globalThis.EticaBonde=Object.freeze({refletir,montar,limpar});
})();
