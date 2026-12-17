/* A ajuda se limita ao uso da tela. O mapa só existe na última etapa. */
(function () {
  'use strict';
  if (!window.GuiaEtico) return;
  var guia = window.GuiaEtico({
    chave: 'historiasEticas.guia.v2',
    cores: {
      fundo: '#fffdf8', texto: '#302537', borda: '#3d1e4e', destaque: '#613875',
      botao: '#613875', 'botao-texto': '#fffdf8', 'botao-borda': '#3d1e4e',
      'fonte-titulo': 'Georgia, serif'
    }
  });
  var E = {
    catalog: { rotulo: 'Como funciona', titulo: 'Escolha uma história', texto: [
      'Entre em uma história pelo tema que quiser. Cada uma acompanha uma pessoa ao longo de vários capítulos.',
      'O progresso fica nesta sessão do navegador. Se quiser, você pode baixar ou imprimir o registro no fim.'
    ] },
    intro: { rotulo: 'Antes de começar', titulo: 'Seu papel', texto: [
      'Você decide pela pessoa que está no centro da história. Abra a lista de personagens se quiser saber quem é quem.',
      'Após confirmar cada ação, acompanhe o que acontece. As decisões ficam registradas até o encerramento.'
    ] },
    scene: { rotulo: 'Cena', titulo: 'Leia, escolha e confirme', texto: [
      'Escolha uma ação. Para mudar de ideia antes de confirmar, toque em outra alternativa.',
      'Depois de confirmar, a história continua.'
    ] },
    summary: { rotulo: 'Fim da história', titulo: 'Um momento para você', texto: [
      'Se quiser, reveja uma decisão em particular. Tanto em sala como individualmente, as perguntas são opcionais. Nenhuma resposta pessoal precisa ser escrita ou compartilhada.',
      'Você pode ir direto ao desfecho e ao mapa comentado.'
    ] },
    analysis: { rotulo: 'Mapa', titulo: 'Seu percurso completo', texto: [
      'Os capítulos reúnem suas escolhas, outras possibilidades e a análise feita para a história.',
      'Se desejar, abra os detalhes das consequências ou guarde o registro das decisões.'
    ] }
  };
  window.guiarHistorias = function (fase) {
    if (E[fase]) guia.etapa(fase, E[fase]); else guia.sem();
  };
  window.guiaHistoriasEticas = guia;
})();
