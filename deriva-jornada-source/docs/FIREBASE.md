# Salas da edição Ética Interativa

A Ética e o Lab RA usam a mesma autenticação Firebase, no projeto `deriva-32857`, mas não leem ou gravam a mesma coleção de salas. A Ética usa `salasEtica`, enquanto o Lab RA continua em `salas`. A autorização de professores está em `config/etica-mestres` e os casos importados em `casosEtica`, sem alterar a lista ou os casos do Lab RA. O Solo não abre conexão com o Firebase.

## Liberar o modo em rede

1. No console, confira que Anônimo e Google estão ativos em **Authentication**. Em **Domínios autorizados**, inclua `etica.drmarionascimento.com.br`, sem retirar os domínios existentes.
2. No Firestore do mesmo projeto, preserve **todas** as regras em produção. Adicione o bloco da coleção `salasEtica` de `firebase/firestore.rules`, incluindo os auxiliares exclusivos dessa coleção. Não substitua as regras atuais apenas pelo arquivo do repositório: ele pode não representar as outras coleções ativas.
3. Verifique que já existem professores autorizados em `config/etica-mestres`, sem copiar nomes ou e-mails para o Git.
4. Preencha `deriva-jornada/sala-config.json` (e o modelo em `public/sala-config.json` no fonte) com a configuração Web pública: `edicao: "etica"`, `apiKey`, `authDomain`, `projectId` e `appId`. Até lá, Solo está disponível e as telas de rede mostram aviso. Não coloque chaves de serviço, tokens ou informações pessoais no Git.
5. Teste no domínio Ética login, QR, entrada, reconexão e telão. O QR abre a Ética. Um código da coleção do Lab RA não deve abrir uma sala na nova edição.

Rotas: `?tripulacao=1` entrada · `?professor=1` professor · `?sala=CÓDIGO` participante · `?telao=CÓDIGO` telão · `/simulador/` ensaio para docente autorizado que já criou uma sala própria ainda não iniciada. O endereço anterior `?simulador=1` mantém a mesma proteção.

## Fechamento da Tripulação

O documento de andamento em `pub/barcoN` guarda apenas o número da versão da síntese. A síntese escrita segue pelo caminho existente `salasEtica/{sala}/visoes/sintese-{uid}`, com o campo `uid` do participante vinculado pelo painel do professor. O texto só é distribuído após o envio do comando. O fechamento continua disponível se a leitura dessa cópia falhar. O rascunho pessoal nunca é enviado. No emulador, confira que uma pessoa só lê a própria cópia. Ao trocar de aparelho, confirme o código mostrado ao participante e verifique a revogação da cópia anterior.

A verificação local usa as regras do repositório. Para uso com turmas, confira as regras ativas do projeto e as contas autorizadas. Não sobrescreva as regras compartilhadas com o Lab RA.
