// Cada caminho contém a fala ou ação, o fato novo e, só ao término, a leitura docente.
// Os desdobramentos finais são situações para rever, sem atribuir acerto ao aluno.
import {cases, themes} from './data.mjs?v=20261217';
const roteiros={
 treino:['No meio da série',[
  ['Pausar a série de Manoel e chamar a equipe de apoio.','Com a equipe ao lado, Manoel conta que já sentiu isso ontem e pergunta se perderá a vaga.'],
  ['Combinar uma série mais leve com Manoel agora.','Manoel para de novo. A tontura continua e ele pergunta se pode ir embora.'],
  ['Pedir que Manoel espere no banco até o fim da série.','Um colega vem avisar que Manoel chamou você de novo.']
 ],'A coordenação pede uma resposta sobre o atendimento e a continuidade da turma.',[
  ['Acionar o apoio do local e transferir a turma ao colega.','O colega assume a sessão. A equipe pergunta o que ocorreu antes da pausa.'],
  ['Pausar a aula e reunir a equipe junto de Manoel.','O grupo para. Uma participante pergunta como ficará o restante da sessão.']
 ]],
 vaga:['Quatro vagas no festival',[
  ['Indicar as quatro melhores marcas registradas na escola.','Uma estudante traz o comunicado que convidava todos a participar.'],
  ['Sortear as quatro vagas entre os nomes da turma.','Uma pessoa sorteada quer demonstrar a sequência, mas não aceita competir.'],
  ['Abrir duas vagas para demonstração e duas para competição.','Sai a lista preliminar. Uma aluna que ficou de fora pergunta se pode concorrer nas duas modalidades.']
 ],'A lista fecha hoje. Como definir quem vai ao festival?',[
  ['Ouvir os interessados por modalidade e redistribuir as vagas.','A lista muda. Uma família pergunta em que momento o novo critério foi comunicado.'],
  ['Confirmar a primeira lista e chamar suplentes nas desistências.','Uma suplente aceita ir e pede que a escola explique como definiu a ordem.']
 ]],
 resultado:['O pedido de Juan',[
  ['Levar a situação de Juan à reunião da equipe.','Juan ouve o comentário de um colega e pede que você retire seu nome da pauta.'],
  ['Manter o plano atual e propor uma consulta a Juan.','Juan aceita conversar com outro profissional e mostra uma cobrança do patrocinador.'],
  ['Reorganizar a semana de treino em torno do produto.','Juan envia ao patrocinador uma mensagem dizendo que a equipe aprovou o produto.']
 ],'O patrocinador quer uma confirmação por escrito ainda hoje.',[
  ['Combinar com Juan uma resposta limitada ao treino.','Juan pede para ler o documento antes que seja enviado.'],
  ['Solicitar uma reunião de Juan com a equipe técnica.','A equipe tem horário amanhã e o patrocinador mantém o prazo.']
 ]],
 jogo:['A prancheta de Bárbara',[
  ['Perguntar a Bárbara sobre a próxima rodada e testar um rodízio.','Bárbara entra no jogo. Outra aluna não consegue acompanhar as trocas rápidas.'],
  ['Deixar a prancheta com Bárbara até o fim da partida.','No intervalo, Bárbara pergunta se algum dia vai entrar em quadra.'],
  ['Anunciar a entrada de Bárbara e passar a prancheta a outra pessoa.','Bárbara entra na quadra, olha para a arquibancada e pede para sair.']
 ],'O próximo time já está formado. Como organizar a rodada?',[
  ['Deixar cada dupla combinar quem começa em quadra.','Uma dupla pede ajuda porque as duas querem jogar primeiro.'],
  ['Alternar as funções de todos a cada ponto disputado.','O tempo em quadra se distribui, mas duas pessoas pedem trocas mais espaçadas.']
 ]],
 comissao:['O pacote da academia',[
  ['Apresentar o pacote junto com o resultado da avaliação.','Um cliente diz que comprou porque entendeu que o pacote fazia parte do treino.'],
  ['Explicar como funciona o bônus ao apresentar o pacote.','Um cliente pergunta por que o mesmo pacote aparece em todas as avaliações.'],
  ['Separar a venda do atendimento e remeter a oferta à gerência.','A gerente pede que você proponha outra forma de cumprir a meta.']
 ],'Começa a reunião com a gerência. O que você leva para a mesa?',[
  ['Uma proposta de atendimento independente da venda.','A gerente pergunta como a academia explicará a mudança para quem já comprou.'],
  ['Um roteiro que discrimina preço, comissão e serviços incluídos.','A equipe comercial pede que o roteiro seja usado em toda avaliação.']
 ]],
 video:['Uma cópia do vídeo',[
  ['Excluir o arquivo do aparelho usado durante a aula.','O vídeo ainda aparece no perfil público e a estudante manda o endereço.'],
  ['Pedir a retirada ao perfil e ligar para a estudante.','O perfil retira a postagem. Outra cópia aparece no grupo de ex-alunos.'],
  ['Manter a postagem até a reunião da comunicação.','A estudante avisa que não virá à próxima aula com gravação.']
 ],'A coordenação pergunta como tratar as cópias que estão circulando.',[
  ['Enviar os endereços à equipe que administra os canais.','Um perfil confirma a retirada. O outro ainda não respondeu.'],
  ['Pedir aos administradores dos grupos que removam as cópias.','Dois administradores respondem. A estudante quer saber se o perfil aberto também recebeu o pedido.']
 ]],
 dor:['A ficha de Vanda',[
  ['Registrar o relato e combinar uma avaliação com a equipe.','Vanda pergunta com quem falará até conseguir o horário.'],
  ['Repetir a adaptação que Vanda utilizou na última sessão.','Vanda conta que a dor também apareceu fora do treino.'],
  ['Pausar as sessões até Vanda trazer uma avaliação externa.','Vanda pergunta onde pode marcar a avaliação e se perderá a vaga.']
 ],'Vanda só consegue retornar no fim do dia.',[
  ['Reservar o último horário para conversar com a equipe.','O último horário disponível será na semana seguinte.'],
  ['Pedir ao profissional do turno da noite que ligue para Vanda.','O profissional aceita e pede acesso ao relato da última sessão.']
 ]],
 confianca:['Depois da aula',[
  ['Dizer que a conversa vai ficar entre vocês dois.','O adolescente pergunta se pode permanecer ali até a saída dos colegas.'],
  ['Pedir ajuda pelo grupo de mensagens da turma.','A primeira mensagem de resposta pergunta o nome do adolescente.'],
  ['Chamar a equipe de proteção para uma conversa reservada.','O adolescente pergunta quem mais ficará sabendo do relato.']
 ],'O transporte escolar chega em poucos minutos. Ele continua com medo.',[
  ['Ficar com ele e acionar o atendimento de proteção no local.','A equipe chega e pergunta o que ele já contou para evitar repetir o relato.'],
  ['Acompanhá-lo até o plantão de proteção da instituição.','O plantão o recebe e solicita que você permaneça durante a conversa inicial.']
 ]],
 plano:['O plano da semana',[
  ['Distribuir o plano como sugestão da ferramenta.','Um participante pergunta quem vai orientar as mudanças necessárias.'],
  ['Conferir a progressão e adaptar o plano antes da aula.','Dois grupos precisarão de tempos diferentes e a sala já está reservada.'],
  ['Começar pelo primeiro bloco do plano recebido.','Parte da turma não consegue completar o bloco e solicita outra tarefa.']
 ],'A coordenação quer a versão que será usada amanhã.',[
  ['Preparar versões por grupo e indicar quem acompanha cada uma.','Uma das turmas ficou sem profissional disponível no horário inicial.'],
  ['Testar uma sequência comum em uma aula acompanhada.','O teste é agendado. A coordenação pergunta como os resultados serão registrados.']
 ]],
 participar:['A apresentação de Carolina',[
  ['Conversar com Carolina e propor uma apresentação em dupla.','Carolina aceita e pergunta se a turma continuará assistindo.'],
  ['Chamar Carolina para apresentar agora e registrar a presença.','Carolina sai da roda quando escuta comentários dos colegas.'],
  ['Retirar Carolina desta e das próximas apresentações.','Carolina pergunta quando poderá demonstrar o que aprendeu.']
 ],'O fechamento da avaliação ocorre amanhã.',[
  ['Combinar uma demonstração em grupo pequeno.','Carolina pede para escolher quem estará presente.'],
  ['Oferecer um horário individual para a demonstração.','Outro estudante pergunta se também poderá usar essa opção.']
 ]],
 acompanhamento:['A troca de turno',[
  ['Registrar a queda como ocorrência do turno do auxiliar.','O auxiliar apresenta mensagens com a ordem que recebeu.'],
  ['Retomar a escala atual após o atendimento da participante.','A próxima equipe recebe a mesma tarefa e pergunta se houve alguma mudança.'],
  ['Reunir os registros da sessão depois do atendimento.','As versões do auxiliar e do responsável divergem sobre o início da tarefa.']
 ],'A participante pede uma explicação à coordenação.',[
  ['Relatar a sequência conhecida e agendar uma devolutiva.','A participante pede uma cópia e a data do próximo contato.'],
  ['Ouvir os dois profissionais antes de apresentar o relato.','As entrevistas ficam para amanhã. A participante pergunta quando terá notícias.']
 ]],
 equipamento:['Antes de abrir a sala',[
  ['Ajustar o encaixe e liberar o equipamento para a aula.','O encaixe parece firme. A direção pede o nome de quem liberou o uso.'],
  ['Reservar o aparelho para inspeção e alterar a aula.','A atividade adaptada termina com um dos objetivos ainda pendente.'],
  ['Manter a estação e orientar a turma sobre o encaixe.','Um estudante pergunta se alguém já verificou o aviso de instabilidade.']
 ],'Outra turma chega para usar a sala daqui a meia hora.',[
  ['Bloquear a estação e abrir o chamado para inspeção.','A manutenção informa que só virá amanhã.'],
  ['Transferir a aula e entregar o aviso à coordenação.','A coordenação confirma a troca e pergunta quem acompanhará a inspeção.']
 ]]
};
export const casos=cases.map(c=>{
  const [title, caminhos, pergunta, respostas]=roteiros[c.id];
  const fontes=c.facts.slice(0,3);
  if(c.id==='confianca') {
    fontes[0]='O adolescente falou em medo de voltar para casa. Os detalhes do que ocorreu ainda não estão disponíveis.';
    fontes[1]='Ele teme retaliação se o relato circular.';
  }
  if(c.id==='participar') {
    fontes[0]='Carolina realizou a sequência em dupla. Na hora de apresentar à turma, pediu para ficar de fora.';
    fontes[2]='O plano da disciplina prevê uma demonstração da sequência de movimentos.';
  }
  if(c.id==='dor') fontes[0]='Nenhuma das quatro fichas traz uma anotação sobre dor.';
  if(c.id==='treino') fontes[0]='Manoel disse “estou tonto” duas vezes. A ficha de hoje está em branco.';
  return {id:c.id,opening:c.opening,facts:c.facts,title,caminhos,pergunta,respostas,fontes};
});
export {themes};
