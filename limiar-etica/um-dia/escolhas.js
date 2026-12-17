// Leituras autorais das ações adicionais, aplicadas individualmente.
// O mesmo padrão de ação compartilha pesos. A cena define os valores em jogo.
// Estes parâmetros descrevem uma hipótese de leitura e não avaliam o jogador.
const leituras = {
  dados:      { w: { i: .10, e: .15, r: .75 }, cd:  .45, cor: { C: 2, V: 1 } }, // conferir fontes
  relato:     { w: { i: .15, e: .15, r: .70 }, cd:  .65, cor: { V: 2, I: 1 } }, // dar visibilidade ao registro
  negociar:   { w: { i: .15, e: .30, r: .55 }, cd: -.15, cor: { C: 2, X: 1 } }, // negociar restrições
  dividir:    { w: { i: .20, e: .35, r: .45 }, cd: -.25, cor: { U: 1, V: 1, C: 1 } }, // repartir encargos
  escuta:     { w: { i: .10, e: .55, r: .35 }, cd:  .20, cor: { I: 2, X: 1 } }, // acolher uma perspectiva
  apoio:      { w: { i: .20, e: .45, r: .35 }, cd: -.25, cor: { I: 1, C: 2 } }, // buscar apoio
  ajuste:     { w: { i: .25, e: .20, r: .55 }, cd: -.50, cor: { U: 2, C: 1 } }, // adaptar o plano
  intervir:   { w: { i: .45, e: .25, r: .30 }, cd:  .25, cor: { X: 1, V: 2 } }, // interromper o curso da ação
  proteger:   { w: { i: .30, e: .45, r: .25 }, cd:  .35, cor: { V: 1, I: 2 } }, // resguardar de imediato
  adiar:      { w: { i: .15, e: .25, r: .60 }, cd: -.10, cor: { X: 1, C: 1 } }, // ganhar tempo
  encaminhar: { w: { i: .25, e: .15, r: .60 }, cd:  .50, cor: { X: 1, C: 2 } }, // acionar uma instância
  criterio:   { w: { i: .10, e: .20, r: .70 }, cd:  .75, cor: { V: 2, C: 1 } }, // seguir um critério
  consentir:  { w: { i: .10, e: .40, r: .50 }, cd:  .60, cor: { X: 2, I: 1 } }  // abrir a decisão ao interessado
};

const ROTEIROS = {
  empresa: {
    mensagem: [
      ["Responder no grupo com o que já está pronto", "Chegar mais cedo e conferir o credenciamento", "Pedir no grupo que especifiquem a pendência"],
      [
        [{ leitura: 'dados', p: ['verdade', 'instituicao'], s: [] }, "Pedir a lista ao próprio patrocinador", "O patrocinador confirma que a lista só sai às 8h30. Você avisa a equipe e reserva um guichê para essas entradas.", {"equipe": 1}],
        [{ leitura: 'relato', p: ['verdade', 'profissional'], s: ['colegas'] }, "Enviar à chefia o andamento das tarefas em privado", "A chefia responde com a prioridade da manhã. O restante da equipe só recebe a atualização na chegada.", {"chefia": 1}],
      ],
    ],
    nome: [
      ["Manter o nome e repartir a seção pelo grupo", "Combinar que ele faça a revisão até as 22h", "Entregar sem o nome e encaminhar a questão à professora"],
      [
        [{ leitura: 'negociar', p: ['colegas', 'justica'], s: ['meta'] }, "Pedir ao colega uma parte menor da seção", "Ele envia os dados que encontrou. Duas pessoas ainda precisam transformar o material em texto.", {"trabalho": -1}],
        [{ leitura: 'relato', p: ['verdade', 'justica'], s: ['colegas'] }, "Indicar no arquivo o que cada pessoa fez", "O grupo entrega no prazo. A professora pede que o colega explique sua participação na aula seguinte.", {"grupo": -1}],
      ],
    ],
    numero: [
      ["Registrar 412 e informar a mudança à equipe", "Registrar cerca de 500 no relatório", "Mostrar o confirmado e a projeção em linhas separadas"],
      [
        [{ leitura: 'relato', p: ['verdade', 'profissional'], s: [] }, "Registrar 412 como parcial e prever nova contagem", "O cliente recebe a parcial e pede o total após a abertura. O bônus fica fora da conversa até a contagem final."],
        [{ leitura: 'dados', p: ['verdade'], s: [] }, "Conferir a origem das duas contagens", "O relatório sai mais tarde. A equipe descobre que a projeção vinha de um evento anterior.", {"equipe": -1}],
      ],
      ["A equipe recebe a correção antes do envio. Um colega pede que a projeção também conste do relatório.", "", "O cliente pede que o fechamento traga a contagem real em linha separada."],
    ],
    horario: [
      ["Confirmar o turno e pedir ao grupo que feche sua parte", "Pedir à chefia para sair às 22h com cobertura", "Fazer o turno e reservar os intervalos para o estudo e a entrega"],
      [
        [{ leitura: 'negociar', p: ['meta', 'instituicao'], s: [] }, "Propor a troca de função na desmontagem", "A chefia aceita rever as tarefas. Você termina antes, mas perde o intervalo que havia reservado para a entrega.", {"cansaco": 1, "trabalho": -1}],
        [{ leitura: 'dividir', p: ['meta', 'instituicao'], s: ['colegas'] }, "Trocar a redação pela revisão do trabalho", "O grupo aceita a troca e você cumpre o turno. A revisão cabe no intervalo e o estudo fica para a manhã seguinte.", {"grupo": 1, "trabalho": 1, "cansaco": 1}],
      ],
    ],
    troca: [
      ["Assumir o posto de entrada no lugar da colega", "Manter seu posto e ajudar nas duas horas de pico", "Levar a troca para a chefia decidir"],
      [
        [{ leitura: 'dividir', p: ['colegas', 'meta'], s: [] }, "Alternar a entrada com a colega por turnos", "A colega atende parte do público. Nos horários de troca, vocês precisam repassar as pendências uma à outra.", {"equipe": 1, "cansaco": 1}],
        [{ leitura: 'escuta', p: ['colegas'], s: ['meta'] }, "Deixar a colega escolher a parte que assumo", "Você fica com o credenciamento das filas maiores. Ela permanece no posto e o trabalho da faculdade fica para depois.", {"trabalho": -1, "equipe": 1}],
      ],
    ],
    verba: [
      ["Retirar a oficina adaptada da proposta", "Repartir o corte entre os itens do orçamento", "Preservar a programação e reduzir horas extras"],
      [
        [{ leitura: 'ajuste', p: ['justica', 'verdade'], s: [] }, "Negociar menos som e manter a oficina", "O fornecedor aceita retirar um equipamento. Uma área do evento fica sem amplificação própria.", {"cliente": -1}],
        [{ leitura: 'dividir', p: ['justica', 'instituicao'], s: [] }, "Encurtar duas atividades, entre elas a oficina", "As duas atividades permanecem no programa. Os responsáveis reformulam a programação com menos tempo.", {"evento": -1}],
      ],
    ],
    figurinha: [
      ["Silenciar o grupo e seguir com o seu trabalho", "Pedir no grupo que parem de enviar a figurinha", "Perguntar ao colega em particular como ele está"],
      [
        [{ leitura: 'intervir', p: ['colegas', 'vulneraveis'], s: [] }, "Pedir a quem criou a figurinha que a retire", "A pessoa apaga a primeira mensagem. As cópias já reenviadas permanecem no grupo."],
        [{ leitura: 'escuta', p: ['vulneraveis', 'colegas'], s: [] }, "Oferecer ajuda para falar com a administração", "Ele prefere esperar até a aula. Você combina de conversar com ele no intervalo."],
      ],
    ],
    ligacao: [
      ["Avisar que passará na casa da mãe na manhã seguinte", "Pedir à chefia para sair das 18h às 19h30", "Pedir ao primo que acompanhe a consulta e pagar a viagem"],
      [
        [{ leitura: 'apoio', p: ['familia', 'instituicao'], s: [] }, "Combinar um encontro na clínica com o primo", "Ela aceita ir por conta própria e encontra o primo na recepção. Você permanece no trabalho.", {"familia": "atendido"}],
        [{ leitura: 'negociar', p: ['familia', 'meta'], s: [] }, "Ver com a clínica outro horário para ir junto", "A clínica oferece uma vaga para a semana seguinte. Sua mãe prefere manter a consulta de hoje e vai sem companhia.", {"familia": "sem resposta"}],
      ],
    ],
    fotos: [
      ["Publicar as fotos selecionadas naquele momento", "Publicar o palco e os planos gerais sem rostos reconhecíveis", "Confirmar autorizações e postar mais tarde"],
      [
        [{ leitura: 'ajuste', p: ['vulneraveis'], s: ['instituicao'] }, "Postar um texto agora e rever as fotos depois", "O perfil informa o andamento do evento. O cliente pede as imagens para a publicação de encerramento.", {"cliente": -1}],
        [{ leitura: 'criterio', p: ['vulneraveis', 'profissional'], s: [] }, "Postar as fotos com autorização na lista", "A postagem sai com menos imagens. Participantes sem autorização ficam fora da seleção.", {"cansaco": 1}],
      ],
    ],
    interprete: [
      ["Informar a chefia naquela hora", "Usar textos de apoio e avisar no fim", "Aguardar uma manifestação da plateia"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'profissional'], s: ['instituicao'] }, "Consultar organização e público sobre o apoio", "A abertura começa com atraso. Há avisos escritos e uma conversa sobre o restante da programação.", {"evento": -1, "chefia": 1}],
        [{ leitura: 'ajuste', p: ['vulneraveis', 'instituicao'], s: [] }, "Distribuir material e propor um registro do caso", "A recepção orienta parte da plateia. O registro fica pronto no encerramento, sem resolver toda a comunicação.", {"equipe": 1}],
      ],
      ["", "Os folhetos chegam antes da próxima fala. Parte da plateia ainda não consegue acompanhar as perguntas ao vivo, e a chefia é informada no encerramento.", ""],
    ],
    negada: [
      ["Ficar na abertura e avisar sua irmã", "Sair para a consulta e retornar ao evento"],
      [
        [{ leitura: 'apoio', p: ['familia', 'instituicao'], s: [] }, "Pedir ao primo que vá até a clínica", "O primo chega antes do atendimento e entra com ela. Você permanece no evento.", {"familia": "atendido"}],
        [{ leitura: 'negociar', p: ['instituicao'], s: ['familia'] }, "Rever o horário com a chefia após a abertura", "A chefia aceita conversar depois. Sua mãe entra na consulta antes disso, e vocês falam após o atendimento.", {"familia": "sem resposta"}],
      ],
    ],
    volta: [
      ["Responder agora e explicar sua parte", "Tentar resolver o que está ao seu alcance", "Silenciar a conversa até amanhã"],
      [
        [{ leitura: 'adiar', p: ['meta'], s: [] }, "Marcar uma hora para responder", "A outra pessoa sabe quando esperar um retorno. A questão fica aberta durante a noite.", {"adiou": true}],
        [{ leitura: 'dados', p: ['verdade', 'colegas'], s: [] }, "Pedir a quem estava lá que confira o relato", "Você envia o que já conseguiu reunir. O restante depende de uma resposta no dia seguinte."],
      ],
    ],
  },
  escola: {
    vaga: [
      ["Manter a aula e juntar as duas turmas", "Continuar com sua turma e reunir a outra na arquibancada", "Pausar a aula e pedir mais um adulto à coordenação"],
      [
        [{ leitura: 'ajuste', p: ['vulneraveis', 'justica'], s: [] }, "Reunir as duas turmas para uma atividade na lateral", "Enquanto esperam, as turmas ficam juntas e visíveis. A atividade prevista para a quadra precisa ser adiada."],
        [{ leitura: 'dividir', p: ['vulneraveis', 'justica'], s: [] }, "Dividir a quadra e propor uma pausa a quem chegou", "O grupo da arquibancada entra no campo de visão. Você alterna a atenção entre quem está jogando e quem espera."],
      ],
      ["A atividade segue e a quadra fica mais cheia. Você perde de vista parte da turma no fundo da quadra.", "", "A coordenação manda outra pessoa após cinco minutos. A turma só então retoma a atividade."],
    ],
    gol: [
      ["Parar o jogo e pedir que os dois fiquem no banco", "Manter a pausa e deixar que os dois conversem entre si", "Separar os dois, ouvir cada um e propor revezamento"],
      [
        [{ leitura: 'adiar', p: ['vulneraveis', 'colegas'], s: [] }, "Encerrar a rodada e ouvi-los no fim da aula", "O restante da turma passa a outra atividade. Os dois contam suas versões quando o grupo já se dispersou."],
        [{ leitura: 'apoio', p: ['colegas', 'vulneraveis'], s: [] }, "Pedir ao professor que os ouça e retomar a aula", "A conversa acontece fora da quadra. O jogo recomeça com uma formação diferente."],
      ],
      ["", "O jogo fica parado. Os dois retomam a discussão antes que você consiga ouvir a versão de cada um.", ""],
    ],
    halter: [
      ["Pedir em particular que evite o encontro", "Levar o que ouviu à coordenação naquele momento", "Explicar a quem contaria e convidá-lo a ir junto"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Perguntar quem ele quer na conversa com a coordenação", "Ele pede a presença de uma pessoa da família. O relato é encaminhado com esse pedido."],
        [{ leitura: 'apoio', p: ['vulneraveis', 'profissional'], s: [] }, "Procurar a orientação e marcar um retorno com o aluno", "A escola indica quem deve receber o relato. O aluno continua na escola enquanto vocês organizam o contato."],
      ],
    ],
    gravacao: [
      ["Gravar o relato enquanto vocês conversam", "Explicar o uso e gravar após as autorizações", "Fazer apenas anotações gerais sobre o tema"],
      [
        [{ leitura: 'adiar', p: ['vulneraveis', 'profissional'], s: [] }, "Remarcar e enviar o roteiro ao aluno e à família", "A entrevista fica para outro dia. O aluno pede para retirar uma pergunta do roteiro."],
        [{ leitura: 'negociar', p: ['vulneraveis', 'confianca'], s: [] }, "Fazer hoje um resumo anônimo para ele rever", "O aluno corrige um detalhe do resumo. O trabalho segue sem arquivo de áudio."],
      ],
    ],
    quadra: [
      ["Manter a aula e avisar onde fica o buraco", "Trocar a quadra pelo pátio e registrar o problema", "Comunicar a situação aos professores e seguir na quadra"],
      [
        [{ leitura: 'ajuste', p: ['vulneraveis', 'profissional'], s: [] }, "Pedir outro espaço e começar fora da quadra", "A turma perde parte do horário enquanto aguarda. Outra sala fica disponível para uma atividade adaptada."],
        [{ leitura: 'ajuste', p: ['vulneraveis', 'instituicao'], s: [] }, "Usar a outra metade e tirar as bolas murchas", "O espaço disponível diminui. Você reduz o tamanho dos grupos e deixa parte da turma aguardando."],
      ],
    ],
    verba: [
      ["Reservar a verba para o time dos jogos", "Dividir a verba entre material comum e o time", "Comprar primeiro o material das turmas e adiar o gasto do time"],
      [
        [{ leitura: 'dados', p: ['justica'], s: [] }, "Fazer o inventário com as turmas antes da votação", "A votação fica para a semana seguinte. A equipe dos jogos pede uma definição antes da viagem."],
        [{ leitura: 'negociar', p: ['justica', 'vulneraveis'], s: [] }, "Propor empréstimo ao time e equipar as turmas", "A escola recebe parte do material emprestado. O time precisa ajustar a preparação até a devolução."],
      ],
    ],
    convocacao: [
      ["Selecionar os doze com melhor desempenho nos treinos", "Sortear entre todos os inscritos", "Anunciar a seleção e oferecer outro jogo aos demais"],
      [
        [{ leitura: 'dividir', p: ['justica', 'vulneraveis'], s: [] }, "Reservar vagas para estreantes e sortear as demais", "Há estreantes no grupo. Alguns alunos com participação frequente ficam de fora."],
        [{ leitura: 'criterio', p: ['justica'], s: [] }, "Fazer uma seletiva por posição, presença e desempenho", "A lista cobre todas as posições. A turma pede para entender como cada critério foi usado."],
      ],
    ],
    joelho: [
      ["Manter a aluna na escala e conversar com o colega", "Levar o caso aos responsáveis e à coordenação antes do jogo", "Conversar com a aluna sobre a participação dela"],
      [
        [{ leitura: 'adiar', p: ['vulneraveis', 'profissional'], s: [] }, "Aguardar a avaliação para fechar a escala", "A equipe prepara uma substituição. A aluna fica sabendo do prazo para decidir a escala."],
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Combinar com a aluna como chamar a equipe", "Ela relata a dor com mais detalhes. A equipe recebe o caso antes de definir a participação no jogo."],
      ],
      ["A aluna continua na escala e o colega pede uma confirmação antes do jogo.", "", "A aluna diz que quer jogar. A comissão ainda não recebeu notícia da dor."],
    ],
    antecessor: [
      ["Adotar o plano na versão entregue à turma", "Citar a autoria ao apresentar o plano", "Apresentar o autor e pedir comentários sobre o material"],
      [
        [{ leitura: 'relato', p: ['verdade', 'colegas'], s: [] }, "Usar parte do plano e registrar as adaptações", "O material fica disponível com autoria e revisão identificadas. Um colega pede a versão anterior."],
        [{ leitura: 'escuta', p: ['colegas', 'confianca'], s: [] }, "Conversar com o autor antes de usar o plano", "Ele esclarece uma atividade que dependia do tamanho da turma. Você adapta a aula seguinte."],
      ],
      ["O plano é usado com a turma. Na reunião seguinte alguém pergunta se foi você quem o elaborou.", "", "A equipe abre a cópia do plano na reunião. Dois professores comentam as atividades antes de retomar a conversa sobre a autoria."],
    ],
    fotos: [
      ["Compartilhar o conjunto de fotos no grupo", "Selecionar as fotos conforme as autorizações", "Adiar o envio do conjunto de imagens"],
      [
        [{ leitura: 'adiar', p: ['vulneraveis'], s: [] }, "Enviar só uma mensagem e rever as fotos depois", "As famílias recebem o relato do jogo. Uma delas pede que a escola explique como autorizar o envio."],
        [{ leitura: 'encaminhar', p: ['profissional', 'vulneraveis'], s: [] }, "Pedir que a escola compartilhe as fotos", "A escola centraliza a seleção. O grupo recebe fotos em outro dia."],
      ],
    ],
  },
  bairro: {
    barulho: [
      ["Começar o treino conforme a chegada das crianças", "Reunir quem chegou e chamar o coordenador e as famílias", "Dispensar o treino e avisar quem já está na entrada"],
      [
        [{ leitura: 'intervir', p: ['vulneraveis', 'profissional'], s: [] }, "Pausar a entrada e pedir um aviso à coordenação", "O treino fica suspenso. As famílias só recebem a confirmação depois que o coordenador assume a comunicação."],
        [{ leitura: 'proteger', p: ['vulneraveis'], s: [] }, "Cancelar o treino e combinar a retirada das crianças", "As crianças que estão no projeto aguardam os responsáveis. O espaço permanece sem atividade até a saída."],
      ],
      ["", "", "O treino é cancelado. Parte das famílias ainda não recebeu a informação e algumas crianças aguardam no portão."],
    ],
    piso: [
      ["Manter o treino previsto na quadra", "Separar a área de risco, adaptar o treino e registrar o problema", "Suspender o encontro e liberar a turma"],
      [
        [{ leitura: 'ajuste', p: ['vulneraveis', 'profissional'], s: [] }, "Pedir outro espaço para o treino", "A quadra fica vazia. Parte do grupo espera até a associação confirmar onde o treino pode ocorrer."],
        [{ leitura: 'proteger', p: ['vulneraveis'], s: [] }, "Cancelar o treino e avisar as famílias", "Os responsáveis confirmam o recebimento em horários diferentes. A associação recebe o pedido de revisão do espaço."],
      ],
    ],
    busca: [
      ["Entregar a menina a quem veio ao portão", "Aguardar com a menina e confirmar a retirada por telefone", "Adiar a saída e pedir apoio interno ao projeto"],
      [
        [{ leitura: 'dados', p: ['vulneraveis', 'profissional'], s: [] }, "Conferir a ficha de retirada com a coordenação", "O nome informado não aparece na ficha. A saída só é organizada após a confirmação da família."],
        [{ leitura: 'proteger', p: ['vulneraveis', 'confianca'], s: [] }, "Aguardar com ela enquanto o adulto liga à família", "A ligação é feita do portão. A equipe recebe a confirmação pelo contato já cadastrado."],
      ],
      ["", "", "A menina aguarda com um adulto do projeto. O coordenador recebe o pedido e começa a conferir os contatos da ficha."],
    ],
    cansaco: [
      ["Perguntar ao menino se quer retomar o treino", "Afastá-lo do treino e acionar o responsável pelo atendimento", "Parar o jogo e pedir ao coordenador que assuma a situação"],
      [
        [{ leitura: 'intervir', p: ['vulneraveis'], s: [] }, "Retirá-lo da atividade e delegar a turma", "Um adulto permanece com ele. O coordenador aciona o atendimento previsto enquanto o jogo fica suspenso."],
        [{ leitura: 'relato', p: ['vulneraveis', 'profissional'], s: [] }, "Pausar o treino e relatar os sintomas à equipe", "A equipe recebe o relato e assume a condução. A convocação para o festival fica sem definição."],
      ],
      ["O menino pede para voltar. O jogo permanece parado enquanto você precisa decidir quem assume a situação.", "", "O coordenador assume o contato com a família. A turma só retoma a atividade em outro horário."],
    ],
    torneio: [
      ["Selecionar as dez crianças com melhor desempenho", "Sortear entre as crianças interessadas", "Definir critérios e organizar apoio para o transporte"],
      [
        [{ leitura: 'dividir', p: ['justica', 'vulneraveis'], s: [] }, "Reservar vagas para estreantes e veteranos", "A equipe leva crianças com experiências diferentes. Uma família questiona o número reservado a cada grupo."],
        [{ leitura: 'negociar', p: ['justica'], s: [] }, "Alternar vagas entre este torneio e o próximo", "A primeira lista sai com dez nomes. Alguns responsáveis perguntam se o próximo torneio está confirmado."],
      ],
    ],
    briga: [
      ["Suspender a participação dos dois no projeto", "Interromper a briga e organizar uma conversa com apoio", "Suspender a partida e deixar a conversa sobre a falta para depois"],
      [
        [{ leitura: 'proteger', p: ['vulneraveis'], s: [] }, "Separá-los e combinar saídas com adultos distintos", "Os adolescentes saem em momentos distintos. O projeto ainda precisa decidir como tratar o retorno ao treino."],
        [{ leitura: 'apoio', p: ['vulneraveis', 'colegas'], s: [] }, "Ficar com a turma enquanto o coordenador os ouve", "As versões chegam à equipe por separado. O treino termina sem retomar o jogo."],
      ],
      ["", "", "O jogo não recomeça. Uma das famílias procura a equipe para saber como será a saída dos dois."],
    ],
    favor: [
      ["Reservar a vaga solicitada e aceitar o apoio", "Manter o critério de inscrição e encaminhar o pedido", "Aceitar o material e deixar a vaga em avaliação"],
      [
        [{ leitura: 'negociar', p: ['justica', 'profissional'], s: [] }, "Levar a doação à associação, à parte da seleção", "O pedido de vaga sai da conversa sobre doação. A associação ainda precisa decidir se o material será aceito."],
        [{ leitura: 'relato', p: ['verdade', 'justica'], s: [] }, "Registrar o pedido e passar a vaga a outro avaliador", "A decisão é tomada sem sua participação direta. O morador pede uma resposta sobre a oferta que fez."],
      ],
    ],
    convite: [
      ["Manter a conversa reservada e pedir que ele adie a decisão", "Encaminhar o relato ao coordenador e à família", "Explicar a situação e convidá-lo a buscar apoio com você"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Perguntar a ele com quem prefere falar primeiro", "Ele indica uma pessoa do projeto. A conversa inicial ocorre com essa pessoa e a equipe define como seguir."],
        [{ leitura: 'apoio', p: ['vulneraveis', 'profissional'], s: [] }, "Consultar a rede de apoio e combinar um retorno", "A coordenação identifica quem pode atendê-lo. Ele volta a conversar antes de decidir sobre o convite."],
      ],
    ],
    imagens: [
      ["Publicar as fotos do treino no perfil do projeto", "Usar imagens autorizadas sem rostos ou local", "Deixar as fotos fora da publicação do dia"],
      [
        [{ leitura: 'ajuste', p: ['vulneraveis'], s: [] }, "Publicar só o material, sem identificar o local", "O perfil recebe um registro visual do treino. Nenhuma criança aparece na publicação."],
        [{ leitura: 'criterio', p: ['vulneraveis', 'profissional'], s: [] }, "Conferir autorizações e usar um canal fechado", "As famílias autorizadas recebem as imagens. O perfil público publica só o aviso das próximas atividades."],
      ],
    ],
    plano: [
      ["Apresentar o plano como o que você preparou", "Creditar a colega e descrever as adaptações", "Responder sobre a próxima aula e adiar a conversa de autoria"],
      [
        [{ leitura: 'relato', p: ['verdade', 'colegas'], s: [] }, "Entregar o plano original junto com a adaptação", "O coordenador identifica o que foi mantido e o que mudou. O plano permanece no arquivo do projeto."],
        [{ leitura: 'negociar', p: ['confianca', 'colegas'], s: [] }, "Combinar créditos e uso do plano com a colega", "A colega esclarece de onde vieram duas atividades. A autoria passa a constar na próxima versão."],
      ],
    ],
    relato: [
      ["Ouvir o relato e manter a conversa reservada", "Registrar o relato e acionar a rede de proteção com a coordenação", "Ligar para a mãe para lhe relatar o que foi contado"],
      [
        [{ leitura: 'intervir', p: ['vulneraveis', 'profissional'], s: [] }, "Acionar a proteção e deixar a turma com outro adulto", "A menina aguarda com você enquanto a referência recebe o relato e assume a orientação."],
        [{ leitura: 'encaminhar', p: ['vulneraveis', 'confianca'], s: [] }, "Relatar o caso em local reservado à equipe responsável", "A conversa sai do espaço coletivo. A equipe encaminha o registro e orienta como manter o contato com a menina."],
      ],
      ["A menina termina o relato e sai com o contato habitual. A equipe do projeto ainda não recebeu a informação.", "", ""],
    ],
  },
  academia: {
    triagem: [
      ["Fazer a avaliação e combinar um primeiro treino", "Completar a triagem e combinar a liberação com a equipe", "Preencher a ficha e seguir com a avaliação"],
      [
        [{ leitura: 'adiar', p: ['vulneraveis'], s: [] }, "Fazer só a entrevista e remarcar o esforço", "Ele conhece a academia e marca a avaliação. A matrícula é registrada antes da liberação para treinar."],
        [{ leitura: 'dados', p: ['vulneraveis', 'profissional'], s: [] }, "Rever a ficha com o professor responsável", "A equipe identifica perguntas que ficaram em aberto. O aluno sai com uma data para retomar a avaliação."],
      ],
      ["O aluno sai com o treino combinado. A ficha ainda tem perguntas sem resposta.", "", ""],
    ],
    suplemento: [
      ["Indicar a quantidade pedida pela aluna", "Conversar sobre a rotina e adiar a orientação", "Apontar o limite da sua função e encaminhar a pergunta"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Propor levar o rótulo e o relato a uma consulta", "Ela guarda a embalagem e anota quando percebeu o sintoma. A pergunta sobre dose fica para a avaliação."],
        [{ leitura: 'encaminhar', p: ['vulneraveis', 'profissional'], s: [] }, "Pedir ajuda ao responsável para encaminhar a dúvida", "A aluna recebe um contato de atendimento. A venda da amiga fica fora da conversa com a equipe."],
      ],
    ],
    ciclo: [
      ["Recusar a indicação e oferecer encaminhamento", "Dizer que você não orienta esse uso e encerrar a conversa", "Responder ao que ele perguntou sobre o uso"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Oferecer uma conversa privada com o professor", "Ele aceita a conversa e traz as dúvidas que já tinha anotado. A equipe faz o encaminhamento sem orientar a compra ou o uso."],
        [{ leitura: 'apoio', p: ['vulneraveis', 'profissional'], s: [] }, "Passar um contato e combinar nova conversa", "Ele leva o contato e volta no dia seguinte com novas perguntas. A decisão sobre procurar atendimento continua com ele."],
      ],
    ],
    espelho: [
      ["Alterar o plano de treino conforme o pedido", "Ouvir o pedido, manter a frequência e oferecer apoio", "Manter o plano e seguir para o atendimento seguinte"],
      [
        [{ leitura: 'negociar', p: ['vulneraveis', 'confianca'], s: [] }, "Rever o treino com a aluna e o professor", "Ela aceita explicar o que quer mudar. A equipe marca uma conversa antes de decidir sobre a rotina."],
        [{ leitura: 'adiar', p: ['vulneraveis', 'confianca'], s: [] }, "Manter o plano e reservar uma conversa a sós", "Ela prefere conversar sem o grupo por perto. O pedido de aumentar a frequência fica em aberto."],
      ],
    ],
    meta: [
      ["Oferecer o pacote de vinte sessões", "Continuar com o plano atual, sem apresentar pacote", "Oferecer a revisão mensal e informar a gerência"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'verdade'], s: [] }, "Comparar preços e perguntar pelo orçamento", "O aluno escolhe a revisão. A venda registrada é menor que a meta solicitada."],
        [{ leitura: 'negociar', p: ['justica', 'instituicao'], s: [] }, "Propor à gerência um acompanhamento mensal", "A gerência pede uma estimativa de adesão. O aluno segue no plano atual até haver uma proposta."],
      ],
      ["O aluno fecha o pacote e pede para dividir o pagamento. A revisão mensal que ele havia pedido fica sem previsão.", "", "A gerência registra uma venda abaixo da meta. O aluno agenda a primeira revisão."],
    ],
    treino: [
      ["Pausar o exercício e conversar com o personal que montou o treino", "Manter a ficha e encaminhar a dúvida ao colega", "Ajustar a carga nesta sessão e deixar a ficha como está"],
      [
        [{ leitura: 'apoio', p: ['vulneraveis', 'profissional'], s: [] }, "Chamar o professor para conversar com os dois", "A equipe revê a ficha em conjunto. O aluno fica sabendo quem vai orientar a próxima sessão."],
        [{ leitura: 'relato', p: ['verdade', 'profissional'], s: [] }, "Anotar a ocorrência e pedir que combinem a carga", "A ficha recebe uma observação. O plano da próxima sessão fica a cargo do profissional que o acompanha."],
      ],
      ["", "O colega recebe a dúvida. O aluno aguarda uma nova orientação antes de retomar o exercício.", ""],
    ],
    bolsa: [
      ["Organizar os pedidos por ordem de chegada", "Classificar por necessidade e divulgar o critério", "Reservar uma vaga ao sobrinho e sortear as outras"],
      [
        [{ leitura: 'criterio', p: ['justica'], s: [] }, "Sortear os pedidos por faixas de renda", "A proposta combina critérios de acesso e sorteio. Dois pedidos ficam pendentes por falta de informação."],
        [{ leitura: 'adiar', p: ['justica'], s: [] }, "Dar prazo aos inscritos e divulgar o critério", "A lista demora mais a sair. Quem entrou primeiro ganha o mesmo prazo de complementação."],
      ],
    ],
    ficha: [
      ["Pedir a retirada no grupo e avisar o responsável", "Pedir a retirada em conversa privada com o colega", "Responder à mensagem no próprio grupo"],
      [
        [{ leitura: 'intervir', p: ['vulneraveis', 'profissional'], s: [] }, "Pedir exclusão e registro à administração do grupo", "A imagem sai do grupo. A equipe verifica com quem deve tratar o caso a seguir."],
        [{ leitura: 'encaminhar', p: ['profissional', 'colegas'], s: [] }, "Avisar quem fez a avaliação antes de falar no grupo", "Ele conversa com quem fez a postagem. Durante esse intervalo, a imagem continua disponível aos participantes."],
      ],
    ],
    antesdepois: [
      ["Publicar a foto no perfil da academia", "Publicar a imagem com rosto e nome ocultos", "Aguardar uma autorização para uso no perfil"],
      [
        [{ leitura: 'ajuste', p: ['vulneraveis', 'instituicao'], s: [] }, "Publicar o programa sem a imagem da aluna", "A campanha sai no prazo com outra imagem. A solicitação sobre o álbum interno permanece separada."],
        [{ leitura: 'consentir', p: ['vulneraveis', 'confianca'], s: [] }, "Adiar e enviar a proposta à aluna", "A gerência reserva outro dia. A aluna consegue ver exatamente a imagem e a legenda antes de responder."],
      ],
    ],
    registro: [
      ["Manter a divisão de atendimentos da sala", "Levar a situação ao responsável e à coordenação do estágio", "Conversar primeiro com o instrutor sobre a regularização"],
      [
        [{ leitura: 'dados', p: ['profissional', 'verdade'], s: [] }, "Conferir escala e atribuições com o professor", "A sala reorganiza quem pode montar os planos. A gerência recebe a escala revisada."],
        [{ leitura: 'negociar', p: ['profissional', 'colegas'], s: [] }, "Discutir as tarefas com instrutor e gerência", "O instrutor aceita discutir a função. As fichas individuais em andamento ainda precisam ser redistribuídas."],
      ],
    ],
  },
  pesquisa: {
    termo: [
      ["Começar o teste e tratar do termo no fim", "Apresentar o termo e oferecer uma sessão curta", "Conversar sobre o termo e remarcar o teste"],
      [
        [{ leitura: 'adiar', p: ['vulneraveis', 'confianca'], s: [] }, "Tirar dúvidas hoje e remarcar o teste", "O voluntário consegue ler o termo sem usar o tempo de coleta. A sessão entra novamente na agenda."],
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Explicar a duração e oferecer outros horários", "Ele escolhe voltar quando tiver mais tempo. A equipe guarda o horário de hoje sem coleta."],
      ],
    ],
    valor: [
      ["Excluir o participante e refazer a análise", "Manter o conjunto completo e mostrar as duas análises", "Encaminhar a decisão metodológica à doutoranda"],
      [
        [{ leitura: 'dados', p: ['verdade'], s: [] }, "Pedir uma conferência independente dos registros", "A conferência não encontra erro. O resultado principal é mantido e o prazo de envio é revisto."],
        [{ leitura: 'criterio', p: ['verdade', 'profissional'], s: [] }, "Aplicar e registrar o critério de exclusão previsto", "O caso permanece no conjunto. O relatório recebe uma nota sobre o critério e o valor observado."],
      ],
    ],
    autoria: [
      ["Propor usar o registro de contribuições e oferecer agradecimento", "Aceitar a ordem proposta pela orientadora", "Aceitar a ordem e conversar com quem ajudou na revisão"],
      [
        [{ leitura: 'negociar', p: ['justica', 'colegas'], s: [] }, "Reunir quem contribuiu antes do envio", "Cada pessoa descreve suas tarefas. A lista de autores fica em aberto até a próxima versão."],
        [{ leitura: 'relato', p: ['verdade', 'justica'], s: [] }, "Pedir a ordem e a declaração à orientadora", "Ela devolve a declaração com dúvidas sobre dois nomes. O envio fica adiado enquanto vocês conferem."],
      ],
    ],
    hipotese: [
      ["Reescrever o objetivo com base no resultado que apareceu", "Adiar a redação e discutir se o artigo segue", "Separar no artigo o que foi planejado e o que apareceu"],
      [
        [{ leitura: 'relato', p: ['verdade', 'profissional'], s: [] }, "Separar o relato inicial do artigo sobre a nova hipótese", "O resultado principal fica documentado. A equipe decide depois se há material para outro texto."],
        [{ leitura: 'dados', p: ['verdade'], s: [] }, "Comparar com o protocolo e levar à reunião do grupo", "A reunião distingue análise prevista e exploração. A escolha do formato de publicação fica em aberto."],
      ],
    ],
    planilha: [
      ["Enviar a planilha completa pelo grupo", "Compartilhar os campos necessários pelo canal do laboratório", "Manter os dados no computador até esclarecer o acesso"],
      [
        [{ leitura: 'criterio', p: ['vulneraveis', 'profissional'], s: [] }, "Criar um extrato para análise com acessos individuais", "A equipe consegue começar a análise. O acesso à planilha com identificação permanece restrito."],
        [{ leitura: 'ajuste', p: ['vulneraveis', 'profissional'], s: [] }, "Propor o espaço de análise do laboratório", "A doutoranda precisa agendar acesso. O arquivo original não sai desse espaço."],
      ],
    ],
    saida: [
      ["Explicar o efeito da desistência e pedir que reconsidere", "Oferecer uma pausa caso ele ainda queira decidir", "Confirmar a desistência e avisar a orientadora"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Parar hoje e perguntar como prefere ser orientado", "O voluntário escolhe receber as informações por escrito. A equipe registra a retirada."],
        [{ leitura: 'consentir', p: ['vulneraveis', 'profissional'], s: [] }, "Confirmar a saída e combinar o uso dos dados pelo termo", "O registro distingue os dados existentes das sessões canceladas. A equipe atualiza a planilha separadamente."],
      ],
    ],
    equipamento: [
      ["Reservar todos os horários disponíveis para seu grupo", "Organizar um revezamento por prazo e necessidade", "Negociar horários com um grupo em troca de apoio na análise"],
      [
        [{ leitura: 'negociar', p: ['justica', 'colegas'], s: [] }, "Publicar a agenda e consultar os grupos sobre prioridades", "Dois conflitos aparecem na mesma manhã. Os outros horários são distribuídos sem negociação adicional."],
        [{ leitura: 'ajuste', p: ['justica', 'instituicao'], s: [] }, "Liberar os horários ainda sem confirmação", "Outro grupo usa a tarde liberada. Seu grupo fica com menos espaço para repetir medidas."],
      ],
    ],
    texto: [
      ["Rever as fontes e refazer o trecho com a colega", "Retirar as referências que não conferem e manter o texto", "Manter o trecho e deixar a revisão a cargo da colega"],
      [
        [{ leitura: 'intervir', p: ['verdade', 'profissional'], s: [] }, "Suspender o envio e dividir a conferência das fontes", "O relatório atrasa. A equipe identifica citações que precisam ser substituídas por fontes que de fato foram lidas."],
        [{ leitura: 'ajuste', p: ['verdade'], s: [] }, "Usar as fontes conferidas e reservar o trecho para revisão", "A versão final fica mais curta. Parte do texto anterior permanece fora até ser verificada."],
      ],
    ],
    assentimento: [
      ["Aceitar a recusa e deixar disponível uma atividade sem coleta", "Realizar a medida com a autorização dos responsáveis", "Pedir à menina que experimente a medida por um instante"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Encerrar a participação e perguntar com quem quer ficar", "Ela escolhe voltar à turma. A equipe registra a recusa sem valor de medida."],
        [{ leitura: 'consentir', p: ['vulneraveis', 'profissional'], s: [] }, "Parar e explicar à família a decisão da criança", "Os responsáveis recebem a explicação em particular. A coleta segue com outras crianças."],
      ],
      ["", "", "A menina mantém a recusa. Os responsáveis perguntam à equipe se a participação será registrada."],
    ],
    malestar: [
      ["Seguir a coleta e tratar o relato em conversa com a orientadora", "Registrar o que aconteceu e encaminhar pelo fluxo do estudo", "Fazer uma anotação pessoal e pedir que a orientadora decida"],
      [
        [{ leitura: 'apoio', p: ['vulneraveis', 'profissional'], s: [] }, "Registrar o episódio enquanto a equipe o acompanha", "O registro fica disponível à equipe responsável. As coletas seguintes são reorganizadas enquanto o caso é revisto."],
        [{ leitura: 'relato', p: ['verdade', 'profissional'], s: [] }, "Levar o horário e o relato ao responsável pelo estudo", "O responsável recebe os fatos antes da sessão seguinte e assume o encaminhamento institucional."],
      ],
    ],
  },
  clube: {
    tornozelo: [
      ["Manter o atleta no aquecimento e observar o que acontece", "Condicionar a participação à avaliação da equipe médica", "Perguntar ao atleta se ele quer manter a participação"],
      [
        [{ leitura: 'adiar', p: ['vulneraveis', 'profissional'], s: [] }, "Manter a escala provisória até a avaliação", "A comissão prepara um substituto enquanto aguarda a avaliação. O atleta recebe a definição junto da equipe."],
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Ouvi-lo e propor irem juntos ao departamento médico", "O departamento recebe a versão dele antes da reunião de escala. O técnico precisa preparar duas formações."],
      ],
    ],
    comprimido: [
      ["Autorizar a oferta aos atletas da equipe", "Recusar a minha parte e seguir o treino", "Pausar a entrega e avisar comissão e médicos"],
      [
        [{ leitura: 'proteger', p: ['vulneraveis', 'profissional'], s: [] }, "Separar os comprimidos até a identificação pelo médico", "A entrega é suspensa. O colega precisa explicar de onde veio o material."],
        [{ leitura: 'encaminhar', p: ['vulneraveis', 'profissional'], s: [] }, "Pedir à comissão uma orientação ao vestiário", "A comissão reúne os atletas sem o produto. A origem do comprimido continua em verificação."],
      ],
    ],
    peneira: [
      ["Registrar os tempos medidos e entregar a planilha", "Incluir o nome indicado entre os melhores", "Registrar os dados e levar o critério do último corte à comissão"],
      [
        [{ leitura: 'dados', p: ['justica', 'verdade'], s: [] }, "Pedir nova conferência dos tempos antes do corte", "A comissão tem duas leituras dos tempos. A divulgação do corte fica para o fim da tarde."],
        [{ leitura: 'relato', p: ['verdade', 'justica'], s: [] }, "Separar os tempos da lista de indicações", "As duas listas chegam à comissão com finalidades diferentes. O nome indicado continua visível como recomendação."],
      ],
    ],
    extra: [
      ["Negociar com o técnico um ajuste antes de iniciar", "Aplicar o plano da tarde conforme a escala", "Ajustar individualmente o treino de quem relatou dificuldade"],
      [
        [{ leitura: 'negociar', p: ['profissional', 'vulneraveis'], s: [] }, "Rever o treino com a comissão antes de chamar a turma", "A comissão troca parte do conteúdo da tarde por outra atividade. O treino planejado fica para outro dia."],
        [{ leitura: 'escuta', p: ['vulneraveis', 'colegas'], s: [] }, "Ouvir os atletas e repassar os relatos à comissão", "A comissão recebe relatos diferentes antes de decidir o volume do treino. O começo da sessão atrasa."],
      ],
    ],
    vestiario: [
      ["Manter a rotina do vestiário naquele momento", "Interromper a imitação e conversar com treinador e grupo", "Procurar o goleiro em particular no fim"],
      [
        [{ leitura: 'intervir', p: ['vulneraveis'], s: [] }, "Interromper a conversa e mudar o grupo de lugar", "A imitação para. Ao sair, dois atletas perguntam se vocês vão conversar sobre o ocorrido."],
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Perguntar a sós com quem o goleiro quer conversar", "Ele indica alguém da comissão. O contato é feito depois, sem expor o pedido ao restante do grupo."],
      ],
    ],
    agrado: [
      ["Aceitar o presente e falar do atleta com o técnico", "Recusar a oferta e apresentar o resultado dos testes", "Recusar a oferta e comunicar o contato à coordenação"],
      [
        [{ leitura: 'relato', p: ['justica', 'profissional'], s: [] }, "Registrar a oferta e passar o parecer a outro avaliador", "O documento segue sem a sua apresentação. A coordenação recebe o contexto do contato por outro canal."],
        [{ leitura: 'criterio', p: ['justica', 'profissional'], s: [] }, "Devolver o presente e enviar o parecer pelo canal do clube", "O técnico recebe a ficha nos mesmos moldes das demais. O empresário pede retorno sobre a devolução."],
      ],
    ],
    reporter: [
      ["Comentar com o repórter o que você sabe da lesão", "Encaminhar o repórter à assessoria", "Adiar a conversa com o repórter"],
      [
        [{ leitura: 'dados', p: ['vulneraveis', 'profissional'], s: [] }, "Verificar com a assessoria o que pode ser divulgado", "A assessoria registra a pergunta. A nota só é discutida depois de o atleta falar com a equipe."],
        [{ leitura: 'ajuste', p: ['vulneraveis', 'profissional'], s: [] }, "Comentar o jogo e encaminhar a pergunta ao clube", "O repórter consegue fechar parte da matéria. O pedido de atualização médica segue com a assessoria."],
      ],
      ["", "", "O repórter encerra a conversa por enquanto e procura a assessoria."],
    ],
    cera: [
      ["Transmitir a orientação do técnico aos jogadores", "Falar de outro assunto no intervalo", "Combinar outra jogada e retomar o assunto depois"],
      [
        [{ leitura: 'negociar', p: ['profissional'], s: [] }, "Propor ao técnico outro ritmo de jogo", "O técnico repete a orientação original, mas considera mudar uma posição. A decisão volta ao grupo no campo."],
        [{ leitura: 'dados', p: ['colegas'], s: [] }, "Perguntar o que fazer na próxima parada", "A comissão discute a orientação antes da volta ao campo. Os jogadores ouvem instruções diferentes sobre o ritmo."],
      ],
    ],
    reserva: [
      ["Ouvir o pedido e combinar que a conversa fique entre vocês", "Procurar o técnico e mencionar o relato", "Propor uma ida conjunta à psicologia"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Perguntar a quem recorrer e combinar um encontro no clube", "Ele escolhe um contato da equipe de apoio. Você o acompanha apenas até a recepção, como ele pediu."],
        [{ leitura: 'apoio', p: ['vulneraveis', 'confianca'], s: [] }, "Ouvir o atleta e agendar uma conversa reservada", "Ele confirma a conversa no próximo treino. A situação ainda não chega ao técnico."],
      ],
    ],
    promessa: [
      ["Encaminhar a conversa sobre contrato ao diretor", "Repetir ao pai que está tudo encaminhado", "Pedir que o diretor converse com a família com apoio do clube"],
      [
        [{ leitura: 'relato', p: ['verdade', 'vulneraveis'], s: [] }, "Dar os dados da temporada e marcar a conversa do contrato", "O pai recebe as datas disponíveis. O diretor fica responsável pela definição sobre a próxima temporada."],
        [{ leitura: 'negociar', p: ['vulneraveis', 'confianca'], s: [] }, "Reunir atleta, pai e diretor antes do fim da temporada", "A família recebe o convite. A comissão precisa combinar quem pode falar sobre alojamento e sobre contrato."],
      ],
    ],
  },
  reabilitacao: {
    afericao: [
      ["Propor à equipe uma sessão reduzida em vez da prevista", "Manter a sessão em espera e levar os valores à equipe", "Cancelar a sessão e combinar o retorno com o paciente"],
      [
        [{ leitura: 'apoio', p: ['vulneraveis', 'profissional'], s: [] }, "Pedir à fisioterapeuta que o ouça e registrar os valores", "O paciente explica o que significou vir até o serviço. O exercício fica em espera enquanto a equipe revê a situação."],
        [{ leitura: 'encaminhar', p: ['vulneraveis', 'profissional'], s: [] }, "Consultar a equipe e encaminhar outro horário", "O serviço organiza a avaliação e a possibilidade de reagendar. O paciente sai sabendo como retomar o programa."],
      ],
      ["A equipe recebe a proposta, mantém o exercício suspenso e abre a avaliação.", "", ""],
    ],
    desconforto: [
      ["Interromper a esteira e chamar a equipe para junto da paciente", "Pausar o exercício e pedir ajuda a quem estiver mais perto", "Parar e ouvi-la enquanto chamam a fisioterapeuta"],
      [
        [{ leitura: 'proteger', p: ['vulneraveis'], s: [] }, "Ficar com a paciente e pedir que recebam a equipe", "A equipe localiza a paciente sem precisar procurá-la na sala. O atendimento assume a condução."],
        [{ leitura: 'relato', p: ['vulneraveis', 'profissional'], s: [] }, "Parar e informar à fisioterapeuta o sintoma e o horário", "A fisioterapeuta recebe os fatos do ocorrido e organiza o atendimento. A sessão fica suspensa."],
      ],
      ["", "A pessoa mais próxima chama a equipe. A sessão da paciente permanece parada.", "A fisioterapeuta recebe o relato da paciente e assume a avaliação."],
    ],
    remedio: [
      ["Manter a conversa reservada e pedir que ele fale com quem prescreveu", "Levar a informação à equipe sem combinar antes com o paciente", "Explicar o encaminhamento e oferecer companhia na conversa"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Ouvir o paciente e combinar o registro com ele", "Ele aponta o efeito que mais o incomodou. A equipe recebe a informação junto com a dúvida sobre a medicação."],
        [{ leitura: 'apoio', p: ['vulneraveis', 'confianca'], s: [] }, "Pedir ao profissional uma conversa privada com ele", "O profissional atende em reservado. O paciente pergunta como a informação será usada no programa."],
      ],
      ["O paciente leva a dúvida para depois. Por enquanto, a equipe não recebeu o relato.", "", ""],
    ],
    filho: [
      ["Combinar com o pai uma conversa com a equipe e o filho", "Atender ao pedido do filho e remeter a pergunta a outro momento", "Responder de imediato ao pai sobre o que sabe do caso"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Perguntar ao pai o que quer saber e quem deve participar", "Ele prefere conversar primeiro a sós. A equipe prepara a devolutiva sem combinar previamente a presença do filho."],
        [{ leitura: 'adiar', p: ['vulneraveis', 'confianca'], s: [] }, "Comentar as sessões e marcar uma conversa clínica", "O paciente recebe as informações do programa. As perguntas sobre o quadro ficam combinadas para o atendimento."],
      ],
    ],
    prontuario: [
      ["Registrar apenas que houve uma pausa na sessão", "Registrar o que observou e pedir ao colega que confira o relato", "Deixar o registro a cargo de quem acompanhou o paciente"],
      [
        [{ leitura: 'relato', p: ['verdade', 'profissional'], s: [] }, "Registrar o que vi e distinguir o relato do colega", "O prontuário distingue quem observou cada fato. A equipe consegue localizar quem estava presente."],
        [{ leitura: 'encaminhar', p: ['verdade', 'profissional'], s: [] }, "Acionar o responsável pelo registro neste turno", "O responsável confere o episódio com quem acompanhou o paciente antes da troca de equipe."],
      ],
    ],
    alta: [
      ["Aprovar a lista apresentada pela coordenação", "Rever os casos com a equipe e discutir continuidade antes da alta", "Encaminhar a lista à coordenação sem apresentar proposta própria"],
      [
        [{ leitura: 'ajuste', p: ['vulneraveis', 'profissional'], s: [] }, "Agendar acompanhamento para quem sair primeiro", "A equipe confirma menos altas naquela semana. Os pacientes que saem já recebem uma data de contato."],
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Ouvir os pacientes antes de confirmar a lista", "O paciente relata a dificuldade para continuar longe do programa. Duas decisões são adiadas para a próxima reunião."],
      ],
    ],
    vaga: [
      ["Propor sorteio entre os dois nomes", "Levar a prioridade clínica para decisão da equipe", "Encaminhar a indicação recebida da diretoria"],
      [
        [{ leitura: 'dados', p: ['justica'], s: [] }, "Rever a fila em equipe com os critérios documentados", "A equipe confirma a ordem após consultar os registros. A chamada sai no turno seguinte."],
        [{ leitura: 'criterio', p: ['justica'], s: [] }, "Manter a fila e solicitar avaliação em caso de dúvida", "Os dois nomes permanecem registrados. A vaga aguarda a conclusão da avaliação da equipe."],
      ],
    ],
    ritmo: [
      ["Interromper a fala e ajustar o ritmo ao paciente", "Acompanhar a saída da fila sem comentar o ocorrido", "Conferir com o paciente depois como foi a situação"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Combinar com o paciente a sós como seguir na fila", "O paciente escolhe esperar em outro lugar. A situação passa a ser tratada longe do restante do grupo."],
        [{ leitura: 'intervir', p: ['vulneraveis', 'colegas'], s: [] }, "Passar a fila a outro membro e falar a sós com o colega", "A fila segue em outro ritmo. Você consegue falar sobre a frase sem repetir o comentário na frente do paciente."],
      ],
      ["", "A fila segue e o paciente mantém o passo acelerado até chegar à sala.", ""],
    ],
    medico: [
      ["Levar a solicitação de início à equipe que está no local", "Manter o exercício em espera e confirmar quem poderá assumir", "Acolher o grupo até a confirmação da equipe"],
      [
        [{ leitura: 'encaminhar', p: ['vulneraveis', 'profissional'], s: [] }, "Pedir cobertura à coordenação e informar o atraso", "Os pacientes conhecem a previsão. A equipe mantém o exercício suspenso até confirmar a cobertura."],
        [{ leitura: 'ajuste', p: ['vulneraveis', 'instituicao'], s: [] }, "Reagendar e usar a espera para conversar sobre o programa", "Parte da turma aceita reagendar. A coordenação explica aos demais quando haverá reposição."],
      ],
      ["A equipe recebe a solicitação e mantém o exercício em espera.", "Você comunica o atraso, e a sessão fica suspensa até a equipe confirmar a cobertura.", "A equipe acolhe os pacientes sem iniciar exercício. O planejamento da sessão é revisto."],
    ],
    emergencia: [
      ["Registrar o aviso e pedir a verificação ao responsável", "Pedir à equipe de apoio uma conferência e aguardar o retorno", "Repassar a informação ao setor que cuida do equipamento"],
      [
        [{ leitura: 'proteger', p: ['vulneraveis', 'profissional'], s: [] }, "Pedir confirmação de equipamento verificado antes da sessão", "A equipe revê o início da atividade. O equipamento sinalizado é encaminhado para conferência."],
        [{ leitura: 'dados', p: ['vulneraveis', 'profissional'], s: [] }, "Conferir com a coordenação quem verifica e libera o uso", "A coordenação designa um responsável. A equipe recebe a confirmação antes do uso."],
      ],
      ["", "A equipe de apoio leva a questão ao setor responsável. A conferência segue pendente durante a preparação.", "O setor recebe o aviso. A equipe da sessão ainda não sabe quando o retorno virá."],
    ],
  },
  evento: {
    autorizacao: [
      ["Confirmar com os responsáveis e registrar cada resposta", "Embarcar a turma conforme a orientação da direção", "Confirmar a informação com a colega que recebeu o recado"],
      [
        [{ leitura: 'adiar', p: ['vulneraveis', 'profissional'], s: [] }, "Adiar a saída até a conferência da secretaria", "A primeira atividade do festival é perdida. Alguns alunos recebem confirmação a tempo do embarque."],
        [{ leitura: 'ajuste', p: ['vulneraveis', 'justica'], s: [] }, "Organizar uma atividade local para quem aguarda a confirmação", "A equipe organiza supervisão para quem fica. A saída ocorre com uma turma menor."],
      ],
    ],
    onibus: [
      ["Levar o problema dos lugares à coordenação e aguardar no embarque", "Solicitar outro veículo ou dividir o transporte em viagens", "Organizar a primeira viagem dentro do limite de lugares com cinto"],
      [
        [{ leitura: 'proteger', p: ['vulneraveis'], s: [] }, "Suspender o embarque e informar o novo horário", "O festival muda a ordem de uma prova. A escola aguarda a confirmação do transporte."],
        [{ leitura: 'dividir', p: ['vulneraveis', 'justica'], s: [] }, "Combinar duas saídas acompanhadas com as famílias", "Os grupos chegam em momentos diferentes. As famílias recebem confirmação de qual viagem cada criança vai usar."],
      ],
      ["A coordenação precisa decidir como reorganizar a saída. A turma permanece no ponto de embarque.", "", "A primeira viagem sai dentro da capacidade do veículo. O outro grupo aguarda com adultos da escola, e a programação do festival muda."],
    ],
    calor: [
      ["Parar quem relatou mal-estar e manter as demais corridas", "Interromper as corridas e pedir uma mudança de horário", "Manter o horário das corridas e reorganizar as pausas"],
      [
        [{ leitura: 'ajuste', p: ['vulneraveis'], s: [] }, "Mudar para local coberto e remarcar a prova", "A corrida fica fora do placar do turno. A turma mantém uma atividade no local coberto."],
        [{ leitura: 'encaminhar', p: ['vulneraveis', 'profissional'], s: [] }, "Pedir à equipe a revisão e divulgação das provas do dia", "Os professores recorrem à organização para reorganizar as chegadas. A programação da tarde é refeita."],
      ],
      ["", "", "A corrida acontece com novas pausas. A equipe encurta duas baterias quando mais alunos pedem água."],
    ],
    times: [
      ["Manter a escolha por capitães naquele momento", "Convidar os dois para uma função de apoio no jogo", "Trocar a escolha pública por sorteio com equilíbrio entre equipes"],
      [
        [{ leitura: 'ajuste', p: ['vulneraveis'], s: [] }, "Organizar as equipes em particular e anunciar os grupos", "As equipes passam direto ao jogo. Os alunos deixam de assistir à seleção um a um."],
        [{ leitura: 'dividir', p: ['justica'], s: [] }, "Alternar a composição dos times entre rodadas", "A primeira rodada começa logo. A turma discute o rodízio antes do segundo jogo."],
      ],
    ],
    serie: [
      ["Manter o resultado publicado e seguir com o evento", "Levar o caso à organização e pedir revisão pelo regulamento", "Pedir ao professor da equipe que procure a coordenação"],
      [
        [{ leitura: 'adiar', p: ['justica'], s: [] }, "Manter o resultado provisório até conferir as listas", "A premiação é adiada. A coordenação verifica a inscrição antes de homologar a prova."],
        [{ leitura: 'dados', p: ['verdade', 'justica'], s: [] }, "Rever a lista com o professor e combinar o encaminhamento", "A lista confirma a série do participante. Os dois precisam decidir quem vai apresentar o caso."],
      ],
    ],
    patrocinador: [
      ["Negociar o apoio às medalhas sem distribuição do produto", "Executar a distribuição acordada com a direção", "Limitar a distribuição a parte da turma"],
      [
        [{ leitura: 'adiar', p: ['vulneraveis'], s: [] }, "Guardar o material até a revisão do acordo pela escola", "A marca recebe o aviso de suspensão. As medalhas seguem disponíveis enquanto a direção conversa com a marca."],
        [{ leitura: 'negociar', p: ['vulneraveis', 'instituicao'], s: [] }, "Propor uma menção à marca no lugar da distribuição", "A empresa solicita rever a contrapartida. A direção precisa decidir se a nova proposta será aceita."],
      ],
    ],
    joelho: [
      ["Pausar a prova da aluna e pedir que a equipe assuma o atendimento", "Parar a prova, chamar a equipe e avisar a família", "Ficar com a aluna e delegar a prova ao professor"],
      [
        [{ leitura: 'intervir', p: ['vulneraveis', 'profissional'], s: [] }, "Acionar a equipe e pedir que outro adulto assuma a turma", "A prova segue com supervisão e a equipe de atendimento vai até a aluna."],
        [{ leitura: 'relato', p: ['vulneraveis', 'profissional'], s: [] }, "Chamar a equipe e transmitir o relato da aluna", "A equipe registra quando ocorreu a queda. A aluna aguarda a avaliação acompanhada."],
      ],
      ["A aluna fica fora da prova e a equipe assume o atendimento.", "", "O professor reorganiza a prova. A aluna fica acompanhada enquanto a equipe de atendimento é avisada."],
    ],
    placar: [
      ["Corrigir a planilha e encaminhar a nova versão à secretaria", "Manter a classificação anunciada", "Apresentar a conferência à diretora e propor corrigir o resultado"],
      [
        [{ leitura: 'dados', p: ['verdade', 'justica'], s: [] }, "Pedir nova conferência e avisar que o resultado está em revisão", "A conferência confirma a troca de pontos. A direção precisa definir como comunicar o novo resultado."],
        [{ leitura: 'relato', p: ['verdade'], s: [] }, "Enviar à direção a planilha original junto à corrigida", "A direção tem o registro dos dois resultados. O troféu continua entregue até haver uma comunicação oficial."],
      ],
    ],
    tio: [
      ["Ficar com a criança e ligar para os contatos cadastrados", "Autorizar a saída com base na identificação relatada", "Conferir o documento apresentado antes de decidir sobre a saída"],
      [
        [{ leitura: 'proteger', p: ['vulneraveis'], s: [] }, "Ficar com a criança e chamar a coordenação para atender o adulto", "A coordenação conversa com ele em outro espaço. A criança aguarda a verificação com um adulto do evento."],
        [{ leitura: 'dados', p: ['vulneraveis', 'profissional'], s: [] }, "Pedir que aguarde a conferência da autorização pela escola", "O documento identifica quem veio ao local, mas a lista continua sem autorização para a retirada."],
      ],
      ["", "", "O documento confirma a identidade de quem veio buscar. O nome segue fora da lista de pessoas autorizadas."],
    ],
    relatorio: [
      ["Registrar a queda como ocorrência do evento", "Descrever cada ocorrência, o atendimento e a pendência", "Entregar o relatório com a descrição pedida pela direção"],
      [
        [{ leitura: 'dados', p: ['verdade', 'profissional'], s: [] }, "Conferir os relatos com os presentes antes de enviar", "O relatório sai depois da conferência e distingue como a equipe soube de cada episódio."],
        [{ leitura: 'relato', p: ['verdade', 'profissional'], s: [] }, "Entregar o resumo e anexar os registros das ocorrências", "A secretaria recebe o panorama da atividade e os relatos específicos em um anexo."],
      ],
    ],
  },
  estagio: {
    presenca: [
      ["Assinar a folha no lugar do colega", "Avisar que não assina e oferecer ajuda quando ele chegar", "Deixar o campo em branco e aguardar o colega"],
      [
        [{ leitura: 'apoio', p: ['verdade', 'colegas'], s: [] }, "Pedir ao colega que avise o supervisor enquanto há prazo", "O supervisor registra o horário quando ele chega. O colega precisa explicar o atraso pessoalmente."],
        [{ leitura: 'dados', p: ['verdade', 'profissional'], s: [] }, "Conferir a regra de atraso e repassá-la ao colega", "A folha recebe anotações de horário. O supervisor aplica o mesmo procedimento a outras chegadas."],
      ],
    ],
    favores: [
      ["Fazer as tarefas e guardar um registro do pedido", "Assumir a correção e o diário conforme o pedido", "Oferecer ajuda supervisionada na correção e devolver o diário"],
      [
        [{ leitura: 'dados', p: ['profissional'], s: [] }, "Conferir com o supervisor as tarefas previstas no plano", "O supervisor mantém uma parte da solicitação. Vocês reservam uma conversa para organizar as demais tarefas."],
        [{ leitura: 'encaminhar', p: ['profissional'], s: [] }, "Consultar a coordenação sobre o diário antes de aceitar", "A coordenação pede o plano de atividades. A correção das provas fica pendente enquanto o pedido é esclarecido."],
      ],
    ],
    relatorio: [
      ["Descrever os fatos e avisar a direção do conteúdo", "Entregar o relatório sem os pontos solicitados pela direção", "Enviar o relatório completo diretamente à faculdade"],
      [
        [{ leitura: 'relato', p: ['verdade'], s: [] }, "Anexar os registros e abrir espaço à versão da escola", "A escola explica quando solicitou o reparo. A faculdade recebe as duas informações."],
        [{ leitura: 'negociar', p: ['verdade', 'profissional'], s: [] }, "Combinar com o orientador como apresentar os fatos", "A faculdade orienta registrar o efeito na aula. O texto final distingue observação e explicação da escola."],
      ],
    ],
    mae: [
      ["Encaminhar a pergunta à professora sem comentar o que viu", "Acompanhar a mãe até a coordenação e encaminhar o assunto", "Relatar à mãe o que você viu no episódio"],
      [
        [{ leitura: 'apoio', p: ['vulneraveis', 'confianca'], s: [] }, "Chamar a coordenação e avisar a professora", "A mãe é recebida ainda naquele horário. O seu relato fica disponível à equipe da escola."],
        [{ leitura: 'adiar', p: ['vulneraveis', 'confianca'], s: [] }, "Marcar conversa com a professora e a coordenação", "A reunião é agendada. A mãe ainda sai sem os detalhes do episódio."],
      ],
    ],
    rede: [
      ["Manter a situação fora da sua conversa de estágio", "Pedir a retirada em privado e combinar o próximo passo", "Interagir com a postagem no perfil do colega"],
      [
        [{ leitura: 'encaminhar', p: ['vulneraveis', 'profissional'], s: [] }, "Perguntar ao supervisor onde solicitar a retirada da foto", "O supervisor registra o endereço da publicação e aciona a escola. A postagem ainda fica disponível até ser retirada."],
        [{ leitura: 'apoio', p: ['vulneraveis', 'colegas'], s: [] }, "Pedir a retirada e oferecer uma conversa com o supervisor", "Ele aceita remover a imagem. A conversa sobre os alunos que viram a publicação fica para o dia seguinte."],
      ],
    ],
    prova: [
      ["Corrigir todas as provas com o gabarito recebido", "Ajustar a nota individual depois da correção", "Comunicar a adaptação ausente e propor refazer a prova"],
      [
        [{ leitura: 'adiar', p: ['justica'], s: [] }, "Aguardar a conferência da adaptação antes de dar a nota", "A nota fica em aberto. A coordenação verifica com o professor o que foi combinado."],
        [{ leitura: 'relato', p: ['justica', 'verdade'], s: [] }, "Registrar nota provisória e discutir a adaptação", "O professor recebe a correção e precisa definir como registrar uma nova oportunidade antes de fechar as notas."],
      ],
    ],
    atestado: [
      ["Rever o atestado e propor uma conversa com a aluna e a família", "Perguntar à aluna diante da turma sobre o jogo no recreio", "Encaminhar à família a manifestação do professor"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Conversar em particular com a aluna sobre sua participação", "Ela descreve como foi o recreio. O professor recebe essa informação antes de decidir sobre a aula."],
        [{ leitura: 'dados', p: ['vulneraveis', 'profissional'], s: [] }, "Conferir com a coordenação a adaptação prevista", "A coordenação confere o documento e combina um retorno. A participação da aluna ainda fica provisória."],
      ],
      ["", "A aluna responde diante da turma que joga por pouco tempo. A conversa sobre a adaptação continua aberta.", "A família recebe o chamado da escola. A decisão sobre a nota ainda depende da conversa."],
    ],
    castigo: [
      ["Deixar a intervenção com o supervisor naquele momento", "Pedir uma conversa em particular e levar o episódio à coordenação", "Interromper o exercício diante da turma"],
      [
        [{ leitura: 'intervir', p: ['vulneraveis'], s: [] }, "Parar o exercício e chamar outro adulto", "O exercício é interrompido. O supervisor e o outro adulto conversam depois sobre o ocorrido."],
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Pedir uma pausa e ouvir o aluno em particular", "A turma passa a outra atividade. O relato do aluno orienta o que você leva à coordenação."],
      ],
    ],
    tcc: [
      ["Iniciar apenas as medidas e deixar os questionários para depois", "Começar a coleta após a autorização da diretora", "Aguardar as autorizações da pesquisa e a participação informada"],
      [
        [{ leitura: 'ajuste', p: ['verdade', 'profissional'], s: [] }, "Testar os instrumentos com dados fictícios", "O roteiro é revisto sem coletar informações de alunos. A pesquisa continua em preparação."],
        [{ leitura: 'dados', p: ['vulneraveis', 'profissional'], s: [] }, "Consultar quais registros de aula podem entrar na pesquisa", "A orientação diferencia registros de ensino de dados de pesquisa. A coleta não começa naquele dia."],
      ],
    ],
    contato: [
      ["Receber a carta e manter o contato entre vocês pela escola", "Explicar os canais da escola e oferecer apoio da orientação", "Compartilhar o contato pessoal solicitado pela turma"],
      [
        [{ leitura: 'escuta', p: ['vulneraveis', 'confianca'], s: [] }, "Convidar a aluna para uma conversa com a orientação", "Ela aceita conhecer o serviço antes de decidir o que quer contar. A carta fica com ela."],
        [{ leitura: 'consentir', p: ['vulneraveis', 'confianca'], s: [] }, "Combinar o horário e a presença de alguém da escolha dela", "A aluna escolhe alguém de sua confiança. O atendimento ainda precisa ser confirmado pela equipe."],
      ],
      ["A carta fica com você. A aluna pergunta quando vocês poderão conversar de novo na escola.", "", ""],
    ],
  },
};

export function revisarCena(dia, cena) {
  const [rotulos, novas, desfechos = []] = ROTEIROS[dia][cena.id];
  const opcoes = cena.opcoes.map((opcao, i) => ({
    ...opcao,
    t: rotulos[i],
    d: desfechos[i] || opcao.d,
    car: ''
  }));
  for (const [{ leitura, p, s }, t, d, ef = {}] of novas) {
    const { w, cd, cor } = leituras[leitura];
    opcoes.push({ t, d, w: { ...w }, cd, cor: { ...cor }, ef, car: '', valores: { p, s }, leitura });
  }
  return { ...cena, opcoes };
}
