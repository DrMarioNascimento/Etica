/* Casos Éticos — textos da progressão explicativa (uma janela por etapa).
   O motor das janelas está em guia.js (cópia própria desta pasta).
   app.js chama window.guiarCasos(modo, passo) a cada troca de passo. */
(function () {
  'use strict';
  if (!window.GuiaEtico) return;
  var guia = window.GuiaEtico({
    chave: 'casosEticos.guia.v2',
    cores: {
      fundo: '#f7f1e1', texto: '#1f1810', borda: '#1f1810', destaque: '#8a5a12',
      botao: '#184834', 'botao-texto': '#f7f1e1', 'botao-borda': '#0b2419',
      'fonte-titulo': "Lora, Georgia, serif", 'fonte-rotulo': "'IBM Plex Mono', ui-monospace, monospace"
    }
  });

  var TEMAS = {
    rotulo: 'Como funciona',
    titulo: 'Um lugar na história',
    texto: [
      'Escolha um **tema** e assuma o papel de uma pessoa do caso. Você pode consultar documentos, conversar com outras pessoas ou agir com o que já sabe.',
      'O botão **?** explica cada etapa. Em Trajetórias cruzadas, sua decisão volta em um segundo capítulo.',
      'No fim, há perguntas para **reflexão pessoal**, sem envio ou apresentação à turma. O código de jornada guarda apenas os casos e os papéis visitados.'
    ]
  };
  var textos = [
    ['Entrada', 'Leia o caso e marque sua primeira reação. Você poderá mudar de ideia quando chegar a hora de agir.'],
    ['Consultas', 'Cada fonte aberta conta uma vez. Releia à vontade o que já abriu. Pode seguir mesmo sem consultas.'],
    ['Decisão', 'Escolha um encaminhamento e confirme. Você pode reabrir a situação e as informações consultadas.'],
    ['Consequências', 'Acompanhe o que mudou para as pessoas do caso.'],
    ['Capítulo 2', 'Retome a história depois da sua primeira decisão e escolha o próximo passo.'],
    ['Reflexão pessoal', 'As perguntas são opcionais, inclusive em sala. Não é preciso falar, escrever ou entregar nada. As anotações do caderno ficam apenas neste navegador.']
  ];
  window.guiarCasos = function (modo, passo) {
    if (passo < 0) { if (modo) guia.sem(); else guia.etapa('temas', TEMAS); return; }
    var id = modo === 'ol' && passo === 4 ? 5 : passo;
    var etapa = textos[id];
    if (etapa) guia.etapa('passo-' + id, { titulo: etapa[0], texto: [etapa[1]], sobDemanda: true });
    else guia.sem();
  };
  window.guiaCasosEticos = guia;
})();
