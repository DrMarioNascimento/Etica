# Testes locais de acesso às salas de Ética

A suíte cria um processo local do emulador Firestore para cada modalidade, usa contas fictícias e encerra o processo ao final. Não exige login, credenciais, chave de serviço ou acesso aos projetos da universidade.

## Execução

Use Node.js 22 ou mais recente, Java 21 e o emulador Firestore. A versão testada foi 1.19.8. Se o arquivo não estiver no local padrão da CLI, defina a variável `FIRESTORE_EMULATOR_JAR` com o caminho completo do arquivo JAR.

Instale as dependências somente nesta pasta. Depois indique a modalidade e a cópia das regras que deseja testar.

```sh
npm ci --ignore-scripts
node testar-regras.mjs comite /caminho/Comite-Etica-Profissional/firestore.rules
node testar-regras.mjs deriva /caminho/Etica/deriva-jornada-source/firebase/firestore.rules
node testar-regras.mjs vila /caminho/lab-ra/mosaico-vila/firebase/firestore.rules
```

Para rodar as três modalidades com `npm test`, disponibilize nessa pasta as cópias locais `comite.rules`, `deriva.rules` e `vila.rules`. Mantenha os arquivos privados fora do repositório público.

## Cobertura

A suíte verifica exemplos de acesso permitido e recusado para criação e administração da sala, listagem, armazenamento de casos, memória do professor, publicação coletiva, resposta individual, validade dos pedidos, registro de presença e encerramento da sala. Para o DERIVA verifica também a separação das coleções das edições Ética e Lab RA.

| Atividade | Verificações | Repositório e revisão que serviram de referência |
| --- | ---: | --- |
| Comitê | 54 | Comite-Etica-Profissional, a4710e8 |
| DERIVA | 60 | Etica, c6faeee |
| Vila | 54 | lab-ra, 555f2eb |

O resultado vale para os arquivos analisados. A suíte não confirma as regras ativas no servidor, a autenticação real, a configuração dos domínios ou o conteúdo que a aplicação decide publicar. Um documento coletivo acessível pelo código deve conter apenas o que a turma pode receber.
