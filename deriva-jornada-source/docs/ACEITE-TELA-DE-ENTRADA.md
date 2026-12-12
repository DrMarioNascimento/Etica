# Aceite técnico da tela de entrada · DERIVA Ética

- Alterações restritas ao modo Tripulação: duas caixas, entrada manual e direta pelo QR, criação explícita após login autorizado ou retomada de sala anterior, QR/código/link no painel, telão, sorteio sem repetição ao iniciar, pausa operacional sem mexer na mecânica, retirada confirmada e reentrada.
- O Solo mantém o mesmo motor, cenas e tela de jogo. A pausa de sala não cria cronômetro, não avança fase e não decide pela tripulação. Firebase, coleção da edição e regras implantadas permanecem os mesmos.
- O ensaio em `/simulador/` exige conta autorizada e uma sala própria de Tripulação configurada e ainda não iniciada. Não aparece na abertura. A URL anterior aplica o mesmo controle.
- Verificação: TypeScript e exportação Next. Chromium no build estático com transporte local de teste: porta docente e botão explícito de criação, QR e código, quatro participantes em abas distintas, confirmação e sorteio, início, pausa/retomada e expulsão seguida de reentrada na mesma sala. O fluxo local não comprova login Google real nem partida hospedada em múltiplos aparelhos.
