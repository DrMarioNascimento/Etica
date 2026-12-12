// Revisão das escolhas: rótulos, novas ações com desfechos e correções pontuais dos desfechos anteriores.
// Cada nova ação indica a leitura autoral que serve de referência para as curvas e etiquetas.
const ROTEIROS = {
  empresa: {
    mensagem: [
      ["Responder no grupo com o que já está pronto", "Chegar mais cedo e conferir o credenciamento", "Pedir no grupo que especifiquem a pendência"],
      [
        [1, "Pedir a lista diretamente ao patrocinador", "O patrocinador confirma que a lista só sai às 8h30. Você avisa a equipe e reserva um guichê para essas entradas.", {"equipe": 1}],
        [2, "Mandar à chefia, em privado, a lista de tarefas concluídas e pendentes", "A chefia responde com a prioridade da manhã. O restante da equipe só recebe a atualização na chegada.", {"chefia": 1}],
      ],
    ],
    nome: [
      ["Manter o nome e repartir a seção pelo grupo", "Combinar que ele faça a revisão até as 22h", "Entregar sem o nome e encaminhar a questão à professora"],
      [
        [1, "Pedir que ele faça uma parte menor da seção antes da entrega", "Ele envia os dados que encontrou. Duas pessoas ainda precisam transformar o material em texto.", {"trabalho": -1}],
        [2, "Incluir no arquivo uma nota com a contribuição de cada pessoa", "O grupo entrega no prazo. A professora pede que o colega explique sua participação na aula seguinte.", {"grupo": -1}],
      ],
    ],
    numero: [
      ["Registrar 412 e informar a mudança à equipe", "Registrar cerca de 500 no relatório", "Mostrar o confirmado e a projeção em linhas separadas"],
      [
        [2, "Registrar 412 como parcial e marcar o horário da próxima atualização", "O cliente recebe a parcial e pede o total após a abertura. O bônus fica fora da conversa até a contagem final."],
        [0, "Conferir a origem dos dois números com a equipe antes de enviar", "O relatório sai mais tarde. A equipe descobre que a projeção vinha de um evento anterior.", {"equipe": -1}],
      ],
      ["A equipe recebe a correção antes do envio. Um colega pede que a projeção também conste do relatório.", "", "O cliente pede que o fechamento traga a contagem real em linha separada."],
    ],
    horario: [
      ["Confirmar o turno e pedir ao grupo que feche sua parte", "Pedir à chefia para sair às 22h com cobertura", "Fazer o turno e reservar os intervalos para o estudo e a entrega"],
      [
        [1, "Pedir para assumir a primeira parte da desmontagem em outra função", "A chefia aceita rever as tarefas. Você termina antes, mas perde o intervalo que havia reservado para a entrega.", {"cansaco": 1, "trabalho": -1}],
        [2, "Pedir ao grupo que troque sua tarefa escrita por uma revisão breve", "O grupo aceita a troca e você cumpre o turno. A revisão cabe no intervalo e o estudo fica para a manhã seguinte.", {"grupo": 1, "trabalho": 1, "cansaco": 1}],
      ],
    ],
    troca: [
      ["Assumir o posto de entrada no lugar da colega", "Manter seu posto e ajudar nas duas horas de pico", "Levar a troca para a chefia decidir"],
      [
        [1, "Propor que vocês alternem blocos na entrada", "A colega atende parte do público. Nos horários de troca, vocês precisam repassar as pendências uma à outra.", {"equipe": 1, "cansaco": 1}],
        [2, "Pedir à colega que escolha uma tarefa de entrada para você assumir", "Você fica com o credenciamento das filas maiores. Ela permanece no posto e o trabalho da faculdade fica para depois.", {"trabalho": -1, "equipe": 1}],
      ],
    ],
    verba: [
      ["Retirar a oficina adaptada da proposta", "Repartir o corte entre os itens do orçamento", "Preservar a programação e reduzir horas extras"],
      [
        [1, "Manter a oficina e pedir ao fornecedor uma versão menor do pacote de som", "O fornecedor aceita retirar um equipamento. Uma área do evento fica sem amplificação própria.", {"cliente": -1}],
        [0, "Propor reduzir a duração de duas atividades, incluindo a oficina", "As duas atividades permanecem no programa. Os responsáveis reformulam a programação com menos tempo.", {"evento": -1}],
      ],
    ],
    figurinha: [
      ["Silenciar o grupo e seguir com o seu trabalho", "Pedir no grupo que parem de enviar a figurinha", "Perguntar ao colega em particular como ele está"],
      [
        [1, "Pedir a quem criou a figurinha que a retire", "A pessoa apaga a primeira mensagem. As cópias já reenviadas permanecem no grupo."],
        [2, "Perguntar ao colega se ele quer ajuda para falar com a administração do grupo", "Ele prefere esperar até a aula. Você combina de conversar com ele no intervalo."],
      ],
    ],
    ligacao: [
      ["Avisar que passará na casa da mãe na manhã seguinte", "Pedir à chefia para sair das 18h às 19h30", "Pedir ao primo que acompanhe a consulta e pagar a viagem"],
      [
        [2, "Telefonar à mãe e combinar que o primo a encontre na clínica", "Ela aceita ir por conta própria e encontra o primo na recepção. Você permanece no trabalho.", {"familia": "atendido"}],
        [0, "Perguntar à clínica sobre um novo horário em que possa ir junto", "A clínica oferece uma vaga para a semana seguinte. Sua mãe prefere manter a consulta de hoje e vai sem companhia.", {"familia": "sem resposta"}],
      ],
    ],
    fotos: [
      ["Publicar as fotos selecionadas naquele momento", "Publicar o palco e os planos gerais sem rostos reconhecíveis", "Confirmar autorizações e postar mais tarde"],
      [
        [1, "Publicar agora uma atualização de texto e separar as fotos para depois", "O perfil informa o andamento do evento. O cliente pede as imagens para a publicação de encerramento.", {"cliente": -1}],
        [2, "Usar somente as fotos cujas autorizações já constam na lista", "A postagem sai com menos imagens. Participantes sem autorização ficam fora da seleção.", {"cansaco": 1}],
      ],
    ],
    interprete: [
      ["Informar a chefia naquela hora", "Preparar textos de apoio e contar no fim", "Aguardar se alguém levantar a questão"],
      [
        [0, "Avisar à organização e perguntar à plateia surda que apoio pode ser oferecido agora", "A abertura começa com atraso. Há avisos escritos e uma conversa sobre o restante da programação.", {"evento": -1, "chefia": 1}],
        [1, "Entregar os materiais disponíveis na recepção e propor registrar o ocorrido", "A recepção orienta parte da plateia. O registro fica pronto no encerramento, sem resolver toda a comunicação.", {"equipe": 1}],
      ],
      ["", "Os folhetos chegam antes da próxima fala. Parte da plateia ainda não consegue acompanhar as perguntas ao vivo, e a chefia é informada no encerramento.", ""],
    ],
    negada: [
      ["Ficar na abertura e avisar sua irmã", "Sair para a consulta e retornar ao evento"],
      [
        [0, "Ligar para o primo e pedir que encontre sua mãe na clínica", "O primo chega antes do atendimento e entra com ela. Você permanece no evento.", {"familia": "atendido"}],
        [1, "Pedir à chefia para rever o horário depois da abertura", "A chefia aceita conversar depois. Sua mãe entra na consulta antes disso, e vocês falam após o atendimento.", {"familia": "sem resposta"}],
      ],
    ],
    volta: [
      ["Responder agora e explicar sua parte", "Tentar resolver o que está ao seu alcance", "Silenciar a conversa até amanhã"],
      [
        [0, "Confirmar que recebeu a mensagem e marcar um horário para responder", "A outra pessoa sabe quando esperar um retorno. A questão fica aberta durante a noite.", {"adiou": true}],
        [1, "Encaminhar o assunto a quem participou e pedir que confira a informação", "Você envia o que já conseguiu reunir. O restante depende de uma resposta no dia seguinte."],
      ],
    ],
  },
  escola: {
    vaga: [
      ["Manter a aula e juntar as duas turmas", "Continuar com sua turma e reunir a outra na arquibancada", "Pausar a aula e pedir mais um adulto à coordenação"],
      [
        [2, "Reunir as duas turmas perto da lateral e propor uma atividade sem material", "Enquanto esperam, as turmas ficam juntas e visíveis. A atividade prevista para a quadra precisa ser adiada."],
        [1, "Dividir a quadra em dois espaços e combinar uma pausa para a turma que chegou", "O grupo da arquibancada entra no campo de visão. Você alterna a atenção entre quem está jogando e quem espera."],
      ],
      ["A atividade segue e a quadra fica mais cheia. Você perde de vista parte da turma no fundo da quadra.", "", "A coordenação manda outra pessoa após cinco minutos. A turma só então retoma a atividade."],
    ],
    gol: [
      ["Parar o jogo e pedir que os dois fiquem no banco", "Manter a pausa e deixar que os dois conversem entre si", "Separar os dois, ouvir cada um e propor revezamento"],
      [
        [2, "Encerrar o jogo dessa rodada e ouvir os dois no fim da aula", "O restante da turma passa a outra atividade. Os dois contam suas versões quando o grupo já se dispersou."],
        [0, "Chamar o professor colaborador para ouvir os envolvidos enquanto você reorganiza a turma", "A conversa acontece fora da quadra. O jogo recomeça com uma formação diferente."],
      ],
      ["", "O jogo fica parado. Os dois retomam a discussão antes que você consiga ouvir a versão de cada um.", ""],
    ],
    halter: [
      ["Manter a conversa entre vocês e pedir que evite o encontro", "Levar o que ouviu à coordenação naquele momento", "Explicar o limite do sigilo e convidar o aluno a ir com você"],
      [
        [2, "Perguntar quem o aluno gostaria que estivesse na conversa com a coordenação", "Ele pede a presença de uma pessoa da família. O relato é encaminhado com esse pedido."],
        [1, "Consultar a orientação sobre como acolher o relato e combinar uma nova conversa com o aluno", "A escola indica quem deve receber o relato. O aluno continua na escola enquanto vocês organizam o contato."],
      ],
    ],
    gravacao: [
      ["Gravar o relato enquanto vocês conversam", "Explicar o uso e gravar após as autorizações", "Fazer apenas anotações gerais sobre o tema"],
      [
        [1, "Remarcar a entrevista e enviar o roteiro de gravação para o aluno e os responsáveis", "A entrevista fica para outro dia. O aluno pede para retirar uma pergunta do roteiro."],
        [2, "Conversar hoje e combinar que ele revise um resumo sem identificação", "O aluno corrige um detalhe do resumo. O trabalho segue sem arquivo de áudio."],
      ],
    ],
    quadra: [
      ["Manter a aula e avisar onde fica o buraco", "Trocar a quadra pelo pátio e registrar o problema", "Comunicar a situação aos professores e seguir na quadra"],
      [
        [1, "Pedir à direção outro espaço e começar com uma atividade de organização fora da quadra", "A turma perde parte do horário enquanto aguarda. Outra sala fica disponível para uma atividade adaptada."],
        [0, "Organizar a aula para a metade longe do buraco e retirar as bolas murchas", "O espaço disponível diminui. Você reduz o tamanho dos grupos e deixa parte da turma aguardando."],
      ],
    ],
    verba: [
      ["Reservar a verba para o time dos jogos", "Dividir a verba entre material comum e o time", "Comprar primeiro o material das turmas e adiar o gasto do time"],
      [
        [1, "Levantar o inventário com as turmas e pedir que a direção vote depois", "A votação fica para a semana seguinte. A equipe dos jogos pede uma definição antes da viagem."],
        [2, "Propor que o time use material emprestado e que a verba cubra o básico das turmas", "A escola recebe parte do material emprestado. O time precisa ajustar a preparação até a devolução."],
      ],
    ],
    convocacao: [
      ["Selecionar os doze com melhor desempenho nos treinos", "Sortear entre todos os inscritos", "Anunciar os critérios da equipe e oferecer um jogo local a quem ficar"],
      [
        [1, "Reservar parte das vagas a quem nunca foi e sortear o restante", "Há estreantes no grupo. Alguns alunos com participação frequente ficam de fora."],
        [0, "Fazer um treino de seleção e considerar posição, presença e desempenho", "A lista cobre todas as posições. A turma pede para entender como cada critério foi usado."],
      ],
    ],
    joelho: [
      ["Manter a aluna na escala e conversar com o colega", "Levar o caso aos responsáveis e à coordenação antes do jogo", "Conversar com a aluna sobre a participação dela"],
      [
        [1, "Pedir que a escala seja fechada só depois da avaliação da aluna", "A equipe prepara uma substituição. A aluna fica sabendo do prazo para decidir a escala."],
        [2, "Ouvir a aluna em particular e combinar com ela como chamar a equipe responsável", "Ela relata a dor com mais detalhes. A equipe recebe o caso antes de definir a participação no jogo."],
      ],
      ["A aluna continua na escala e o colega pede uma confirmação antes do jogo.", "", "A aluna diz que quer jogar. A comissão ainda não recebeu notícia da dor."],
    ],
    antecessor: [
      ["Usar o plano sem citar de onde veio", "Usar o plano e creditar quem o escreveu", "Creditar o plano e pedir que comentem o material que está na mesa"],
      [
        [1, "Usar uma parte do plano e registrar quais partes você adaptou", "O material fica disponível com autoria e revisão identificadas. Um colega pede a versão anterior."],
        [2, "Procurar o professor anterior para conversar sobre o plano antes de usá-lo", "Ele esclarece uma atividade que dependia do tamanho da turma. Você adapta a aula seguinte."],
      ],
      ["O plano é usado com a turma. Na reunião seguinte alguém pergunta se foi você quem o elaborou.", "", "A equipe abre a cópia do plano na reunião. Dois professores comentam as atividades antes de retomar a conversa sobre a autoria."],
    ],
    fotos: [
      ["Compartilhar o conjunto de fotos no grupo", "Selecionar as fotos conforme as autorizações", "Adiar o envio do conjunto de imagens"],
      [
        [2, "Enviar uma atualização sem fotos e separar os arquivos para conferir depois", "As famílias recebem o relato do jogo. Uma delas pede que a escola explique como autorizar o envio."],
        [1, "Pedir à escola que faça o compartilhamento pelos canais previstos", "A escola centraliza a seleção. O grupo recebe fotos em outro dia."],
      ],
    ],
  },
  bairro: {
    barulho: [
      ["Começar o treino conforme a chegada das crianças", "Reunir quem chegou e chamar o coordenador e as famílias", "Dispensar o treino e avisar quem já está na entrada"],
      [
        [1, "Pausar a entrada e pedir ao coordenador que organize o próximo aviso", "O treino fica suspenso. As famílias só recebem a confirmação depois que o coordenador assume a comunicação."],
        [2, "Cancelar o treino e combinar a retirada de quem já chegou", "As crianças que estão no projeto aguardam os responsáveis. O espaço permanece sem atividade até a saída."],
      ],
      ["", "", "O treino é cancelado. Parte das famílias ainda não recebeu a informação e algumas crianças aguardam no portão."],
    ],
    piso: [
      ["Manter o treino previsto na quadra", "Separar a área de risco, adaptar o treino e registrar o problema", "Suspender o encontro e liberar a turma"],
      [
        [1, "Solicitar um espaço alternativo antes de iniciar a atividade", "A quadra fica vazia. Parte do grupo espera até a associação confirmar onde o treino pode ocorrer."],
        [2, "Cancelar o treino na quadra e avisar as famílias pelo canal do projeto", "Os responsáveis confirmam o recebimento em horários diferentes. A associação recebe o pedido de revisão do espaço."],
      ],
    ],
    busca: [
      ["Entregar a menina a quem veio ao portão", "Aguardar com a menina e confirmar a retirada por telefone", "Adiar a saída e pedir apoio interno ao projeto"],
      [
        [1, "Consultar a ficha de retirada com o coordenador enquanto a menina aguarda", "O nome informado não aparece na ficha. A saída só é organizada após a confirmação da família."],
        [2, "Pedir que quem veio buscar entre em contato com a família e manter a menina com a equipe", "A ligação é feita do portão. A equipe recebe a confirmação pelo contato já cadastrado."],
      ],
      ["", "", "A menina aguarda com um adulto do projeto. O coordenador recebe o pedido e começa a conferir os contatos da ficha."],
    ],
    cansaco: [
      ["Perguntar ao menino se quer retomar o treino", "Afastá-lo do treino e acionar o responsável pelo atendimento", "Parar o jogo e pedir ao coordenador que assuma a situação"],
      [
        [1, "Interromper a participação dele e pedir a outro adulto que organize a turma", "Um adulto permanece com ele. O coordenador aciona o atendimento previsto enquanto o jogo fica suspenso."],
        [2, "Pausar o treino e repassar à equipe o que o menino sentiu e quando começou", "A equipe recebe o relato e assume a condução. A convocação para o festival fica sem definição."],
      ],
      ["O menino pede para voltar. O jogo permanece parado enquanto você precisa decidir quem assume a situação.", "", "O coordenador assume o contato com a família. A turma só retoma a atividade em outro horário."],
    ],
    torneio: [
      ["Selecionar as dez crianças com melhor desempenho", "Sortear entre as crianças interessadas", "Definir critérios e organizar apoio para o transporte"],
      [
        [1, "Reservar vagas para estreantes e completar com quem já conhece o formato", "A equipe leva crianças com experiências diferentes. Uma família questiona o número reservado a cada grupo."],
        [2, "Propor alternância entre este torneio e o próximo convite", "A primeira lista sai com dez nomes. Alguns responsáveis perguntam se o próximo torneio está confirmado."],
      ],
    ],
    briga: [
      ["Suspender a participação dos dois no projeto", "Interromper a briga e organizar uma conversa com apoio", "Suspender a partida e deixar a conversa sobre a falta para depois"],
      [
        [1, "Separar os dois e organizar a saída com responsáveis diferentes", "Os adolescentes saem em momentos distintos. O projeto ainda precisa decidir como tratar o retorno ao treino."],
        [2, "Pedir ao coordenador que fale com cada um enquanto você fica com o restante da turma", "As versões chegam à equipe por separado. O treino termina sem retomar o jogo."],
      ],
      ["", "", "O jogo não recomeça. Uma das famílias procura a equipe para saber como será a saída dos dois."],
    ],
    favor: [
      ["Reservar a vaga solicitada e aceitar o apoio", "Manter o critério de inscrição e encaminhar o pedido", "Aceitar o material e deixar a vaga em avaliação"],
      [
        [1, "Propor que a doação seja discutida pela associação sem envolver a seleção", "O pedido de vaga sai da conversa sobre doação. A associação ainda precisa decidir se o material será aceito."],
        [2, "Registrar o pedido e pedir que outra pessoa conduza a seleção dessa vaga", "A decisão é tomada sem sua participação direta. O morador pede uma resposta sobre a oferta que fez."],
      ],
    ],
    convite: [
      ["Manter a conversa reservada e pedir que ele adie a decisão", "Encaminhar o relato ao coordenador e à família", "Explicar a situação e convidá-lo a buscar apoio com você"],
      [
        [2, "Perguntar em quem ele confia e combinar com quem falar primeiro", "Ele indica uma pessoa do projeto. A conversa inicial ocorre com essa pessoa e a equipe define como seguir."],
        [1, "Consultar a rede de apoio por meio da coordenação e combinar um retorno com o adolescente", "A coordenação identifica quem pode atendê-lo. Ele volta a conversar antes de decidir sobre o convite."],
      ],
    ],
    imagens: [
      ["Publicar as fotos do treino no perfil do projeto", "Selecionar as fotos autorizadas e evitar rostos e local", "Deixar as fotos fora da publicação do dia"],
      [
        [1, "Publicar só o material e as marcas da quadra sem identificar o lugar", "O perfil recebe um registro visual do treino. Nenhuma criança aparece na publicação."],
        [2, "Compartilhar o álbum apenas por um canal fechado após conferir as autorizações", "As famílias autorizadas recebem as imagens. O perfil público publica só o aviso das próximas atividades."],
      ],
    ],
    plano: [
      ["Apresentar o plano como o que você preparou", "Creditar a colega e descrever as adaptações", "Responder sobre a próxima aula e adiar a conversa de autoria"],
      [
        [1, "Entregar ao coordenador o original e a sua versão lado a lado", "O coordenador identifica o que foi mantido e o que mudou. O plano permanece no arquivo do projeto."],
        [2, "Procurar a colega para combinar como citar e compartilhar o material", "A colega esclarece de onde vieram duas atividades. A autoria passa a constar na próxima versão."],
      ],
    ],
    relato: [
      ["Ouvir o relato e manter a conversa reservada", "Registrar o relato e acionar a rede de proteção com a coordenação", "Ligar para a mãe para lhe relatar o que foi contado"],
      [
        [1, "Acionar a referência de proteção enquanto outro adulto permanece com a turma", "A menina aguarda com você enquanto a referência recebe o relato e assume a orientação."],
        [1, "Pedir à coordenação um espaço reservado e comunicar o relato à pessoa encarregada do encaminhamento", "A conversa sai do espaço coletivo. A equipe encaminha o registro e orienta como manter o contato com a menina."],
      ],
      ["A menina termina o relato e sai com o contato habitual. A equipe do projeto ainda não recebeu a informação.", "", ""],
    ],
  },
  academia: {
    triagem: [
      ["Fazer a avaliação e combinar um primeiro treino", "Completar a triagem e combinar a liberação com a equipe", "Preencher a ficha e seguir com a avaliação"],
      [
        [1, "Receber o aluno hoje para a conversa inicial e deixar o esforço para outra visita", "Ele conhece a academia e marca a avaliação. A matrícula é registrada antes da liberação para treinar."],
        [2, "Pedir ao professor responsável que revise a ficha com você antes de fechar o atendimento", "A equipe identifica perguntas que ficaram em aberto. O aluno sai com uma data para retomar a avaliação."],
      ],
      ["O aluno sai com o treino combinado. A ficha ainda tem perguntas sem resposta.", "", ""],
    ],
    suplemento: [
      ["Responder à pergunta sobre a quantidade a tomar", "Conversar sobre a rotina e deixar a orientação sobre o produto em aberto", "Apontar o limite da sua função e encaminhar a pergunta"],
      [
        [2, "Perguntar se ela quer levar o rótulo e o relato do que sentiu a um atendimento", "Ela guarda a embalagem e anota quando percebeu o sintoma. A pergunta sobre dose fica para a avaliação."],
        [1, "Pedir ao responsável da academia que ajude a encaminhar a dúvida ainda hoje", "A aluna recebe um contato de atendimento. A venda da amiga fica fora da conversa com a equipe."],
      ],
    ],
    ciclo: [
      ["Recusar a indicação e oferecer encaminhamento", "Dizer que você não orienta esse uso e encerrar a conversa", "Responder ao que ele perguntou sobre o uso"],
      [
        [0, "Perguntar se ele aceita conversar com o professor responsável em particular", "Ele aceita a conversa e traz as dúvidas que já tinha anotado. A equipe faz o encaminhamento sem orientar a compra ou o uso."],
        [1, "Entregar um contato de atendimento e combinar de retomar a conversa em outro horário", "Ele leva o contato e volta no dia seguinte com novas perguntas. A decisão sobre procurar atendimento continua com ele."],
      ],
    ],
    espelho: [
      ["Alterar o plano de treino conforme o pedido", "Ouvir o pedido, manter a frequência e oferecer apoio", "Manter o plano e seguir para o atendimento seguinte"],
      [
        [1, "Propor uma revisão do treino com a aluna e o professor responsável", "Ela aceita explicar o que quer mudar. A equipe marca uma conversa antes de decidir sobre a rotina."],
        [2, "Manter o treino de hoje e reservar um horário em particular para conversar", "Ela prefere conversar sem o grupo por perto. O pedido de aumentar a frequência fica em aberto."],
      ],
    ],
    meta: [
      ["Oferecer o pacote de vinte sessões", "Continuar com o plano atual, sem apresentar pacote", "Oferecer a revisão mensal e informar a gerência"],
      [
        [2, "Mostrar o preço da revisão e do pacote e perguntar o que cabe no orçamento dele", "O aluno escolhe a revisão. A venda registrada é menor que a meta solicitada."],
        [1, "Propor à gerência um formato de acompanhamento mensal antes de abordar o aluno", "A gerência pede uma estimativa de adesão. O aluno segue no plano atual até haver uma proposta."],
      ],
      ["O aluno fecha o pacote e pede para dividir o pagamento. A revisão mensal que ele havia pedido fica sem previsão.", "", "A gerência registra uma venda abaixo da meta. O aluno agenda a primeira revisão."],
    ],
    treino: [
      ["Pausar o exercício e conversar com o personal que montou o treino", "Manter a ficha e encaminhar a dúvida ao colega", "Ajustar a carga nesta sessão e deixar a ficha como está"],
      [
        [0, "Chamar o professor responsável para conversar com o aluno e o personal", "A equipe revê a ficha em conjunto. O aluno fica sabendo quem vai orientar a próxima sessão."],
        [2, "Registrar o ocorrido na sessão e pedir que o colega combine a próxima carga com o aluno", "A ficha recebe uma observação. O plano da próxima sessão fica a cargo do profissional que o acompanha."],
      ],
      ["", "O colega recebe a dúvida. O aluno aguarda uma nova orientação antes de retomar o exercício.", ""],
    ],
    bolsa: [
      ["Organizar os pedidos por ordem de chegada", "Classificar por necessidade e divulgar o critério", "Reservar uma vaga ao sobrinho e sortear as outras"],
      [
        [1, "Separar os pedidos por faixas de renda e sortear dentro de cada faixa", "A proposta combina critérios de acesso e sorteio. Dois pedidos ficam pendentes por falta de informação."],
        [0, "Abrir um prazo comum para completar os pedidos antes de usar um critério público", "A lista demora mais a sair. Quem entrou primeiro ganha o mesmo prazo de complementação."],
      ],
    ],
    ficha: [
      ["Pedir a retirada no grupo e avisar o responsável", "Pedir a retirada em conversa privada com o colega", "Reagir à mensagem e deixar a ficha no grupo"],
      [
        [0, "Pedir à administração do grupo que retire a imagem e registre o ocorrido", "A imagem sai do grupo. A equipe verifica com quem deve tratar o caso a seguir."],
        [1, "Procurar o responsável pela avaliação antes de falar no grupo", "Ele conversa com quem fez a postagem. Durante esse intervalo, a imagem continua disponível aos participantes."],
      ],
    ],
    antesdepois: [
      ["Publicar a foto no perfil da academia", "Publicar a imagem com rosto e nome ocultos", "Aguardar uma autorização para uso no perfil"],
      [
        [2, "Usar uma publicação sobre o programa sem a foto da aluna", "A campanha sai no prazo com outra imagem. A solicitação sobre o álbum interno permanece separada."],
        [1, "Pedir à gerência que reagende a campanha e enviar à aluna a proposta de postagem", "A gerência reserva outro dia. A aluna consegue ver exatamente a imagem e a legenda antes de responder."],
      ],
    ],
    registro: [
      ["Manter a divisão de atendimentos da sala", "Levar a situação ao responsável e à coordenação do estágio", "Conversar primeiro com o instrutor sobre a regularização"],
      [
        [1, "Pedir uma verificação da escala e das atribuições com o professor responsável", "A sala reorganiza quem pode montar os planos. A gerência recebe a escala revisada."],
        [2, "Propor ao instrutor e à gerência uma conversa sobre as tarefas que ele pode desempenhar", "O instrutor aceita discutir a função. As fichas individuais em andamento ainda precisam ser redistribuídas."],
      ],
    ],
  },
  pesquisa: {
    termo: [
      ["Começar o teste e tratar do termo no fim", "Apresentar o termo e oferecer uma sessão curta", "Conversar sobre o termo e remarcar o teste"],
      [
        [2, "Usar o horário para tirar dúvidas e deixar o teste para uma nova visita", "O voluntário consegue ler o termo sem usar o tempo de coleta. A sessão entra novamente na agenda."],
        [1, "Explicar quanto tempo o procedimento exige e oferecer ao voluntário os horários disponíveis", "Ele escolhe voltar quando tiver mais tempo. A equipe guarda o horário de hoje sem coleta."],
      ],
    ],
    valor: [
      ["Excluir o participante e refazer a análise", "Manter o conjunto completo e mostrar as duas análises", "Encaminhar a decisão metodológica à doutoranda"],
      [
        [1, "Pedir uma conferência independente dos registros de coleta antes de fechar a análise", "A conferência não encontra erro. O resultado principal é mantido e o prazo de envio é revisto."],
        [2, "Aplicar o critério de exclusão previsto e documentar o que ele permite fazer", "O caso permanece no conjunto. O relatório recebe uma nota sobre o critério e o valor observado."],
      ],
    ],
    autoria: [
      ["Propor usar o registro de contribuições e oferecer agradecimento", "Aceitar a ordem proposta pela orientadora", "Aceitar a ordem e conversar com quem ajudou na revisão"],
      [
        [0, "Pedir uma reunião com quem contribuiu antes de fechar a submissão", "Cada pessoa descreve suas tarefas. A lista de autores fica em aberto até a próxima versão."],
        [2, "Pedir à orientadora que explique a ordem junto com a declaração de contribuições", "Ela devolve a declaração com dúvidas sobre dois nomes. O envio fica adiado enquanto vocês conferem."],
      ],
    ],
    hipotese: [
      ["Reescrever o objetivo com base no resultado que apareceu", "Adiar a redação e discutir se o artigo segue", "Separar no artigo o que foi planejado e o que apareceu"],
      [
        [2, "Elaborar primeiro um relatório do estudo planejado e discutir um texto separado para a nova hipótese", "O resultado principal fica documentado. A equipe decide depois se há material para outro texto."],
        [1, "Comparar a nova proposta com o protocolo e pedir uma decisão na reunião do grupo", "A reunião distingue análise prevista e exploração. A escolha do formato de publicação fica em aberto."],
      ],
    ],
    planilha: [
      ["Enviar a planilha completa pelo grupo", "Compartilhar os campos necessários pelo canal do laboratório", "Manter os dados no computador até esclarecer o acesso"],
      [
        [1, "Preparar uma extração com campos de análise e liberar acesso individual", "A equipe consegue começar a análise. O acesso à planilha com identificação permanece restrito."],
        [2, "Propor que a análise seja feita no espaço de dados já usado pelo laboratório", "A doutoranda precisa agendar acesso. O arquivo original não sai desse espaço."],
      ],
    ],
    saida: [
      ["Explicar o efeito da desistência e pedir que reconsidere", "Oferecer uma pausa caso ele ainda queira decidir", "Confirmar a desistência e avisar a orientadora"],
      [
        [2, "Encerrar a atividade de hoje e perguntar como prefere receber as orientações de saída", "O voluntário escolhe receber as informações por escrito. A equipe registra a retirada."],
        [1, "Confirmar que ele quer parar e combinar, conforme o termo, como tratar os dados já coletados", "O registro distingue os dados existentes das sessões canceladas. A equipe atualiza a planilha separadamente."],
      ],
    ],
    equipamento: [
      ["Reservar todos os horários disponíveis para seu grupo", "Organizar um revezamento por prazo e necessidade", "Negociar horários com um grupo em troca de apoio na análise"],
      [
        [1, "Divulgar a agenda e pedir que cada grupo indique os horários indispensáveis", "Dois conflitos aparecem na mesma manhã. Os outros horários são distribuídos sem negociação adicional."],
        [0, "Reservar os horários já confirmados e devolver à agenda os blocos ainda incertos", "Outro grupo usa a tarde liberada. Seu grupo fica com menos espaço para repetir medidas."],
      ],
    ],
    texto: [
      ["Mostrar as referências problemáticas e propor refazer o trecho com a colega", "Retirar as referências que não conferem e manter o texto", "Manter o trecho e deixar a revisão a cargo da colega"],
      [
        [0, "Bloquear a revisão para envio e dividir a verificação das fontes pelo grupo", "O relatório atrasa. A equipe identifica citações que precisam ser substituídas por fontes que de fato foram lidas."],
        [1, "Isolar o trecho duvidoso como rascunho e redigir com as fontes já conferidas", "A versão final fica mais curta. Parte do texto anterior permanece fora até ser verificada."],
      ],
    ],
    assentimento: [
      ["Aceitar a recusa e deixar disponível uma atividade sem coleta", "Realizar a medida com a autorização dos responsáveis", "Pedir à menina que experimente a medida por um instante"],
      [
        [0, "Encerrar a coleta dela por hoje e perguntar se quer voltar ao grupo ou ficar com os responsáveis", "Ela escolhe voltar à turma. A equipe registra a recusa sem valor de medida."],
        [0, "Interromper a medida e explicar aos responsáveis como a criança participa da decisão", "Os responsáveis recebem a explicação em particular. A coleta segue com outras crianças."],
      ],
      ["", "", "A menina mantém a recusa. Os responsáveis perguntam à equipe se a participação será registrada."],
    ],
    malestar: [
      ["Seguir a coleta e tratar o relato em conversa com a orientadora", "Registrar o que aconteceu e encaminhar pelo fluxo do estudo", "Fazer uma anotação pessoal e pedir que a orientadora decida"],
      [
        [1, "Registrar a ocorrência enquanto outra pessoa do estudo acompanha o voluntário", "O registro fica disponível à equipe responsável. As coletas seguintes são reorganizadas enquanto o caso é revisto."],
        [2, "Levar o caso ao responsável pelo estudo com o horário e o relato do voluntário", "O responsável recebe os fatos antes da sessão seguinte e assume o encaminhamento institucional."],
      ],
    ],
  },
  clube: {
    tornozelo: [
      ["Manter o atleta no aquecimento e observar o que acontece", "Condicionar a participação à avaliação da equipe médica", "Perguntar ao atleta se ele quer manter a participação"],
      [
        [1, "Avisar que a escala fica provisória e encaminhar o atleta à equipe responsável", "A comissão prepara um substituto enquanto aguarda a avaliação. O atleta recebe a definição junto da equipe."],
        [1, "Escutar o relato do atleta e pedir que ele o apresente com você ao departamento médico", "O departamento recebe a versão dele antes da reunião de escala. O técnico precisa preparar duas formações."],
      ],
    ],
    comprimido: [
      ["Autorizar a oferta aos atletas da equipe", "Recusar a oferta na sua função e não interferir na distribuição", "Interromper a entrega e avisar o responsável e o departamento médico"],
      [
        [2, "Pedir que as unidades fiquem separadas até a identificação pelo departamento médico", "A entrega é suspensa. O colega precisa explicar de onde veio o material."],
        [1, "Levar a dúvida primeiro ao responsável da comissão e pedir uma orientação para o vestiário", "A comissão reúne os atletas sem o produto. A origem do comprimido continua em verificação."],
      ],
    ],
    peneira: [
      ["Registrar os tempos medidos e entregar a planilha", "Incluir o nome indicado entre os melhores", "Registrar os dados e levar o critério do último corte à comissão"],
      [
        [2, "Pedir que outra pessoa confira a cronometragem antes de fechar a classificação", "A comissão tem duas leituras dos tempos. A divulgação do corte fica para o fim da tarde."],
        [0, "Separar o registro de desempenho da lista de recomendações", "As duas listas chegam à comissão com finalidades diferentes. O nome indicado continua visível como recomendação."],
      ],
    ],
    extra: [
      ["Negociar com o técnico um ajuste antes de iniciar", "Aplicar o plano da tarde conforme a escala", "Ajustar individualmente o treino de quem relatou dificuldade"],
      [
        [0, "Pedir uma revisão do planejamento com a comissão antes de chamar a turma", "A comissão troca parte do conteúdo da tarde por outra atividade. O treino planejado fica para outro dia."],
        [2, "Iniciar uma conversa com os atletas sobre o jogo da manhã e levar as respostas à comissão", "A comissão recebe relatos diferentes antes de decidir o volume do treino. O começo da sessão atrasa."],
      ],
    ],
    vestiario: [
      ["Manter a rotina do vestiário naquele momento", "Interromper a imitação e conversar com treinador e grupo", "Procurar o goleiro em particular no fim"],
      [
        [1, "Interromper a conversa e pedir que o grupo se reúna em outro espaço", "A imitação para. Ao sair, dois atletas perguntam se vocês vão conversar sobre o ocorrido."],
        [2, "Perguntar em particular ao goleiro com quem ele gostaria de conversar", "Ele indica alguém da comissão. O contato é feito depois, sem expor o pedido ao restante do grupo."],
      ],
    ],
    agrado: [
      ["Aceitar o presente e falar do atleta com o técnico", "Recusar a oferta e apresentar o resultado dos testes", "Recusar a oferta e comunicar o contato à coordenação"],
      [
        [2, "Registrar a oferta e pedir que outra pessoa apresente a avaliação ao técnico", "O documento segue sem a sua apresentação. A coordenação recebe o contexto do contato por outro canal."],
        [1, "Devolver o presente e encaminhar a avaliação pelos canais habituais da equipe", "O técnico recebe a ficha nos mesmos moldes das demais. O empresário pede retorno sobre a devolução."],
      ],
    ],
    reporter: [
      ["Comentar com o repórter o que você sabe da lesão", "Encaminhar o repórter à assessoria", "Adiar a conversa com o repórter"],
      [
        [1, "Perguntar à assessoria se existe uma informação pública autorizada e remeter o pedido", "A assessoria registra a pergunta. A nota só é discutida depois de o atleta falar com a equipe."],
        [2, "Oferecer informação pública sobre o jogo e deixar a situação do atleta para o canal oficial", "O repórter consegue fechar parte da matéria. O pedido de atualização médica segue com a assessoria."],
      ],
      ["", "", "O repórter encerra a conversa por enquanto e procura a assessoria."],
    ],
    cera: [
      ["Transmitir a orientação do técnico aos jogadores", "Manter a conversa no intervalo sem repetir a orientação", "Falar com o jogador sobre o que pode fazer e retomar o assunto depois"],
      [
        [2, "Propor ao técnico um ajuste de ritmo sem simular lesão", "O técnico repete a orientação original, mas considera mudar uma posição. A decisão volta ao grupo no campo."],
        [1, "Perguntar ao técnico como agir quando a arbitragem parar o jogo", "A comissão discute a orientação antes da volta ao campo. Os jogadores ouvem instruções diferentes sobre o ritmo."],
      ],
    ],
    reserva: [
      ["Ouvir o pedido e combinar que a conversa fique entre vocês", "Procurar o técnico e mencionar o relato", "Oferecer um contato com a psicologia e perguntar se ele quer companhia"],
      [
        [2, "Perguntar ao atleta quem ele gostaria de procurar e combinar uma conversa pelo clube", "Ele escolhe um contato da equipe de apoio. Você o acompanha apenas até a recepção, como ele pediu."],
        [0, "Ouvir o atleta hoje e combinar outro horário reservado para retomar o assunto", "Ele confirma a conversa no próximo treino. A situação ainda não chega ao técnico."],
      ],
    ],
    promessa: [
      ["Encaminhar a conversa sobre contrato ao diretor", "Repetir ao pai que está tudo encaminhado", "Pedir que o diretor converse com a família com apoio do clube"],
      [
        [0, "Explicar o que você pode confirmar sobre a temporada e pedir um horário sobre o contrato", "O pai recebe as datas disponíveis. O diretor fica responsável pela definição sobre a próxima temporada."],
        [2, "Propor uma reunião com o atleta, o pai e o diretor antes do fim da temporada", "A família recebe o convite. A comissão precisa combinar quem pode falar sobre alojamento e sobre contrato."],
      ],
    ],
  },
  reabilitacao: {
    afericao: [
      ["Propor à equipe uma sessão reduzida em vez da prevista", "Manter a sessão em espera e levar os valores à equipe", "Cancelar a sessão e combinar o retorno com o paciente"],
      [
        [1, "Pedir à fisioterapeuta que converse com o paciente enquanto você registra os valores", "O paciente explica o que significou vir até o serviço. O exercício fica em espera enquanto a equipe revê a situação."],
        [2, "Pedir que a equipe defina o atendimento de hoje e deixar o novo horário encaminhado", "O serviço organiza a avaliação e a possibilidade de reagendar. O paciente sai sabendo como retomar o programa."],
      ],
      ["A equipe recebe a proposta, mantém o exercício suspenso e abre a avaliação.", "", ""],
    ],
    desconforto: [
      ["Interromper a esteira e chamar a equipe para junto da paciente", "Pausar o exercício e pedir ajuda a quem estiver mais perto", "Interromper o exercício e ouvir a paciente enquanto outra pessoa chama a fisioterapeuta"],
      [
        [0, "Pedir a alguém que receba a equipe responsável e ficar com a paciente", "A equipe localiza a paciente sem precisar procurá-la na sala. O atendimento assume a condução."],
        [2, "Interromper a atividade e informar à fisioterapeuta o sintoma e o momento em que começou", "A fisioterapeuta recebe os fatos do ocorrido e organiza o atendimento. A sessão fica suspensa."],
      ],
      ["", "A pessoa mais próxima chama a equipe. A sessão da paciente permanece parada.", "A fisioterapeuta recebe o relato da paciente e assume a avaliação."],
    ],
    remedio: [
      ["Manter a conversa reservada e pedir que ele fale com quem prescreveu", "Levar a informação à equipe sem combinar antes com o paciente", "Explicar o encaminhamento e oferecer companhia na conversa"],
      [
        [2, "Perguntar o que ele sentiu e combinar como registrar isso antes de falar com a equipe", "Ele aponta o efeito que mais o incomodou. A equipe recebe a informação junto com a dúvida sobre a medicação."],
        [1, "Pedir ao profissional responsável que abra uma conversa privada com o paciente", "O profissional atende em reservado. O paciente pergunta como a informação será usada no programa."],
      ],
      ["O paciente leva a dúvida para depois. Por enquanto, a equipe não recebeu o relato.", "", ""],
    ],
    filho: [
      ["Conversar com o pai sobre o acompanhamento e combinar uma conversa com a equipe", "Atender ao pedido do filho e remeter a pergunta a outro momento", "Responder de imediato ao pai sobre o que sabe do caso"],
      [
        [0, "Perguntar ao pai o que ele quer saber e quem quer presente na conversa", "Ele prefere conversar primeiro a sós. A equipe prepara a devolutiva sem combinar previamente a presença do filho."],
        [2, "Explicar o andamento das sessões e marcar uma conversa específica sobre as dúvidas clínicas", "O paciente recebe as informações do programa. As perguntas sobre o quadro ficam combinadas para o atendimento."],
      ],
    ],
    prontuario: [
      ["Registrar apenas que houve uma pausa na sessão", "Registrar o que observou e pedir ao colega que confira o relato", "Deixar o registro a cargo de quem acompanhou o paciente"],
      [
        [1, "Registrar sua parte e sinalizar quais fatos vieram de relato do colega", "O prontuário distingue quem observou cada fato. A equipe consegue localizar quem estava presente."],
        [2, "Procurar o profissional responsável e pedir que o ocorrido seja documentado ainda no turno", "O responsável confere o episódio com quem acompanhou o paciente antes da troca de equipe."],
      ],
    ],
    alta: [
      ["Aprovar a lista apresentada pela coordenação", "Rever os casos com a equipe e discutir continuidade antes da alta", "Encaminhar a lista à coordenação sem apresentar proposta própria"],
      [
        [1, "Propor que as primeiras altas tenham contato de acompanhamento já agendado", "A equipe confirma menos altas naquela semana. Os pacientes que saem já recebem uma data de contato."],
        [2, "Pedir que a equipe converse com os pacientes da lista antes de fechar as vagas", "O paciente relata a dificuldade para continuar longe do programa. Duas decisões são adiadas para a próxima reunião."],
      ],
    ],
    vaga: [
      ["Propor sorteio entre os dois nomes", "Levar a prioridade clínica para decisão da equipe", "Encaminhar a indicação recebida da diretoria"],
      [
        [1, "Pedir revisão conjunta da fila com critérios documentados antes de chamar alguém", "A equipe confirma a ordem após consultar os registros. A chamada sai no turno seguinte."],
        [0, "Manter a ordem da fila e solicitar avaliação se houver dúvida sobre prioridade", "Os dois nomes permanecem registrados. A vaga aguarda a conclusão da avaliação da equipe."],
      ],
    ],
    ritmo: [
      ["Interromper a fala e ajustar o ritmo ao paciente", "Acompanhar a saída da fila sem comentar o ocorrido", "Conferir com o paciente depois como foi a situação"],
      [
        [0, "Chamar o paciente para conversar em reservado e combinar como quer seguir na fila", "O paciente escolhe esperar em outro lugar. A situação passa a ser tratada longe do restante do grupo."],
        [2, "Pedir que outro membro acompanhe a fila e conversar com o colega em particular", "A fila segue em outro ritmo. Você consegue falar sobre a frase sem repetir o comentário na frente do paciente."],
      ],
      ["", "A fila segue e o paciente mantém o passo acelerado até chegar à sala.", ""],
    ],
    medico: [
      ["Levar a solicitação de início à equipe que está no local", "Manter o exercício em espera e confirmar quem poderá assumir", "Usar a espera para acolhimento e deixar o exercício para depois da confirmação"],
      [
        [1, "Pedir que a coordenação defina a cobertura e comunicar o atraso à turma", "Os pacientes conhecem a previsão. A equipe mantém o exercício suspenso até confirmar a cobertura."],
        [2, "Propor reagendar a sessão e usar a chegada para esclarecer dúvidas do programa", "Parte da turma aceita reagendar. A coordenação explica aos demais quando haverá reposição."],
      ],
      ["A equipe recebe a solicitação e mantém o exercício em espera.", "Você comunica o atraso, e a sessão fica suspensa até a equipe confirmar a cobertura.", "A equipe acolhe os pacientes sem iniciar exercício. O planejamento da sessão é revisto."],
    ],
    emergencia: [
      ["Comunicar o responsável, registrar o ocorrido e pedir conferência", "Pedir à equipe de apoio uma conferência e aguardar o retorno", "Repassar a informação ao setor que cuida do equipamento"],
      [
        [0, "Avisar à equipe antes da sessão e pedir que confirme a disponibilidade de equipamento verificado", "A equipe revê o início da atividade. O equipamento sinalizado é encaminhado para conferência."],
        [1, "Solicitar que a coordenação indique quem vai conferir e a quem cabe liberar o uso", "A coordenação designa um responsável. A equipe recebe a confirmação antes do uso."],
      ],
      ["", "A equipe de apoio leva a questão ao setor responsável. A conferência segue pendente durante a preparação.", "O setor recebe o aviso. A equipe da sessão ainda não sabe quando o retorno virá."],
    ],
  },
  evento: {
    autorizacao: [
      ["Confirmar com os responsáveis e registrar cada resposta", "Embarcar a turma conforme a orientação da direção", "Confirmar a informação com a colega que recebeu o recado"],
      [
        [0, "Adiar a saída enquanto a secretaria confere as autorizações pendentes", "A primeira atividade do festival é perdida. Alguns alunos recebem confirmação a tempo do embarque."],
        [2, "Separar a lista de embarque e propor uma atividade na escola para quem está sem confirmação", "A equipe organiza supervisão para quem fica. A saída ocorre com uma turma menor."],
      ],
    ],
    onibus: [
      ["Levar o problema dos lugares à coordenação e aguardar no embarque", "Solicitar outro veículo ou dividir o transporte em viagens", "Organizar a primeira viagem dentro do limite de lugares com cinto"],
      [
        [1, "Suspender o embarque e avisar ao evento que a turma chegará em outro horário", "O festival muda a ordem de uma prova. A escola aguarda a confirmação do transporte."],
        [2, "Pedir à escola que organize dois grupos acompanhados e informe às famílias os horários", "Os grupos chegam em momentos diferentes. As famílias recebem confirmação de qual viagem cada criança vai usar."],
      ],
      ["A coordenação precisa decidir como reorganizar a saída. A turma permanece no ponto de embarque.", "", "A primeira viagem sai dentro da capacidade do veículo. O outro grupo aguarda com adultos da escola, e a programação do festival muda."],
    ],
    calor: [
      ["Ajustar a participação de quem relatou mal-estar e manter parte da programação", "Interromper as corridas e pedir uma mudança de horário", "Manter o horário das corridas e reorganizar as pausas"],
      [
        [1, "Trocar a corrida por uma atividade em espaço coberto e remarcar a prova", "A corrida fica fora do placar do turno. A turma mantém uma atividade no local coberto."],
        [2, "Pedir à equipe do evento que revise o formato e informe às turmas quais provas podem ocorrer", "Os professores recorrem à organização para reorganizar as chegadas. A programação da tarde é refeita."],
      ],
      ["", "", "A corrida acontece com novas pausas. A equipe encurta duas baterias quando mais alunos pedem água."],
    ],
    times: [
      ["Manter a escolha por capitães naquele momento", "Convidar os dois para uma função de apoio no jogo", "Trocar a escolha pública por sorteio com equilíbrio entre equipes"],
      [
        [2, "Formar os grupos em particular e anunciar só as equipes prontas", "As equipes passam direto ao jogo. Os alunos deixam de assistir à seleção um a um."],
        [1, "Pedir que a turma jogue uma rodada com grupos já definidos e trocar a composição na rodada seguinte", "A primeira rodada começa logo. A turma discute o rodízio antes do segundo jogo."],
      ],
    ],
    serie: [
      ["Manter o resultado publicado e seguir com o evento", "Levar o caso à organização e pedir revisão pelo regulamento", "Pedir ao professor da equipe que procure a coordenação"],
      [
        [1, "Solicitar que o resultado fique provisório até conferir as listas das equipes", "A premiação é adiada. A coordenação verifica a inscrição antes de homologar a prova."],
        [2, "Pedir ao professor que confira a lista com você e decidir como levar a informação à organização", "A lista confirma a série do participante. Os dois precisam decidir quem vai apresentar o caso."],
      ],
    ],
    patrocinador: [
      ["Negociar o apoio às medalhas sem distribuição do produto", "Executar a distribuição acordada com a direção", "Limitar a distribuição a parte da turma"],
      [
        [0, "Pedir que o material permaneça na organização até a escola rever o acordo", "A marca recebe o aviso de suspensão. As medalhas seguem disponíveis enquanto a direção conversa com a marca."],
        [2, "Oferecer ao patrocinador uma menção institucional no lugar do produto entregue aos alunos", "A empresa solicita rever a contrapartida. A direção precisa decidir se a nova proposta será aceita."],
      ],
    ],
    joelho: [
      ["Pausar a prova da aluna e pedir que a equipe assuma o atendimento", "Interromper a participação e acionar atendimento e comunicação com a família", "Pedir ao professor que reorganize a prova enquanto você permanece com a aluna"],
      [
        [1, "Pedir que outro adulto organize a turma enquanto você aciona a equipe do evento", "A prova segue com supervisão e a equipe de atendimento vai até a aluna."],
        [2, "Chamar a equipe do evento e explicar o que aconteceu conforme o relato da aluna", "A equipe registra quando ocorreu a queda. A aluna aguarda a avaliação acompanhada."],
      ],
      ["A aluna fica fora da prova e a equipe assume o atendimento.", "", "O professor reorganiza a prova. A aluna fica acompanhada enquanto a equipe de atendimento é avisada."],
    ],
    placar: [
      ["Corrigir a planilha e encaminhar a nova versão à secretaria", "Manter a classificação anunciada", "Apresentar a conferência à diretora e propor corrigir o resultado"],
      [
        [2, "Pedir uma segunda conferência e avisar que a classificação está em revisão", "A conferência confirma a troca de pontos. A direção precisa definir como comunicar o novo resultado."],
        [0, "Enviar à direção a planilha com o cálculo original e o corrigido lado a lado", "A direção tem o registro dos dois resultados. O troféu continua entregue até haver uma comunicação oficial."],
      ],
    ],
    tio: [
      ["Aguardar com a criança e procurar confirmação com os contatos cadastrados", "Autorizar a saída com base na identificação relatada", "Conferir o documento apresentado antes de decidir sobre a saída"],
      [
        [0, "Pedir que a coordenação receba o adulto e manter a criança com a equipe", "A coordenação conversa com ele em outro espaço. A criança aguarda a verificação com um adulto do evento."],
        [2, "Pedir ao adulto que aguarde enquanto a escola localiza uma autorização válida", "O documento identifica quem veio ao local, mas a lista continua sem autorização para a retirada."],
      ],
      ["", "", "O documento confirma a identidade de quem veio buscar. O nome segue fora da lista de pessoas autorizadas."],
    ],
    relatorio: [
      ["Registrar a queda como ocorrência do evento", "Descrever cada ocorrência, o atendimento e a pendência", "Entregar o relatório com a descrição pedida pela direção"],
      [
        [1, "Pedir que os profissionais presentes confirmem o relato de cada episódio antes do envio", "O relatório sai depois da conferência e distingue como a equipe soube de cada episódio."],
        [0, "Entregar o resumo do evento e anexar os registros das ocorrências separadamente", "A secretaria recebe o panorama da atividade e os relatos específicos em um anexo."],
      ],
    ],
  },
  estagio: {
    presenca: [
      ["Assinar a folha no lugar do colega", "Avisar que não assina e oferecer ajuda quando ele chegar", "Deixar o campo em branco e aguardar o colega"],
      [
        [1, "Pedir que o colega avise diretamente ao supervisor e confirmar que a folha ainda está aberta", "O supervisor registra o horário quando ele chega. O colega precisa explicar o atraso pessoalmente."],
        [2, "Perguntar ao supervisor como registrar quem chega depois e repassar a orientação ao colega", "A folha recebe anotações de horário. O supervisor aplica o mesmo procedimento a outras chegadas."],
      ],
    ],
    favores: [
      ["Fazer as tarefas e guardar um registro do pedido", "Assumir a correção e o diário conforme o pedido", "Oferecer ajuda supervisionada na correção e devolver o diário"],
      [
        [2, "Pedir para conferir com o supervisor quais tarefas fazem parte do plano de estágio", "O supervisor mantém uma parte da solicitação. Vocês reservam uma conversa para organizar as demais tarefas."],
        [0, "Pedir à coordenação do estágio uma orientação antes de aceitar o diário", "A coordenação pede o plano de atividades. A correção das provas fica pendente enquanto o pedido é esclarecido."],
      ],
    ],
    relatorio: [
      ["Descrever os fatos e avisar a direção do conteúdo", "Entregar o relatório sem os pontos solicitados pela direção", "Enviar o relatório completo diretamente à faculdade"],
      [
        [0, "Anexar registros sobre os espaços e pedir um comentário da escola para incluir junto ao relato", "A escola explica quando solicitou o reparo. A faculdade recebe as duas informações."],
        [2, "Consultar quem orienta o estágio e combinar como apresentar os fatos observados", "A faculdade orienta registrar o efeito na aula. O texto final distingue observação e explicação da escola."],
      ],
    ],
    mae: [
      ["Encaminhar a pergunta à professora sem comentar o que viu", "Dizer que a situação merece conversa com a coordenação e encaminhar o assunto", "Relatar à mãe o que você viu no episódio"],
      [
        [1, "Oferecer chamar a coordenação para ouvir a mãe enquanto você avisa a professora", "A mãe é recebida ainda naquele horário. O seu relato fica disponível à equipe da escola."],
        [0, "Marcar com a mãe um horário de conversa com a professora e a coordenação", "A reunião é agendada. A mãe ainda sai sem os detalhes do episódio."],
      ],
    ],
    rede: [
      ["Manter a situação fora da sua conversa de estágio", "Pedir em privado que o colega retire a foto e combinar o que fazer se continuar publicada", "Interagir com a postagem no perfil do colega"],
      [
        [1, "Levar o caso ao supervisor e perguntar qual canal pode solicitar a retirada da imagem", "O supervisor registra o endereço da publicação e aciona a escola. A postagem ainda fica disponível até ser retirada."],
        [0, "Pedir ao colega que retire a postagem e oferecer conversar com o supervisor junto dele", "Ele aceita remover a imagem. A conversa sobre os alunos que viram a publicação fica para o dia seguinte."],
      ],
    ],
    prova: [
      ["Corrigir todas as provas com o gabarito recebido", "Ajustar a nota individual depois da correção", "Comunicar a adaptação ausente e propor refazer a prova"],
      [
        [2, "Aguardar para concluir a nota do aluno e pedir à coordenação que confira a adaptação prevista", "A nota fica em aberto. A coordenação verifica com o professor o que foi combinado."],
        [0, "Registrar a correção como provisória e levar ao professor o que a adaptação mudaria na aplicação", "O professor recebe a correção e precisa definir como registrar uma nova oportunidade antes de fechar as notas."],
      ],
    ],
    atestado: [
      ["Conferir o que o atestado permite e propor conversar com a aluna e a família", "Perguntar à aluna diante da turma sobre o jogo no recreio", "Encaminhar à família a manifestação do professor"],
      [
        [0, "Procurar a aluna em particular e perguntar em que condições ela tem participado", "Ela descreve como foi o recreio. O professor recebe essa informação antes de decidir sobre a aula."],
        [1, "Levar o documento à coordenação para esclarecer a adaptação prevista", "A coordenação confere o documento e combina um retorno. A participação da aluna ainda fica provisória."],
      ],
      ["", "A aluna responde diante da turma que joga por pouco tempo. A conversa sobre a adaptação continua aberta.", "A família recebe o chamado da escola. A decisão sobre a nota ainda depende da conversa."],
    ],
    castigo: [
      ["Deixar a intervenção com o supervisor naquele momento", "Pedir uma conversa em particular e levar o episódio à coordenação", "Interromper o exercício diante da turma"],
      [
        [2, "Pedir que o aluno pare e organizar a turma enquanto chama outro adulto", "O exercício é interrompido. O supervisor e o outro adulto conversam depois sobre o ocorrido."],
        [1, "Pedir ao supervisor uma pausa e perguntar ao aluno em reservado como está", "A turma passa a outra atividade. O relato do aluno orienta o que você leva à coordenação."],
      ],
    ],
    tcc: [
      ["Iniciar apenas as medidas e deixar os questionários para depois", "Começar a coleta após a autorização da diretora", "Aguardar as autorizações da pesquisa e a participação informada"],
      [
        [2, "Preparar apenas o planejamento e testar os instrumentos com dados de exemplo", "O roteiro é revisto sem coletar informações de alunos. A pesquisa continua em preparação."],
        [1, "Pedir orientação sobre quais registros de aula podem ser usados e guardar a proposta para depois", "A orientação diferencia registros de ensino de dados de pesquisa. A coleta não começa naquele dia."],
      ],
    ],
    contato: [
      ["Receber a carta e manter o contato entre vocês pela escola", "Explicar os canais da escola e oferecer acompanhamento com a orientação", "Compartilhar o contato pessoal solicitado pela turma"],
      [
        [1, "Perguntar à aluna se ela gostaria de ir com você conversar com a orientação", "Ela aceita conhecer o serviço antes de decidir o que quer contar. A carta fica com ela."],
        [0, "Combinar com a aluna um horário na escola e perguntar quem ela gostaria que estivesse presente", "A aluna escolhe alguém de sua confiança. O atendimento ainda precisa ser confirmado pela equipe."],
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
  for (const [referencia, t, d, ef = {}] of novas) {
    const { w, cd, cor } = cena.opcoes[referencia];
    opcoes.push({ t, d, w, cd, cor, ef, car: '', referencia });
  }
  return { ...cena, opcoes };
}
