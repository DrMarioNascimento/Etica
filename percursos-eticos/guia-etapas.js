/* Percursos Éticos — textos da progressão explicativa (uma janela por etapa).
   O motor das janelas está em guia.js (cópia própria desta pasta).
   app.js chama window.guiarPercursos(tela, passo) ao desenhar cada tela. */
(function () {
  'use strict';
  if (!window.GuiaEtico) return;
  var guia = window.GuiaEtico({
    chave: 'percursosEticos.guia.v2',
    cores: {
      fundo: '#ffffff', texto: '#192e40', borda: '#192e40', destaque: '#12656b',
      botao: '#12656b', 'botao-texto': '#ffffff', 'botao-borda': '#0a3d41',
      'fonte-titulo': 'Georgia, serif'
    }
  });

  window.guiarPercursos = function (tela) {
    if (tela !== 'catalogo') { guia.sem(); return; }
    guia.etapa('catalogo', { rotulo:'Como funciona', titulo:'Duas decisões na mesma história', texto:[
      'Escolha uma situação. Você pode consultar as fontes que quiser e decidir quando estiver pronto.',
      'A história segue com um acontecimento novo. A segunda escolha encerra o percurso.',
      'No fim você pode rever a cena em silêncio ou experimentar outro caminho. Não é preciso escrever nem falar em público.'
    ] });
  };
  window.guiaPercursosEticos = guia;
})();
