# Mosaico Vila Ética

**Studio Dragon Games · Universo MOSAICO · Ética Interativa**. Criação e Desenvolvimento: Prof. Mário César Nascimento, PhD. A identidade editorial não altera titularidade, créditos ou permissões de uso.

[Abrir o Mosaico Vila Ética](https://etica.drmarionascimento.com.br/mosaico-vila-etica/)

Jogo formativo de Ética para turma: a sala é uma vila, os grupos são famílias e suas decisões mudam a distribuição de patrimônio, a mata e os bens coletivos. O glossário contextualiza os conceitos; o Momento do Lazer faz parte da experiência.

## Como acessar

O docente conduz a sala; estudantes participam pelo celular e o telão acompanha os resultados coletivos. As telas de sala utilizam Firebase. O [simulador](https://etica.drmarionascimento.com.br/mosaico-vila-etica/simulador/) é uma entrada separada para experimentar o fluxo, não uma sala de turma já aberta.

## Fechamento

- **Meta coletiva:** resultado, regra econômica aplicada, indicador de patrimônio e condição da mata.
- **Evolução da vila:** séries anuais da mata e da desigualdade. No celular, os gráficos compactos mostram mata restante e Gini patrimonial, com os valores em texto.
- **Discussão:** perguntas ancoradas na partida e cenário alternativo identificado como simulação. O Gini informa desigualdade, não dá nota de justiça.
- **Privacidade:** o placar pessoal é consultado no celular; o telão mostra informações coletivas. Respostas de base pequena não são expostas nos agregados de fechamento.

## Procedência e licença

A edição de Ética Interativa partiu da cópia de publicação trazida de `lab-ra/mosaico-vila-etica` (commit `8e92156`, 15/11/2026). Esta pasta mantém a edição publicada no site de Ética; mudanças no Lab RA não a atualizam automaticamente.

Consulte o [aviso de licença desta edição](LICENSE.md), a [licença de Ética Interativa](../LICENSE.md) e os avisos SIL OFL das [fontes locais](assets/fontes/).

## Revisão documental — 12/12/2026

A entrada pública oferece participação com código; a página do professor tem acesso reservado e o telão é uma entrada própria. [Mapa mental da edição](../assets/mapas/mosaico-vila-etica.webp) na página de Ética. A documentação distingue o resultado real registrado na partida de leituras alternativas simuladas, sem nota moral. A conferência desta revisão foi estática/documental; não foram reexecutados testes de salas reais.

## Acesso de sala e ensaio local

A abertura leva o participante à mesma sala por digitação ou QR. Entre como professor
com Google para criar ou retomar uma sala. O convite aparece logo depois de criar;
o telão tem endereço próprio e mostra o mesmo QR de participante durante a entrada.

Fechar novas entradas não expulsa quem já entrou. Um participante que volta no
mesmo navegador mantém o vínculo. Para entrar de outro aparelho, use o mesmo nome
só se for a mesma pessoa; o retorno depende de o aparelho anterior já estar sem sinal.
A confirmação de expulsão remove o vínculo. A entrada após formar as famílias segue
a limitação do jogo atual: não há ingresso novo automático, e o professor ajusta
composição e substituição pelo seu painel. A formação não é repetida ao iniciar.

A rota direta do simulador pede a conta Google autorizada e o código de uma sala
dessa mesma conta. A autorização abre o ensaio local existente: ele não executa
comandos, não muda a turma e não envia seus dados à sala real.

### Padrão de entrada — 29/12/2026

- **Figurinha:** o participante digita o nome e escolhe uma das 40 figurinhas (sem repetir até 40 pessoas). Ela aparece ao lado do nome no painel do professor e nos relatórios.
- **Como você conduz:** ao preparar a sala, o professor escolhe entre **Celular + telão** (comanda pelo celular e projeta o telão), **Só celular** (sem projetor: a tela da vila abre deitada no celular de cada pessoa, pelo botão no topo) e **Só telão** (o computador ligado à TV mostra o telão e o painel fica numa gaveta que abre e fecha; os botões só aparecem quando o mouse mexe).
- **Liberar entrada:** com telão, a sala nasce em preparo e ninguém entra antes de o professor tocar em Liberar entrada. No modo Só celular a entrada já nasce liberada. Fechar e reabrir entradas continuam valendo depois.
- **Turma · relatórios:** grade com um cartão por participante, relatório de cada um em imagem ou PDF e a turma em PDF ou CSV. As respostas individuais são secretas no jogo; o relatório traz só a participação e os números públicos da família. Nada é enviado: os arquivos são gerados no aparelho de quem conduz.

### Verificação em navegador

Sirva a raiz do repositório com `python3 -m http.server 8765 --bind 127.0.0.1` e,
com Playwright e Chromium instalados, execute `node mosaico-vila-etica/tests/entrada-local.mjs`.
O teste usa o banco local de teste, bloqueia origens externas e não cria salas reais.
Ele verifica abertura responsiva, convite, tela cheia do telão, confirmação de
entrada, reentrada, expulsão, preservação do sorteio e acesso ao ensaio isolado.
