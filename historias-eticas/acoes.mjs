// Os índices seguem o enredo e a rubrica de cada cena, independentemente da ordem visual.
// A chave indica capítulo e cena a partir de zero. A cena final conduz ao epílogo.
export const roteiro = {
  "antes-do-apito": {
    '0.0': {acoes: ["Conferir a distribuição dos papéis com Lia em particular", "Perguntar na roda por que Lia prefere ficar na mesa", "Manter os postos e ouvir Davi depois do treino"],
            retorno: ["Lia pede que Helena espere a turma sair.", "Lia olha para a prancheta e responde “tanto faz”.", "O treino começa e Lia fica na mesa de pontos."]},
    '0.1': {acoes: ["Seguir a preferência anotada na ficha de Lia", "Ouvir Lia sobre a ficha e anotar sua escolha de hoje", "Descartar a ficha e começar um cadastro novo"],
            retorno: ["A ficha volta à pasta com a anotação anterior.", "Lia fala da aula da ficha e de sua preferência hoje.", "A ficha anterior vai para o lixo."]},
    '1.0': {acoes: ["Garantir a Lia que a conversa ficará entre as duas", "Combinar com Lia, em particular, a quem recorrer", "Reunir a turma para ouvir o que Lia tem a dizer"],
            retorno: ["Lia parece aliviada com a promessa de Helena.", "Lia pede que a conversa com a turma preserve seu nome.", "Lia diz que prefere não falar na frente dos colegas."]},
    '1.1': {acoes: ["Montar um plano e comunicar a decisão a Lia", "Combinar com Lia um apoio por um período de teste", "Orientar Lia a falar com os colegas dos comentários"],
            retorno: ["Helena indica a Lia onde ficar na aula seguinte.", "Lia conta com quem gostaria de jogar.", "Lia adia a conversa e evita entrar no jogo."]},
    '2.0': {acoes: ["Retomar com Lia e a direção o convite para a campanha", "Cancelar a participação de toda a turma na campanha", "Abrir outras inscrições e manter Lia nas aulas"],
            retorno: ["Lia ouve a coordenadora e fica em silêncio.", "A direção pergunta se o vídeo poderia ter outro formato.", "Lia segue na aula e a direção reabre a lista da campanha."]},
    '3.0': {acoes: ["Ordenar os candidatos pelo desempenho atual nas aulas", "Sortear entre os interessados aptos e abrir novas oportunidades", "Discutir com a turma interesse, preparo e participações anteriores"],
            retorno: ["Bruno comemora. Lia lembra que alguns treinam em clubes.", "Bruno pergunta se os treinos vão contar para a seleção.", "Bruno quer saber como o grupo vai considerar o esforço."]},
    '3.1': {acoes: ["Garantir a viagem de toda a turma na edição seguinte", "Retomar o assunto depois da volta dos representantes", "Fixar uma data para rever o plano de uma mostra interna"],
            retorno: ["A turma já faz planos para a próxima viagem.", "O treino recomeça e a pergunta fica para outra data.", "Os estudantes anotam a data da conversa sobre a mostra."]},
    '4.0': {acoes: ["Dedicar as três aulas ao ensaio dos quatro representantes", "Seguir a programação das três aulas prevista antes do convite", "Ensaiar com a turma e reservar um bloco para o quarteto"],
            retorno: ["Os quatro ensaiam enquanto o restante da turma assiste.", "Os representantes pedem um horário de ensaio.", "Os representantes pedem mais tempo de ensaio exclusivo."]},
    '5.0': {acoes: ["Aceitar o plano e compensar a turma na rotina das aulas", "Negociar com a coordenação um período de teste do plano", "Dizer à coordenação que Davi perdeu de vista os alunos"],
            retorno: ["A reunião termina. A turma pergunta quando poderá ensaiar.", "Davi discorda. A coordenação autoriza o teste até sexta.", "Davi pede a palavra para responder à acusação."]},
    '5.1': {acoes: ["Assinar a versão recebida e seguir o acordo verbal na aula", "Suspender a reunião e devolver o documento sem assinatura", "Registrar a divergência e combinar a revisão do texto"],
            retorno: ["Helena assina. O combinado fica fora do documento.", "A reunião termina com o documento na mesa.", "A minuta segue para conferência com o pedido de ajuste."]},
    '6.0': {acoes: ["Manter a base e reforçar as orientações à turma", "Solicitar a inspeção e usar a outra montagem", "Fazer o ajuste da base pessoalmente e seguir o ensaio"],
            retorno: ["A base cede. Bruno sofre uma fratura e vai ao hospital.", "A turma muda a montagem e perde parte do ensaio.", "A base volta a ceder. Lia fratura o punho e vai ao hospital."]},
    '6.1': {acoes: ["Relatar o aviso, o ocorrido e as próximas providências", "Resumir a situação da turma no encerramento da atividade", "Explicar como a atenção dos alunos pesou no episódio"],
            retorno: ["A família recebe a sequência dos fatos desde o aviso.", "A família pergunta o que se sabia antes da aula.", "A família pede informações sobre as condições da base."]},
    '6.2': {acoes: ["Descartar o bilhete ao terminar o registro da aula", "Anexar o bilhete à sequência de providências tomadas", "Arquivar o bilhete à parte, em uma pasta de materiais"],
            retorno: ["O bilhete já não está disponível para consulta.", "O bilhete fica junto do registro da aula.", "O registro da aula e o bilhete ficam em pastas distintas."]},
    '7.0': {acoes: ["Usar os elogios para propor outra edição no mesmo formato", "Encerrar o projeto e liberar o horário para outras atividades", "Reunir os envolvidos e agendar a revisão dos acordos"]},
  },
  "porta-fechada": {
    '0.0': {acoes: ["Manter as vendas abertas até o último dia do estúdio", "Limitar as vendas ao prazo e abrir atendimento", "Informar a data nas consultas sobre o encerramento"],
            retorno: ["A vizinha de Irene paga um semestre adiantado.", "Duas matrículas são canceladas e Irene pede uma reunião.", "Irene ouve a notícia por terceiros e pergunta pela vizinha."]},
    '0.1': {acoes: ["Converter a reserva em matrícula para o semestre inteiro", "Formalizar a reserva à luz da data de encerramento", "Encaminhar a cliente a Otto para resolver o cadastro"],
            retorno: ["A vizinha avisa Irene que conta com o semestre de aulas.", "A vizinha mostra o recibo e confere a data com Cecília.", "A vizinha guarda o recibo e procura Otto."]},
    '1.0': {acoes: ["Entregar a cada participante uma rotina para seguir em casa", "Oferecer atendimento gratuito até todos encontrarem nova vaga", "Acertar com cada pessoa o apoio possível na transição"],
            retorno: ["Irene sai com a ficha e pergunta pelo horário.", "Cecília recebe mais pedidos do que sua agenda comporta.", "Irene prefere dar uma pausa e conhecer as alternativas."]},
    '1.1': {acoes: ["Anunciar a continuidade das atividades para todos os inscritos", "Datar o retorno sobre as vagas ainda em negociação", "Aguardar a confirmação de todas as vagas para enviar o aviso"],
            retorno: ["Duas pessoas interrompem a busca por outro espaço.", "Irene salva o aviso e o grupo envia perguntas.", "Diferentes versões sobre as vagas chegam a Irene."]},
    '2.0': {acoes: ["Deixar cada cliente solicitar sua transferência", "Enviar a lista à outra unidade para organizar as vagas", "Repassar à nova unidade os telefones dos participantes"],
            retorno: ["Três pessoas pedem seus registros para mudar de unidade.", "Irene recebe uma ligação que cita seu histórico.", "A outra unidade telefona aos clientes com uma oferta."]},
    '2.1': {acoes: ["Oferecer o contato da outra unidade a quem tiver interesse", "Distribuir a mensagem da outra unidade no formato recebido", "Inscrever a turma na conversa com a outra unidade"],
            retorno: ["Alguns pedem o contato e Irene prefere pesquisar sozinha.", "Irene pergunta se a transferência já foi decidida.", "Os nomes e telefones aparecem no grupo da outra unidade."]},
    '3.0': {acoes: ["Seguir cobrando e converter os saldos em crédito futuro", "Pausar as cobranças e documentar o acerto dos saldos", "Fechar o aplicativo e encaminhar os clientes a Otto"],
            retorno: ["O débito consome parte da reserva de transporte de Irene.", "O débito fica suspenso. Ainda há saldos anteriores.", "O débito é feito e Irene encontra a porta fechada."]},
    '3.1': {acoes: ["Orientar Irene a ligar na semana seguinte para conferir", "Acertar os valores por telefone durante a própria ligação", "Abrir um protocolo com o extrato e a data de retorno"],
            retorno: ["Irene marca no papel o dia da próxima ligação.", "Otto dá a Irene uma orientação diferente por telefone.", "Irene anota a referência para a próxima consulta."]},
    '3.2': {acoes: ["Separar o canal de pendências da despedida da turma", "Encerrar o grupo de mensagens depois da foto da turma", "Reservar as mensagens do grupo para as homenagens"],
            retorno: ["Irene deixa sua pergunta no canal de atendimento.", "Os clientes tentam localizar Cecília por outros meios.", "Irene apaga o texto que estava escrevendo no grupo."]},
    '4.0': {acoes: ["Negociar um desconto pela retirada da reclamação de Irene", "Orientar os clientes a tratar dos saldos com o sócio", "Rever os extratos com os clientes e registrar os acertos"],
            retorno: ["Irene pede tempo para responder à proposta de desconto.", "Irene procura Otto e ele a encaminha a Cecília.", "Os clientes recebem cópias dos valores acertados."]},
    '4.1': {acoes: ["Solicitar os termos por escrito e oferecer adesão individual", "Registrar adesão inicial de todos com prazo para desistir", "Recomendar à vizinha de Irene que aceite o crédito agora"],
            retorno: ["A vizinha de Irene prefere não aceitar o crédito.", "O parceiro entra em contato com os inscritos.", "A vizinha de Irene aceita o crédito no primeiro contato."]},
    '5.0': {acoes: ["Abrir o novo espaço sob outra marca e identidade visual", "Prever reservas e condições de saída em cada plano", "Retomar o modelo com uma meta maior de matrículas"]},
  },
  "dois-segundos": {
    '0.0': {acoes: ["Aplicar a tabela de tempos às marcas obtidas pela turma", "Arredondar a marca de Áurea e lançar os demais tempos", "Comparar o que a tabela mede com os objetivos das aulas"],
            retorno: ["O boletim provisório de Áurea indica nota insuficiente.", "Áurea passa e outro aluno pede a revisão do próprio tempo.", "Solange encontra outras produções no registro de Áurea."]},
    '1.0': {acoes: ["Avaliar a aprendizagem e o progresso em tarefas equivalentes", "Incluir a prática esportiva fora da escola no cálculo da nota", "Conceder a nota máxima à turma pela conclusão da unidade"],
            retorno: ["A turma recebe a lista de critérios da próxima atividade.", "O treino fora da escola entra no cálculo das notas.", "A turma recebe a pontuação máxima."]},
    '1.1': {acoes: ["Projetar os tempos com os nomes de cada corredor", "Deixar a análise dos resultados a cargo da professora", "Usar exemplos anônimos e revisar cada ficha em particular"],
            retorno: ["Surgem apelidos para os últimos da lista.", "Alguns alunos perguntam se houve favorecimento.", "Áurea recebe a devolutiva em particular."]},
    '1.2': {acoes: ["Atribuir a nota máxima ao maior ganho de tempo na turma", "Avaliar execução e planejamento com critérios comuns", "Testar uma tarefa curta antes de definir seu peso na nota"],
            retorno: ["Um aluno que já corria rápido pergunta como poderá melhorar.", "Dois estudantes apresentam seus planos e correm.", "Solange adia a nota para rever o teste."]},
    '2.0': {acoes: ["Formalizar com a família a dispensa de Áurea da atividade", "Combinar a demonstração com Áurea e sua mãe em particular", "Convidar Áurea a repetir a corrida com toda a turma"],
            retorno: ["Áurea pergunta se ainda poderá fazer a demonstração.", "Áurea propõe apresentar o plano e realizá-lo com supervisão.", "A turma comenta a corrida de Áurea no intervalo."]},
    '2.1': {acoes: ["Explicar a avaliação de hoje e o peso dos registros anteriores", "Centrar a avaliação no empenho durante a próxima atividade", "Confirmar a aprovação de Áurea antes da próxima corrida"],
            retorno: ["Áurea anota duas dúvidas sobre a tarefa.", "Áurea tenta entender como mostrar empenho.", "Áurea pergunta se ainda precisa participar da atividade."]},
    '3.0': {acoes: ["Manter a nota e retomar o caso no próximo trimestre", "Trocar no sistema apenas a nota contestada de Áurea", "Abrir revisão documentada das situações equivalentes"],
            retorno: ["A família organiza o transporte para a recuperação.", "Áurea sai da lista de recuperação. Outros alunos ficam.", "A convocação espera a conferência dos registros."]},
    '3.1': {acoes: ["Aplicar o prazo da reunião de Áurea e manter a nota dele", "Rever os registros dele e de alunos em situação equivalente", "Aplicar ao estudante a mesma nota lançada para Áurea"],
            retorno: ["O aluno compara sua nota com a de Áurea.", "Solange volta a consultar os registros da turma.", "As notas dos dois alunos ficam iguais."]},
    '3.2': {acoes: ["Usar o caso de Áurea com seu nome para explicar a revisão", "Reafirmar que houve um critério comum desde o primeiro dia", "Apresentar o critério e o canal de revisão individual"],
            retorno: ["A família de Áurea recebe perguntas de outros pais.", "As famílias trazem versões anteriores dos critérios.", "O debate da reunião gira em torno da revisão."]},
    '4.0': {acoes: ["Remeter as famílias à nota que consta no sistema", "Ouvir a turma e justificar a revisão de casos equivalentes", "Pedir às famílias reserva sobre as divergências de notas"],
            retorno: ["A família volta à tela de notas da escola.", "As famílias recebem a justificativa da revisão.", "As famílias pedem orientações em conversas privadas."]},
    '4.1': {acoes: ["Orientar a família a seguir a nota que aparece na tela", "Confirmar a presença de Áurea na recuperação agendada", "Conferir a decisão e retificar os avisos à família"],
            retorno: ["A família guarda uma cópia da tela de notas.", "Áurea se organiza para comparecer à recuperação.", "A escola confere os destinatários de cada aviso."]},
    '5.0': {acoes: ["Alinhar os critérios aos objetivos e prever revisão", "Adotar a tabela de tempos como padrão para as turmas", "Renomear o teste como desafio e manter o tempo de corte"]},
  },
  "mensagem-23h": {
    '0.0': {acoes: ["Ouvir Idalina em particular e registrar o relato", "Orientar Idalina a deixar passar a brincadeira de Álvaro", "Chamar Álvaro para conversar com as duas naquele momento"],
            retorno: ["Idalina mostra a sequência completa das mensagens.", "Idalina guarda o celular e diz que talvez tenha exagerado.", "Idalina interrompe a conversa quando Álvaro chega."]},
    '1.0': {acoes: ["Propor uma pausa na participação de Idalina na unidade", "Manter o relato exclusivamente entre Eloá e Idalina", "Acertar com Idalina uma proteção inicial e a quem recorrer"],
            retorno: ["Idalina deixa de comparecer ao atendimento.", "A escala continua com Álvaro no horário de Idalina.", "Outro profissional assume o atendimento de Idalina."]},
    '1.1': {acoes: ["Repassar à colega a conversa completa com Idalina", "Combinar com Idalina o aviso sobre a medida de proteção", "Reservar os detalhes da medida à equipe de apuração"],
            retorno: ["A colega recebe a conversa completa no celular.", "A colega organiza a substituição no horário de Idalina.", "A colega prepara um atendimento conjunto com Álvaro."]},
    '2.0': {acoes: ["Negociar com a chefia a saída de Idalina da unidade", "Documentar a pressão e recorrer ao canal independente", "Colocar as mensagens à disposição de todo o grupo"],
            retorno: ["Idalina recebe a proposta de mudar de unidade.", "O canal independente recebe o registro de Eloá.", "As mensagens circulam fora da unidade."]},
    '2.1': {acoes: ["Antecipar ao colega os próximos passos da apuração", "Informar ao colega que a culpa de Álvaro já foi definida", "Encaminhar o pedido de detalhes ao canal de apuração"],
            retorno: ["Álvaro fica sabendo quem recebeu o relato.", "Álvaro pede uma explicação para a afirmação de Eloá.", "O pedido de Álvaro chega ao canal de apuração."]},
    '3.0': {acoes: ["Contestar a troca e pedir proteção para Idalina por escrito", "Confirmar a nova agenda proposta pelo coordenador", "Combinar com Idalina um treino à parte como cortesia"],
            retorno: ["A mudança fica suspensa. Outro profissional atende Idalina.", "Idalina passa a pagar pelo atendimento em outra unidade.", "O treino acontece fora da agenda oficial da unidade."]},
    '3.1': {acoes: ["Oferecer outro meio de contato para seguir a conversa", "Repetir o convite para uma visita com apoio da equipe", "Registrar a recusa à visita como fim do atendimento"],
            retorno: ["Idalina decide conversar por telefone em outro momento.", "Idalina adia o contato.", "Idalina fica sem notícias do encaminhamento."]},
    '3.2': {acoes: ["Ler na reunião as mensagens que Idalina recebeu", "Usar situações gerais para discutir os procedimentos", "Adiar a conversa sobre proteção até o fim da apuração"],
            retorno: ["Idalina recebe comentários de outras pessoas.", "A equipe recebe as instruções para encaminhar novos relatos.", "A pauta fica para depois da apuração."]},
    '4.0': {acoes: ["Rever com Idalina os efeitos e cobrar retorno do canal", "Convidar Idalina a voltar para demonstrar a solução da unidade", "Retomar o contato com Idalina depois do fim da apuração"],
            retorno: ["A instituição volta a conversar com Idalina sobre o atendimento.", "Idalina recebe o convite para retornar à unidade.", "Idalina aguarda notícias durante a apuração."]},
    '4.1': {acoes: ["Oferecer o canal de relatos à nova participante", "Juntar as pessoas citadas em um grupo de mensagens", "Arquivar o novo relato como parte do caso em andamento"],
            retorno: ["O colega leva a indicação à nova participante.", "Idalina recebe perguntas no celular.", "O colega aguarda orientação sobre o novo relato."]},
    '5.0': {acoes: ["Retomar a gestão das escalas e dos relatos na coordenação", "Promover uma campanha de respeito nas unidades do serviço", "Separar os setores e acompanhar as mudanças de escala"],
            retorno: ["A coordenação volta a centralizar escalas e relatos.", "A unidade inicia a campanha com a estrutura atual.", "As alterações de escala passam por outra equipe."]},
    '5.1': {acoes: ["Aprovar a minuta com a cláusula de proibição de retaliação", "Bloquear alterações de horário mesmo a pedido dos inscritos", "Prever revisão externa das mudanças e registrar sua origem"]},
  },
  "chave-portao": {
    '0.0': {acoes: ["Autorizar a saída com o homem que Pietro reconheceu", "Consultar Pietro sobre a vontade de sair com o visitante", "Acompanhar Pietro e conferir a lista com a família"],
            retorno: ["Uma colega pede uma conferência antes de abrir o portão.", "Pietro olha para o adulto e diz “acho que sim”.", "O visitante reclama da espera enquanto Renê liga."]},
    '0.1': {acoes: ["Aceitar a confirmação de quem ligou e identificou Pietro", "Retornar pelo telefone cadastrado ao lado de Pietro", "Passar o telefone a Pietro para confirmar a saída pela voz"],
            retorno: ["O número que confirmou o pedido foi indicado pelo visitante.", "O visitante se irrita enquanto Renê retorna a ligação.", "Pietro segura o telefone e tenta identificar a voz."]},
    '1.0': {acoes: ["Chamar o plantão e ligar para o segundo contato", "Orientar Pietro a aguardar na calçada perto do portão", "Dispensar o visitante e deixar Pietro esperando na sala"],
            retorno: ["A colega assume a próxima turma e Pietro espera com um adulto.", "Pietro fica na calçada, fora da vista do plantão.", "O visitante vai embora e Pietro aguarda sozinho na sala."]},
    '1.1': {acoes: ["Registrar a passagem do cuidado à colega de plantão", "Confiar Pietro aos estudantes que chegaram para a aula", "Iniciar a aula e deixar Pietro à vista da recepção"],
            retorno: ["A colega confirma que ficará com Pietro.", "Os estudantes vão se dispersando ao começar a aula.", "A recepção acredita que Pietro já saiu."]},
    '2.0': {acoes: ["Lançar o atraso na retirada por parte da mãe de Pietro", "Anotar o pedido, a conferência e quem ficou com Pietro", "Registrar o pedido de saída como tentativa de sequestro"],
            retorno: ["O turno seguinte recebe a informação sobre o atraso.", "A coordenação pede detalhes sobre a troca de turmas.", "A palavra “sequestro” aparece no registro da oficina."]},
    '2.1': {acoes: ["A intenção atribuída ao visitante pela sua aparência", "A hora de saída da criança e o nome de quem a recebeu", "Os pedidos, as verificações e as dúvidas pendentes"],
            retorno: ["O relatório inclui a impressão da equipe sobre o visitante.", "A tentativa de retirada não consta na ficha do plantão.", "O plantão recebe a lista de verificações em aberto."]},
    '3.0': {acoes: ["Confiar a saída ao adulto conhecido pela criança", "Liberar a saída com a adolescente que veio buscá-lo", "Conferir a entrega pelo plantão e registrar a saída"],
            retorno: ["A família localiza Pietro em outro endereço depois de uma busca.", "A família precisa procurar Pietro após a saída com a adolescente.", "O plantão confirma quem veio buscar Pietro antes da entrega."]},
    '3.1': {acoes: ["Explicar que o reconhecimento dele confundiu a equipe", "Dizer que ajudou e que a conferência cabe aos adultos", "Dizer que os adultos vão conversar entre si sobre isso"],
            retorno: ["Pietro se cala depois de ouvir Renê.", "Pietro pergunta quem avisará a mãe na próxima vez.", "Em casa Pietro repete a pergunta à mãe."]},
    '3.2': {acoes: ["Explicar a rotina e atender as famílias em particular", "Apresentar a lista de nomes e o histórico das ligações", "Informar que a saída transcorreu dentro da rotina"],
            retorno: ["As famílias recebem a orientação da oficina.", "Os nomes circulam entre as famílias.", "Quem estava no portão pergunta pelo tempo de espera."]},
    '4.0': {acoes: ["Encerrar a apuração com a confirmação de onde Pietro está", "Explicar à família o papel de Pietro na identificação", "Rever a saída com a família e pactuar o acompanhamento"],
            retorno: ["Pietro prefere faltar à próxima oficina.", "Pietro fica calado quando voltam a perguntar.", "A equipe revê a rotina de saída com Brígida."]},
    '5.0': {acoes: ["Instituir uma folha de assinaturas para quem vier buscar", "Treinar o plantão e manter os contatos atualizados", "Priorizar na saída as pessoas já conhecidas da equipe"]},
  },
  "trilha-casa": {
    '0.0': {acoes: ["Usar o traçado disponível no aplicativo de mapas", "Conferir na região os acessos e a rotina dos moradores", "Pedir aos atletas que avaliem o interesse pelo trecho"],
            retorno: ["Os moradores ficam sabendo da prova pelo anúncio.", "Alzira mostra a Rômulo o acesso à casa e o horário da entrega.", "Os atletas indicam o trecho que preferem percorrer."]},
    '1.0': {acoes: ["Manter o bloqueio aprovado na consulta aos inscritos", "Oferecer entradas de cortesia em lugar da reunião local", "Comparar rotas e horários com as famílias do trecho"],
            retorno: ["Alzira recebe o aviso sobre o fechamento da passagem.", "O ingresso chega e Alzira volta a perguntar pela entrega.", "Surge uma alternativa mais longa para o percurso."]},
    '1.1': {acoes: ["Deixar a passagem por conta dele e dos atletas no dia", "Manter o trajeto para o conjunto das casas do bairro", "Conferir a entrega e reservar um horário de passagem"],
            retorno: ["O morador se prepara para conversar com os corredores.", "A entrega fica fora da ata da reunião.", "O acesso do veículo entra no planejamento."]},
    '2.0': {acoes: ["Declarar o incentivo e registrar as rotas em avaliação", "Aceitar a bonificação ligada à receita do evento local", "Atribuir a mudança publicamente à oposição de Alzira"],
            retorno: ["A bonificação aparece no registro da reunião.", "Rômulo passa a defender o percurso vinculado ao bônus.", "Os inscritos recebem uma mensagem que cita Alzira."]},
    '2.1': {acoes: ["Comunicar o novo percurso ao confirmar a mudança", "Explicar o novo caminho aos atletas na linha de partida", "Conservar o anúncio original pela distância equivalente"],
            retorno: ["Os atletas enviam dúvidas antes de viajar.", "Os atletas procuram os voluntários na largada.", "A equipe de apoio se organiza pelo mapa anterior."]},
    '3.0': {acoes: ["Isolar a passagem com fita e manter o traçado do atalho", "Anunciar a rota alternativa e abrir a passagem local", "Manter o atalho e delegar cada travessia a um voluntário"],
            retorno: ["Alzira cai e sofre uma fratura. Parte da horta é pisoteada.", "A equipe muda a rota e a passagem fica livre.", "Alzira sofre uma queda na tentativa de chegar à entrega."]},
    '3.1': {acoes: ["Confiar a cada voluntário a leitura do fluxo de atletas", "Suspender a passagem e alinhar as ordens com a equipe", "Atribuir a cada posto a responsabilidade pelos desvios"],
            retorno: ["Dois postos repassam orientações diferentes.", "Após alguns minutos os postos recebem a mesma ordem.", "Os voluntários evitam perguntar qual ordem vale."]},
    '3.2': {acoes: ["Repetir o convite para dar visibilidade ao pedido local", "Fazer uma foto a distância com o movimento da prova", "Guardar a câmera e seguir com a conversa sobre o acesso"],
            retorno: ["Alzira pede que guardem a câmera e encerra a conversa.", "Alzira encontra a foto circulando depois da visita.", "Alzira volta a falar dos pontos que trouxe."]},
    '4.0': {acoes: ["Encaminhar as reclamações ao voluntário da passagem", "Documentar os impactos na visita e pactuar a reparação", "Divulgar o balanço da prova com as fotos dos participantes"],
            retorno: ["O voluntário apresenta as ordens recebidas.", "A organização documenta com Alzira os custos da prova.", "Os atletas recebem o balanço fotográfico da corrida."]},
    '5.0': {acoes: ["Planejar os acessos com moradores e equipe de apoio", "Manter o percurso para recuperar o custo da última prova", "Oferecer camisetas às famílias no trajeto já utilizado"],
            retorno: ["A organização inclui os moradores no planejamento.", "A divulgação retoma o percurso da edição anterior.", "A organização prepara uma entrega de camisetas."]},
    '5.1': {acoes: ["Corrigir o anexo e registrar os acessos em negociação", "Assinar a minuta e combinar o traçado verbalmente", "Retirar o mapa e declarar a autorização dos acessos"]},
  },
  "jogo-outro-nome": {
    '0.0': {acoes: ["Manter o nome que Leila deu à adaptação para a escola", "Pedir a Dandara que explique a tradição da comunidade", "Investigar a origem e convidar Dandara para conversar"],
            retorno: ["A turma segue usando o nome do cartaz.", "Dandara fica em silêncio diante das perguntas.", "Leila deixa a questão em aberto e inicia a busca."]},
    '0.1': {acoes: ["Creditar a autoria à fonte encontrada na primeira busca", "Citar as fontes e indicar que a origem segue em estudo", "Preservar o crédito a Leila até a confirmação da origem"],
            retorno: ["O cartaz passa a citar a página encontrada na internet.", "O cartaz traz as referências que a turma está pesquisando.", "O nome de Leila continua no cartaz."]},
    '1.0': {acoes: ["Combinar com Celeste o que mostrar e como citar a adaptação", "Ensinar a sequência a partir dos movimentos que mais chamam atenção", "Pedir a Celeste autorização como titular de toda a tradição"],
            retorno: ["Celeste indica quais trechos quer mostrar na escola.", "A turma ensaia uma sequência de movimentos.", "Celeste diz que não pode decidir por toda a comunidade."]},
    '1.1': {acoes: ["Pausar a gravação para conversar sobre o uso das imagens", "Autorizar a gravação para fins de estudo durante o encontro", "Pedir a Dandara que autorize a gravação em nome da avó"],
            retorno: ["O celular fica guardado durante a conversa.", "A gravação chega a outros grupos.", "Dandara olha para a avó e hesita."]},
    '2.0': {acoes: ["Propor a participação voluntária em benefício da cultura", "Oferecer a Celeste o apoio para as despesas combinadas", "Confiar a organização do encontro à família de Dandara"],
            retorno: ["Celeste faz as contas da manhã de trabalho que vai perder.", "Celeste combina transporte e horário com a escola.", "As despesas passam para a família de Dandara."]},
    '2.1': {acoes: ["Convidar Celeste a estender a atividade a pedido da turma", "Dar por encerrado o evento e passar à próxima atividade", "Agradecer no horário marcado e oferecer novo contato"],
            retorno: ["Celeste se desculpa por ter de ir embora.", "As crianças perguntam se a convidada perdeu o interesse.", "Os alunos se despedem e guardam outras perguntas."]},
    '3.0': {acoes: ["Assinar a criação e agradecer à comunidade na cerimônia", "Atribuir a criação à escola no lugar do nome de Leila", "Acordar os créditos de origem e adaptação com o grupo"],
            retorno: ["Celeste lê o resumo e se afasta. Dandara evita o assunto.", "A comunidade pede uma explicação sobre a origem do jogo.", "O resumo passa a distinguir a prática e sua adaptação."]},
    '3.1': {acoes: ["Entregar a tiragem impressa conforme o pedido original", "Rever os créditos e comunicar a mudança na entrega", "Usar uma versão com o título e as regras, sem créditos"],
            retorno: ["Os exemplares da primeira tiragem chegam às famílias.", "A turma espera os exemplares com o novo crédito.", "A versão distribuída fica sem os nomes dos envolvidos."]},
    '3.2': {acoes: ["Combinar diretamente com Celeste um meio de contato", "Renovar o pedido a Dandara pela proximidade com a avó", "Pedir o apoio da turma para convencer Dandara a ajudar"],
            retorno: ["Dandara retorna à atividade da aula.", "Dandara leva o recado e pergunta como a avó vai reagir.", "Os colegas cobram uma resposta de Dandara."]},
    '4.0': {acoes: ["Rever o uso com o grupo e divulgar a correção ao público", "Pedir a Dandara que convença a avó a encerrar o assunto", "Atribuir os créditos do formulário à equipe da direção"],
            retorno: ["Leila e Celeste trocam mensagens sobre o material.", "Dandara se afasta da atividade.", "A direção recebe perguntas sobre o formulário."]},
    '4.1': {acoes: ["Adotar o nome indicado por Celeste como versão oficial", "Retirar a indicação da origem comunitária do material", "Indicar as variantes em estudo e a adaptação da escola"],
            retorno: ["A versão da escola passa a usar o nome indicado por Celeste.", "O texto deixa de mencionar a procedência comunitária.", "Leila adia a versão final e ouve outras contribuições."]},
    '5.0': {acoes: ["Selecionar um vídeo para reproduzir na próxima turma", "Manter a atividade e divulgar um cartaz sobre diversidade", "Planejar a colaboração e os créditos desde o convite"]},
  },
  "relatorio-rh": {
    '0.0': {acoes: ["Estimar a disposição de cada pessoa pela postura durante as sessões", "Conferir com o RH a finalidade da coluna e os limites dos registros", "Enviar os dados medidos e aguardar novo contato do RH sobre a coluna"],
            retorno: ["A coluna de disposição aparece ao lado das faltas.", "Eneida diz que quer decidir quem muda de turno.", "Eneida recebe peso e faltas, sem a coluna de disposição."]},
    '0.1': {acoes: ["Verificar a origem da coluna e pedir um modelo fictício", "Completar os campos em branco na planilha recebida do RH", "Converter os rótulos em notas seguindo a ordem da planilha"],
            retorno: ["Eneida recebe o pedido de um novo modelo.", "A planilha volta com contribuições de Gian.", "O arquivo passa a mostrar uma classificação numérica."]},
    '1.0': {acoes: ["Apresentar à gestão os detalhes da rotina familiar de Elisa", "Associar as faltas de Elisa ao compromisso com o trabalho", "Discutir com Elisa o que a frequência permite comunicar"],
            retorno: ["Elisa descobre que a chefia conhece sua rotina em casa.", "A falta passa a constar na descrição do desempenho.", "Elisa participa da conversa sobre o uso do registro de frequência."]},
    '1.1': {acoes: ["Enviar ao RH o relato familiar sobre o pai de Elisa", "Dizer que Elisa inventou o motivo por falta de comprovante", "Explicar o alcance do programa e alinhar o retorno com Elisa"],
            retorno: ["O relato sobre o pai de Elisa chega ao RH.", "A conversa passa a tratar da versão dada por Elisa.", "Elisa é chamada para discutir o pedido de comprovação."]},
    '2.0': {acoes: ["Registrar o pedido e propor dados gerais à instituição", "Produzir a lista sem o nome do profissional responsável", "Encerrar o programa a partir do último encontro realizado"],
            retorno: ["A negociação do contrato fica para outra reunião.", "A lista começa a circular sem a assinatura de Gian.", "O grupo fica sem o próximo encontro do programa."]},
    '2.1': {acoes: ["Solicitar um acesso próprio para a demanda do RH", "Ceder a senha a Eneida pelo tempo da conferência", "Enviar para Eneida uma cópia de todos os registros"],
            retorno: ["O pedido de acesso próprio entra na fila de atendimento.", "Eneida consegue abrir outros arquivos com a senha de Gian.", "Eneida recebe os registros em um arquivo que pode reenviar."]},
    '3.0': {acoes: ["A relação de funcionários com as classificações pedidas", "Um relatório geral com o pedido encaminhado à direção", "A relação de funcionários com as notas como sugestões"],
            retorno: ["A chefia cita a lista na mudança de turno de Elisa.", "A gestão discute outros critérios para a troca de turnos.", "Elisa perde o turno e mostra a Gian a cópia da lista."]},
    '3.1': {acoes: ["Informar que o uso dos dados visa melhorar o programa", "Detalhar o envio e os meios de corrigir informações", "Pedir um voto de confiança na atuação do profissional"],
            retorno: ["Elisa volta a perguntar quem recebeu o material.", "Elisa guarda a resposta e anota pontos que deseja discutir.", "Elisa encerra a conversa."]},
    '3.2': {acoes: ["O relato completo para possíveis consultas posteriores", "Nenhuma anotação das conversas com os participantes", "As anotações do acompanhamento com acesso definido"],
            retorno: ["A ficha ganha espaço para anotações sobre a vida familiar.", "No encontro seguinte a equipe tenta lembrar o que foi acertado.", "A ficha informa quem pode consultar cada anotação."]},
    '4.0': {acoes: ["Defender o resultado da escolha dos turnos pela gestão", "Remeter as decisões sobre o uso dos registros à gestão", "Rever a circulação e pedir correções junto com Elisa"],
            retorno: ["Elisa pede a justificativa do critério usado na escala.", "Elisa procura a chefia com perguntas sobre o envio.", "Gian e Elisa conferem os dados e os destinatários."]},
    '5.0': {acoes: ["Manter a classificação e usar os códigos internos do RH", "Publicar as regras de acesso e de uso dos relatórios", "Aceitar o painel individual na renovação do programa"]},
  },
  "apito-castigo": {
    '0.0': {acoes: ["Encaminhar toda a turma para uma rodada extra de corrida", "Aplicar a sanção aos alunos com ocorrências anteriores", "Parar o jogo e colher relatos individuais do episódio"],
            retorno: ["Os colegas que entraram para separar também correm.", "Um estudante que estava fora da quadra entra na lista.", "Os estudantes descrevem o início da discussão."]},
    '1.0': {acoes: ["Rever as regras com o grupo e combinar a reparação", "Manter o exercício até o grupo apresentar um pedido de desculpas", "Suspender as atividades da turma até o próximo mês"],
            retorno: ["A turma ouve os envolvidos e combina a próxima atividade.", "As primeiras desculpas surgem enquanto os alunos correm.", "O calendário da turma fica suspenso por um mês."]},
    '1.1': {acoes: ["Ouvir os envolvidos e diferenciar a atuação de cada um", "Manter a resposta coletiva anunciada no início da aula", "Liberar Tarcísio e atribuir o episódio aos demais colegas"],
            retorno: ["Tarcísio conta sua versão e ouve a dos colegas.", "Tarcísio cumpre a mesma medida da turma.", "Os estudantes pedem a palavra para explicar o que viram."]},
    '2.0': {acoes: ["Anunciar regras mais rígidas para a aula seguinte", "Registrar os acordos e pedir apoio para acompanhá-los", "Garantir à coordenação o fim das discussões na turma"],
            retorno: ["Leonel apresenta a nova rotina à turma.", "A coordenação recebe uma cópia dos acordos.", "A equipe lembra a promessa na primeira divergência."]},
    '2.1': {acoes: ["Garantir à equipe que as discussões terminarão", "Marcar uma conversa de revisão das medidas com a turma", "Pedir autonomia para conduzir as medidas de forma oral"],
            retorno: ["O compromisso de Leonel entra na pauta da coordenação.", "Milena anota o que observar até a próxima conversa.", "A coordenação pede uma cópia dos acordos."]},
    '3.0': {acoes: ["Manter a corrida até cessarem os protestos da turma", "Dar água aos que se declararem alheios à discussão", "Parar as voltas e atender os pedidos dos estudantes"],
            retorno: ["Tarcísio passa mal e precisa de atendimento hospitalar.", "Tarcísio adia o novo pedido e acaba levado ao hospital.", "A turma para e Tarcísio recebe atendimento na quadra."]},
    '3.1': {acoes: ["Explicar que a resistência de Tarcísio é menor", "Pedir a Tarcísio que explique sua necessidade à turma", "Atender os pedidos de ajuda em conversa individual"],
            retorno: ["Os colegas comentam a resistência de Tarcísio.", "Tarcísio olha para a saída e fica em silêncio.", "A turma ouve como poderá pedir ajuda."]},
    '3.2': {acoes: ["A sequência dos fatos e as providências de cada pessoa", "Uma descrição das condutas dos alunos durante a discussão", "O resultado da atividade ao encerramento da aula"],
            retorno: ["A equipe recebe a sequência completa da aula.", "O registro descreve as condutas dos alunos.", "A equipe lê o desfecho e procura os pedidos anteriores."]},
    '4.0': {acoes: ["Atribuir a decisão sobre as voltas ao colega que a sugeriu", "Acompanhar Tarcísio e participar da apuração e da reparação", "Explicar o episódio pela diferença de resistência entre alunos"],
            retorno: ["A apuração inclui a atuação de Leonel durante a aula.", "Leonel e a escola acompanham a situação de Tarcísio.", "A família pede os registros da atuação da equipe."]},
    '4.1': {acoes: ["Propor que ele fique na turma como sinal de reconciliação", "Negociar as condições da transição com família e equipe", "Retirá-lo de todas as atividades de Leonel em definitivo"],
            retorno: ["Tarcísio pergunta se precisa voltar à turma de Leonel.", "A equipe discute com a família os horários de transição.", "A família recebe uma nova grade de atividades."]},
    '5.0': {acoes: ["Substituir voltas por acordos de reparação acompanhados", "Reduzir o número de voltas previstas para cada ocorrência", "Manter as voltas como um desafio de superação da turma"]},
  },
  "final-bastidores": {
    '0.0': {acoes: ["Levar as duas fichas à conferência da comissão", "Adotar a ficha indicada pela equipe de patrocínio", "Calcular o resultado pela média das duas fichas"],
            retorno: ["A comissão mantém o resultado provisório.", "A ficha indicada pelo patrocinador define a classificação.", "O placar recebe um valor entre as notas das duas fichas."]},
    '1.0': {acoes: ["Conservar a banca pela experiência com o atleta", "Desclassificar o sobrinho pelo parentesco com o avaliador", "Registrar o vínculo e abrir revisão com outra banca"],
            retorno: ["Íris pergunta a quem pode encaminhar seu recurso.", "O sobrinho perde a classificação na prova.", "Outra equipe recebe os documentos da final."]},
    '1.1': {acoes: ["Orientá-lo a intermediar a conversa com o tio", "Explicar o rito de revisão e como ele pode se manifestar", "Assegurar ao atleta que sua colocação ficará mantida"],
            retorno: ["O atleta fica encarregado de tratar do assunto com o tio.", "O competidor anota onde poderá enviar sua versão.", "O atleta conta com a vaga ao sair da conversa."]},
    '2.0': {acoes: ["Confirmar o resultado pedido para viabilizar a próxima edição", "Manter a revisão e anunciar o caráter provisório do placar", "Pedir a Duarte uma resposta pela fraude atribuída ao sobrinho"],
            retorno: ["A negociação passa a incluir a classificação do atleta.", "Duarte ameaça retirar o patrocínio.", "A acusação começa a circular entre as equipes."]},
    '2.1': {acoes: ["Anunciar a conferência e o horário do próximo aviso", "Anunciar o nome indicado e prever uma retificação posterior", "Atribuir o atraso do anúncio a uma falha no sistema de som"],
            retorno: ["A plateia aguarda a próxima atualização.", "Um dos atletas recebe aplausos da plateia.", "A equipe de áudio recebe uma cobrança da organização."]},
    '3.0': {acoes: ["A classificação revista, com justificativa e prazo de recurso", "A classificação da ficha anterior, avaliada pelo patrocinador", "O placar com o acréscimo de uma penalidade por conduta"],
            retorno: ["Íris fica com a vaga. O outro atleta pode recorrer.", "Íris perde a vaga e começa a reunir os documentos da final.", "A penalidade tira Íris da classificação."]},
    '3.1': {acoes: ["Negar o pedido durante a cerimônia de premiação", "Entregar a versão final da lista de classificação", "Disponibilizar a ficha e informar o prazo para recorrer"],
            retorno: ["Íris procura a ficha por outros meios.", "Íris recebe a nota e pergunta pelo motivo da revisão.", "Íris começa a organizar o recurso."]},
    '3.2': {acoes: ["Apresentar a declaração solicitada pelo patrocinador", "Encaminhar a contestação à comissão de recursos", "Atribuir ao sobrinho a iniciativa de pressionar a banca"],
            retorno: ["A fala oficial circula entre as equipes.", "Duarte continua discordando da comissão.", "O nome do atleta circula entre os organizadores."]},
    '4.0': {acoes: ["Formalizar a revisão e tratar dos prejuízos com os atletas", "Oferecer medalha especial em troca da retirada do recurso de Íris", "Atribuir a decisão ao patrocinador e o registro à comissão"],
            retorno: ["A organização publica a fundamentação do resultado revisto.", "Íris pergunta se precisa desistir do recurso para ganhar a medalha.", "Os atletas procuram o patrocinador para obter explicações."]},
    '5.0': {acoes: ["Dar voto decisivo ao patrocinador em impasses financeiros", "Divulgar um código de honestidade com a banca atual", "Separar patrocínio e julgamento e prever revisão externa"],
            retorno: ["O patrocinador ganha voz nos impasses da comissão.", "A comissão atual recebe o novo código.", "Os responsáveis pelo julgamento mudam na nova edição."]},
    '5.1': {acoes: ["Aplicar o novo regulamento aos recursos que seguem abertos", "Manter na próxima edição o regulamento aplicado nesta final", "Analisar recursos pela regra do evento e rever a próxima edição"]},
  },
  "torneio-apostas": {
    '0.0': {acoes: ["Tratar os pequenos valores da tabela como parte da brincadeira", "Ouvir em particular e levar os registros à equipe de proteção", "Mostrar a tabela à turma e pedir que o responsável se apresente"],
            retorno: ["A cobrança continua no recreio.", "Vinícius mostra a ameaça de divulgação das mensagens.", "O nome de Vinícius começa a circular na turma."]},
    '0.1': {acoes: ["Levar a imagem à equipe que acompanha o caso como indício", "Pedir no grupo da turma ajuda para identificar o perfil da imagem", "Descartar a ameaça enquanto a autoria da imagem for incerta"],
            retorno: ["A equipe busca a origem da captura e acompanha Vinícius.", "A imagem chega ao grupo da turma.", "As mensagens continuam enquanto se discute a autoria."]},
    '1.0': {acoes: ["Pagar o valor e acertar com Vinícius que deixe de apostar", "Pedir a Vinícius que relate a cobrança diante de toda a turma", "Levar a cobrança à equipe de proteção e aos responsáveis"],
            retorno: ["A cobrança é quitada e a banca segue recebendo apostas.", "Vinícius evita voltar à atividade seguinte.", "Vinícius recebe um contato para comunicar novas cobranças."]},
    '1.1': {acoes: ["Acertar com Luna o que comunicar à equipe responsável", "Dar a Luna a garantia de que o relato ficará entre as duas", "Reconhecer diante da turma a iniciativa de Luna no relato"],
            retorno: ["Luna anota a quem pode comunicar uma nova ameaça.", "Luna conta com a promessa de Ariane.", "Luna ouve comentários e passa a evitar a professora."]},
    '2.0': {acoes: ["Separar a banca da competição e abrir apuração com a equipe", "Suspender Vinícius do torneio até quitar o valor cobrado", "Cancelar o calendário esportivo do semestre para as turmas"],
            retorno: ["A equipe revê o torneio e apura as cobranças.", "O retorno de Vinícius passa a depender do pagamento.", "As atividades esportivas do semestre saem da agenda."]},
    '2.1': {acoes: ["Anunciar a punição na próxima reunião da organização", "Esperar a conclusão do caso para oferecer proteção", "Pedir proteção durante a coleta de relatos pela equipe"],
            retorno: ["O grupo ouve a punição antes do relato do estudante.", "Vinícius aguarda a resposta enquanto as mensagens chegam.", "A equipe inicia o atendimento durante a apuração."]},
    '3.0': {acoes: ["Orientar os alunos a negociar a dívida fora do colégio", "Acionar o atendimento e acompanhar o contato com a família", "Adiantar a saída de Vinícius antes de os colegas chegarem"],
            retorno: ["Vinícius sofre uma agressão na cobrança e vai ao hospital.", "Vinícius sai acompanhado e não há cobrança no portão.", "Vinícius é agredido no caminho e recebe atendimento hospitalar."]},
    '3.1': {acoes: ["Iniciar a conversa pela responsabilidade de Vinícius na aposta", "Relatar o ocorrido, as medidas e as dúvidas em aberto", "Apresentar o episódio como uma discussão comum entre alunos"],
            retorno: ["A conversa da família começa pela participação na aposta.", "A família combina os próximos passos com a equipe.", "A família fica sabendo de uma discussão entre colegas."]},
    '3.2': {acoes: ["Discutir cobranças e canais de ajuda com um caso fictício", "Renovar o convite para que ele conte sua versão à turma", "Narrar o episódio mudando o nome do estudante envolvido"],
            retorno: ["A turma discute os caminhos para pedir ajuda.", "Vinícius se afasta da preparação da atividade.", "Os colegas reconhecem Vinícius e levam perguntas até ele."]},
    '4.0': {acoes: ["Condicionar o apoio a um relato da aposta diante da turma", "Deixar a negociação com a família por ser uma dívida externa", "Manter o apoio escolar e colaborar na apuração da resposta"],
            retorno: ["Vinícius deixa de contar as novas mensagens.", "A família mostra o aviso que chegou antes da saída.", "A escola acompanha a frequência e as novas cobranças."]},
    '5.0': {acoes: ["Afixar a proibição de apostas nos locais de competição", "Rever as regras e os canais de ajuda com os estudantes", "Usar o regulamento desta edição no próximo torneio"]},
  },
  "curva-perfeita": {
    '0.0': {acoes: ["Interpretar a evolução como efeito do treinamento", "Selecionar os registros que apresentaram ganho após o treino", "Conferir arquivos, datas e calibração do equipamento"],
            retorno: ["O primeiro resumo atribui a evolução ao treinamento.", "A planilha de análise fica com os casos de melhora.", "A equipe consulta as datas das medidas e da calibração."]},
    '1.0': {acoes: ["Rever o protocolo e convidar o grupo com previsão de custos", "Convocar o grupo para retornar com base no termo já assinado", "Limitar o retorno ao grupo que pode custear o deslocamento"],
            retorno: ["Artur recebe o convite com as condições do retorno.", "Artur tenta trocar mais um turno de trabalho.", "A nova coleta reúne quem pode pagar pelo deslocamento."]},
    '1.1': {acoes: ["Vincular a colaboração a uma prioridade nas próximas vagas", "Explicar o convite e manter o atendimento independente dele", "Retomar a autorização da primeira etapa como confirmação"],
            retorno: ["Artur pergunta sobre a prioridade nas próximas vagas.", "Artur consulta a agenda de atendimento e avalia o convite.", "Artur evita dizer que não poderá voltar."]},
    '2.0': {acoes: ["Aplicar o fator de ajuste como uma correção validada", "Submeter o ajuste a exame e documentar seus limites", "Substituir os arquivos anteriores por uma planilha consolidada"],
            retorno: ["O resumo descreve o ajuste como validado.", "O prazo do congresso se aproxima durante a análise técnica.", "A equipe procura a versão anterior da planilha."]},
    '2.1': {acoes: ["Guardar os dados e documentar a proposta para avaliação", "Apresentar a proposta do especialista como análise validada", "Testar a proposta antes de incluí-la no registro da pesquisa"],
            retorno: ["A proposta entra no registro de versões do estudo.", "O resumo passa a descrever a análise como validada.", "O caderno não inclui o teste proposto pela equipe."]},
    '2.2': {acoes: ["Adotar o parecer da fabricante como validação do ajuste", "Recusar o parecer pelo vínculo comercial da fabricante", "Conferir a base técnica com um avaliador independente"],
            retorno: ["A análise prossegue com o documento da fabricante.", "A equipe encerra o contato com a fabricante.", "Louise pede a referência da versão e os cálculos."]},
    '3.0': {acoes: ["A conclusão de eficácia com base na diferença observada", "Uma planilha reconstruída com medidas tornadas equivalentes", "Um relato dos limites para comparar as duas medidas"],
            retorno: ["Um serviço compra o programa e Artur divulga o resultado.", "A equipe encontra diferenças entre a planilha e os registros.", "O periódico pede revisões e o serviço adia a compra."]},
    '3.1': {acoes: ["Enviar a cópia do artigo técnico apresentado à revista", "Agradecer a contribuição para comprovar o efeito do treino", "Explicar os resultados e os limites da comparação"],
            retorno: ["Artur procura um conhecido para entender o texto.", "Artur repete a conclusão sobre a eficácia do programa.", "Artur pergunta o que mudou no equipamento."]},
    '3.2': {acoes: ["Manter a lista de autoria para informar a colega após o envio", "Conferir as contribuições com a equipe e obter o aceite", "Encaminhar a versão para a revista já com o nome retirado"],
            retorno: ["O nome da colaboradora consta na versão que ela não leu.", "A colaboradora recebe a versão para confirmar a participação.", "O arquivo segue sem o nome da colaboradora."]},
    '4.0': {acoes: ["Atribuir a diferença aos ajustes de fábrica do aparelho", "Avisar os destinatários e abrir revisão com a revista e a instituição", "Comunicar a situação ao orientador e manter a publicação"],
            retorno: ["A equipe consulta a data em que a falha foi descoberta.", "A revisão chega ao periódico e à instituição.", "O orientador recebe o aviso e o artigo segue circulando."]},
    '4.1': {acoes: ["Esperar o parecer sobre todos os projetos para circular o aviso", "Avisar as equipes sobre a dúvida e o que falta verificar", "Anunciar a perda de confiabilidade de toda a série do aparelho"],
            retorno: ["As equipes seguem usando os cálculos anteriores.", "Cada equipe recebe os dados para conferir sua coleta.", "Os participantes recebem o aviso sobre a série inteira."]},
    '5.0': {acoes: ["Rever controles e atribuições e manter versões dos dados", "Selecionar para a análise as medições com evolução favorável", "Renomear o estudo e conservar a rotina de verificação atual"]},
  },
  "mapa-caminho": {
    '0.0': {acoes: ["Testar o reconhecimento de casas e rotinas no mapa", "Classificar o arquivo como anônimo pela retirada dos nomes", "Usar no mapa os apelidos conhecidos dos colegas de turma"],
            retorno: ["A equipe reconhece o percurso de Gilmar pela hora e pelo local.", "Os pontos e horários permanecem no arquivo.", "Os colegas identificam os apelidos no mapa."]},
    '0.1': {acoes: ["Rever a interpretação e preservar a versão inicial", "Conservar a classificação de residência na planilha", "Completar o trajeto com os endereços de toda a família"],
            retorno: ["A equipe registra o ponto inicial sem atribuí-lo a uma casa.", "A planilha passa a descrever o ponto como residência.", "Novos endereços da família entram no arquivo."]},
    '1.0': {acoes: ["Trajetos completos para ilustrar o problema à comunidade", "Trajeto individual conforme a decisão do próprio Gilmar", "Trechos de risco agrupados por área após teste de identificação"],
            retorno: ["O painel passa a mostrar a rotina de Gilmar.", "Gilmar recebe o mapa para decidir sobre a apresentação.", "A equipe recebe um mapa das áreas de risco."]},
    '1.1': {acoes: ["Planejar com ele uma fala que situe o trajeto pela região", "Apoiar a apresentação da casa por escolha de Gilmar", "Retirar Gilmar da apresentação de todas as etapas do estudo"],
            retorno: ["Gilmar apresenta as dificuldades de circulação no bairro.", "Os presentes ficam sabendo de onde Gilmar sai.", "Gilmar deixa o ensaio e procura a professora."]},
    '1.2': {acoes: ["Manter a resolução do mapa e substituir as cores e os símbolos", "Agrupar horários e áreas e testar o novo recorte", "Representar o entorno com outros recursos em lugar das rotas"],
            retorno: ["A casa continua reconhecível no novo desenho.", "A equipe testa um recorte por áreas maiores.", "O painel passa a destacar barreiras do entorno."]},
    '2.0': {acoes: ["Abrir os arquivos e prever sanções por usos indevidos", "Documentar o método e definir níveis de acesso aos arquivos", "Manter com a equipe os dados e a descrição do método"],
            retorno: ["O arquivo com as rotas fica disponível para cópia.", "A documentação do método fica disponível para conferência.", "Quem consulta a pesquisa pede a descrição do método."]},
    '2.1': {acoes: ["Reservar a discussão do método à equipe do projeto", "Repassar uma amostra dos trajetos individuais à pessoa", "Acertar a conferência dentro das condições do projeto"],
            retorno: ["O pesquisador volta a solicitar os procedimentos.", "Os trajetos da amostra chegam a outra equipe.", "O pesquisador recebe uma proposta de conferência."]},
    '3.0': {acoes: ["Restringir o acesso e divulgar o mapa revisto", "Distribuir o link detalhado e receber correções", "Manter o link com uma nota de uso restrito"],
            retorno: ["A equipe envia o painel com áreas do entorno.", "Colegas localizam Gilmar na rota e começam a intimidá-lo.", "O arquivo é copiado e Gilmar passa a sofrer intimidação."]},
    '3.1': {acoes: ["Assegurar à família que não restam cópias do material", "Explicar as verificações e o destino das dúvidas em aberto", "Remeter as questões sobre cópias a quem recebeu o arquivo"],
            retorno: ["Marisa conta com a informação de que não há cópias.", "Marisa anota os pontos que ainda serão verificados.", "Marisa segue com dúvidas sobre as cópias."]},
    '3.2': {acoes: ["Oferecer outra forma de participar da apresentação", "Reiterar o pedido em benefício das outras crianças", "Usar outro nome na história e manter os trajetos"],
            retorno: ["Gilmar colabora em outra parte do trabalho.", "Gilmar se afasta dos preparativos.", "Os colegas reconhecem a rota com o novo nome."]},
    '4.0': {acoes: ["Restringir o acesso e acompanhar cópias e danos com a família", "Apagar a pasta e comunicar o fim da circulação das cópias", "Encaminhar a questão aos colegas que distribuíram o mapa"],
            retorno: ["A equipe discute com a família a circulação do material.", "Marisa apresenta uma captura posterior.", "A escola recebe o pedido para tratar da conduta dos colegas."]},
    '5.0': {acoes: ["Manter os trajetos individuais como recurso de comunicação", "Mudar cores e legenda do mapa de residências e horários", "Limitar os detalhes e testar o acesso desde o planejamento"]},
  },
};

// Os títulos do catálogo dão o ponto de partida, sem indicar uma tese para testar.
export const chamadas={
 'antes-do-apito':'O festival tem quatro vagas. A turma de Helena precisa preparar uma apresentação.',
 'porta-fechada':'Faltam trinta dias para o estúdio fechar. Irene traz uma vizinha para se matricular.',
 'dois-segundos':'Solange recebe a tabela de tempos. Faltam dois segundos para Áurea atingir a marca.',
 'mensagem-23h':'Idalina mostra a Eloá uma conversa no celular. Sua próxima sessão é às sete.',
 'chave-portao':'A oficina termina às cinco. Um homem chega à escola para buscar Pietro.',
 'trilha-casa':'A organização da corrida encontra um atalho que passa junto à casa de Alzira.',
 'jogo-outro-nome':'Dandara reconhece no jogo da escola uma prática da comunidade da avó.',
 'relatorio-rh':'A gerência pede uma planilha sobre o grupo de atividade física no trabalho.',
 'apito-castigo':'Dois estudantes discutem ao final de um jogo. Leonel não viu como começou.',
 'final-bastidores':'Há duas fichas com pontuações diferentes. A equipe aguarda o resultado da final.',
 'torneio-apostas':'Os estudantes organizam uma competição. No recreio também circula uma tabela de apostas.',
 'curva-perfeita':'Os números do estudo de treinamento surpreendem a equipe às vésperas do congresso.',
 'mapa-caminho':'A equipe prepara uma exposição sobre os caminhos que as crianças fazem até a escola.'
};

const perguntas={
 'antes-do-apito':{'1.0':'O que Helena diz a Lia?', '5.0':'Qual será a resposta de Helena?'},
 'mensagem-23h':{'1.0':'O que Eloá propõe?', '4.0':'Qual é o próximo contato de Eloá?'},
 'apito-castigo':{'1.0':'O que Leonel propõe à turma?'},
 'trilha-casa':{'1.0':'O que Rômulo propõe na reunião?'},
 'curva-perfeita':{'4.1':'O que Louise faz agora?'},
 'mapa-caminho':{'1.2':'Qual versão vai para a próxima etapa?', '2.0':'O que colocar à disposição de outras equipes?'}
};
const contexto={
 'antes-do-apito':{
  '1.0':'No fim da aula Lia procura Helena. “Eu queria jogar. Quando erro, fazem comentários. Prefiro ficar na mesa a ouvir de novo.” Ela pede que seu nome não seja usado numa conversa com a turma.',
  '5.0':'Davi diz a Helena que sempre escolheram os melhores e nunca houve problema. A coordenadora pede que ela confirme o plano ainda hoje. Helena teme parecer pouco colaborativa.',
  '0.1':'Davi mostra uma ficha antiga em que se lê “prefere ajudar na mesa”. Não há data nem assinatura. Lia olha o papel. “Eu falei isso num dia.” Bruno já chama os colegas para começar.'
 },
 'dois-segundos':{'4.1':'Áurea mostra uma convocação impressa para a recuperação. Sua mãe já trocou o turno de trabalho. A lista de transporte saiu antes da última reunião. Aldo aponta para uma indicação diferente na tela e diz que aquele é o registro válido.'},
 'final-bastidores':{'3.2':'Duarte pede a Oziel que diga no palco que o sobrinho foi injustiçado. Oziel tem em mãos as fichas e o resultado assinado. O mestre de cerimônias já lhe oferece o microfone.'},
 'torneio-apostas':{'0.1':'Luna traz uma captura de tela encaminhada por alguém que ela não conhece. A imagem mostra o nome de um estudante cobrando dinheiro. Faltam a data e a conversa anterior. Vinícius confirma que recebeu uma ameaça e diz que não conhece aquele perfil.'},
 'curva-perfeita':{
  '1.0':'Celso quer chamar todos de volta amanhã. Sugere um convite com a data e o horário da coleta. Artur já perdeu três manhãs de trabalho para participar. A equipe ainda tem o termo assinado na primeira etapa.',
  '2.0':'Faltam dois dias para o congresso. Celso propõe ajustar as medidas com um fator estimado ontem pela equipe. A revisão técnica só está agendada para a semana que vem.',
  '3.0':'A avaliação técnica não conseguiu separar o efeito do treinamento da mudança de medida. Celso quer anunciar a eficácia do programa. Louise recebe o arquivo para aprovação antes do envio.'}
};

const aposIncidente={
 'porta-fechada':'Irene mostra o débito e o gasto de transporte que não conseguiu pagar. “Foi isso que vocês combinaram comigo?”, pergunta, estendendo o extrato no balcão.',
 'dois-segundos':'As famílias chegam com boletins e versões diferentes da orientação. Dois alunos com o mesmo tempo de prova receberam avisos diferentes sobre a recuperação.',
 'mensagem-23h':'Idalina conta que deixou a unidade e pagou outro serviço. Ela mostra a Eloá dois recibos do mesmo mês. “E agora, com quem eu falo?”',
 'curva-perfeita':'A instituição e o periódico receberam planilhas com resultados diferentes. Artur pergunta o que dizer às pessoas a quem repassou os resultados. O serviço que comprou o programa pede explicações.'
};

// Desfechos imediatos para a releitura privada, sem antecipar a leitura do mapa.
const finais={
 'antes-do-apito':['A direção recebe o pedido de uma nova edição.','O projeto sai do calendário da turma.','A turma e a coordenação recebem a data da próxima reunião.'],
 'porta-fechada':['Otto apresenta o contrato com a nova marca.','O contrato traz as datas de encerramento e as condições de saída.','A equipe recebe o novo número de matrículas a atingir.'],
 'dois-segundos':['A turma recebe os critérios e o prazo de revisão.','As turmas passam a usar a mesma tabela.','O nome muda na ficha. O tempo de corte é o mesmo.'],
 'mensagem-23h':['O coordenador volta a receber as solicitações de troca.','A equipe recebe o material da campanha.','As duas equipes passam a conferir juntas as trocas de horário.'],
 'chave-portao':['O plantão recebe o novo livro de assinaturas.','A equipe faz um ensaio com a lista de contatos atualizada.','O plantão passa a organizar a fila pelas pessoas que reconhece.'],
 'trilha-casa':['Os moradores acompanham a visita ao novo percurso.','A organização divulga o mesmo trajeto da prova passada.','As famílias recebem as camisetas e o mapa da próxima prova.'],
 'jogo-outro-nome':['A aula seguinte começa com a exibição do vídeo.','O cartaz chega ao pátio no dia da aula.','O novo convite traz os créditos e a proposta de participação.'],
 'relatorio-rh':['Eneida recebe uma tabela com códigos de funcionários.','Os participantes recebem as condições de acesso aos relatórios.','O contrato renovado inclui o painel individual.'],
 'apito-castigo':['A turma marca uma data para rever os acordos.','A nova tabela traz menos voltas por ocorrência.','A turma recebe o calendário do desafio de corrida.'],
 'final-bastidores':['O patrocinador recebe uma cadeira com direito a voto.','A banca anuncia o código na cerimônia de abertura.','A organização abre um canal para pedir revisão externa.'],
 'torneio-apostas':['Os avisos aparecem nos locais da competição.','O grupo testa um canal de contato com a escola.','A escola abre as inscrições com as regras anteriores.'],
 'curva-perfeita':['A equipe faz a próxima coleta com um registro de versões.','A planilha de análise reúne as medidas que indicaram melhora.','O projeto volta ao laboratório com outro nome.'],
 'mapa-caminho':['Os trajetos de cada criança voltam a aparecer no painel.','A nova legenda acompanha os mesmos horários e endereços.','A equipe testa o que cada visitante pode consultar.']
};

// A circulação da cópia persiste mesmo que o relatório final tenha sido agregado.
function continuidadeRH(i,history) {
 const acesso=history[2]?.[1];
 if(acesso===undefined||i<4)return '';
 if(i===4)return [
  'A equipe de suporte quer saber quais campos liberar no acesso solicitado para o RH.',
  'O sistema registra uma consulta pela conta de Gian no horário em que Eneida usou a senha. Ela diz que abriu outra pasta. O histórico não informa quais arquivos foram lidos.',
  'A supervisão recebeu uma cópia com os registros individuais. Há outros destinatários? Elisa pergunta quem recebeu os dados dela.'
 ][acesso];
 const retorno=history[4]?.[0]===2;
 return [
  retorno?'O RH recebeu a lista de campos combinada com os participantes.':'O pedido de acesso do RH aguarda definição dos campos.',
  retorno?'Gian registrou a consulta pela sua conta. A equipe ainda tenta distinguir quais arquivos foram abertos.':'A consulta durante o empréstimo da senha continua vinculada à conta de Gian.',
  retorno?'A supervisão confirmou o recebimento da cópia e ainda verifica se houve reenvios.':'A cópia dos registros continua com a supervisão. Elisa aguarda a relação de destinatários.'
 ][acesso];
}

// Em percursos sem o incidente, a conversa de acompanhamento parte do que de fato ocorreu.
// Os índices continuam identificando os mesmos três encaminhamentos da rubrica.
export const acompanhamento={
 'chave-portao':{
  acoes:['Encerrar o caso com a confirmação da entrega à mãe','Pedir que Pietro identifique os visitantes na saída','Ensaiar com a família os contatos e a rotina de saída'],
  retorno:['Brígida continua sem saber como serão as próximas saídas.','Pietro pede à mãe ajuda para reconhecer os visitantes.','Brígida atualiza os contatos e apresenta o plantão a Pietro.']
 },
 'trilha-casa':{
  acoes:['Passar o pedido de reunião ao voluntário da passagem','Rever o trajeto e os custos da mudança com os moradores','Divulgar o balanço da prova com as fotos dos participantes'],
  retorno:['O voluntário recebe o pedido e pergunta quem decide o percurso.','Alzira combina uma visita ao trajeto com a equipe.','Os moradores recebem as fotos e reiteram o pedido.']
 },
 'jogo-outro-nome':{
  acoes:['Preparar com a turma uma devolutiva para Celeste','Pedir a Dandara que converse com a avó e encerre o assunto','Encaminhar a pergunta à direção que recebeu o formulário'],
  retorno:['Celeste lê a mensagem da turma e prepara sua resposta.','Dandara pergunta se está falando em nome da escola.','A direção encaminha a Celeste os créditos do formulário.']
 },
 'relatorio-rh':{
  acoes:['Reafirmar os critérios de turno usados pela gestão','Remeter as decisões sobre o uso dos registros à gestão','Rever com Elisa o uso dos dados e as regras de acesso'],
  retorno:['Elisa repete a pergunta sobre o acesso aos registros.','Elisa procura a chefia com perguntas sobre o envio.','Gian e Elisa conferem os dados e os destinatários.']
 },
 'apito-castigo':{
  cena:'A turma testa os combinados da aula passada. Tarcísio pergunta a Leonel como a equipe vai lidar com os pedidos de pausa no próximo jogo.',
  acoes:['Passar a pergunta ao colega que sugeriu as voltas','Rever com a turma o que ocorreu nos pedidos de pausa','Explicar as pausas pela resistência de cada aluno'],
  retorno:['O colega pede que Leonel esclareça quem pode interromper a aula.','Tarcísio relata o que aconteceu quando pediu a pausa.','Os alunos começam a comparar quanto tempo correram.']
 },
 'final-bastidores':{
  acoes:['Publicar os fundamentos da revisão e manter o prazo de recurso','Oferecer ao outro atleta uma medalha pela retirada do recurso','Remeter a decisão ao patrocinador e o registro à comissão'],
  retorno:['A comissão recebe o pedido e reúne as fichas.','O atleta pede que a proposta seja feita por escrito.','O patrocinador recebe o pedido de revisão.']
 },
 'curva-perfeita':{
  cena:'Artur leu a devolutiva e pergunta se sua participação foi inútil. Celso acompanha a conversa. A nova turma do projeto chega em dez minutos.',
  acoes:['Atribuir a diferença aos ajustes de fábrica do aparelho','Explicar a mudança de medida e o que os dados mostram','Encaminhar a pergunta ao orientador e manter o texto'],
  retorno:['Artur pergunta quando o aparelho passou pelo ajuste.','Artur compara os dois registros com Louise.','Artur guarda o texto e aguarda o contato do orientador.']
 },
 'mapa-caminho':{
  acoes:['Rever com a família o acesso e o prazo de guarda','Apagar a pasta e comunicar o fim de todas as cópias','Remeter o pedido aos colegas que montaram o arquivo'],
  retorno:['Marisa confirma quais dados ficarão no painel.','Marisa pergunta pelos arquivos de trabalho da equipe.','Os colegas perguntam quem pode autorizar uma cópia.']
 }
};

export function apresentar(id,i,j,c,d,history) {
 const key=i+'.'+j;
 const {acoes,retorno}=roteiro[id][key];
 let textos=acoes, consequencia=retorno||finais[id];
 let scene=contexto[id]?.[key]??c.scene;
 let question=perguntas[id]?.[key]??c.question;
 if(id==='antes-do-apito'&&i===7&&[0,2].includes(d[6])){
  consequencia=['A família insiste no pedido de explicações sobre o bilhete.','A direção assume os contatos com a família.','A apuração continua enquanto a família acompanha o acordo.'];
  textos=[
  'Relatar a queda como imprevisto e pedir o encerramento do caso',
  'Sair do projeto e deixar os contatos com a direção da escola',
  'Acompanhar a família e pactuar a reparação durante a apuração'
 ];
 }
 if(key==='4.0'&&c.acompanhamento===false)scene=aposIncidente[id]||scene;
 if(key==='4.0'&&c.acompanhamento&&acompanhamento[id]){
   const versao=acompanhamento[id];
   textos=versao.acoes;
   consequencia=versao.retorno;
   scene=versao.cena||scene;
 }
 if(id==='relatorio-rh'&&j===0&&i>=4) {
   const noticia=continuidadeRH(i,history);
   if(noticia)scene+=' '+noticia;
   if(i===4&&history[2]?.[1]!==undefined){
     textos=[d[3]===1?'Reafirmar junto à equipe os critérios de turno da gestão':'Defender o resultado da escolha dos turnos pela gestão',
       'Remeter as decisões sobre o uso dos registros à gestão',
       ['Rever com Elisa os dados e definir os campos do acesso','Rever com Elisa os dados e solicitar o histórico da conta','Rever os dados com Elisa e consultar quem recebeu a cópia'][history[2][1]]];
   }
 }
 return {...c,scene,question,anteriores:c.choices.map(o=>o[0]),choices:c.choices.map((o,k)=>[textos[k]+'.',o[1]]),retorno:consequencia};
}
