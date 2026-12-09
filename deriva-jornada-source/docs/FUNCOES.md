# DERIVA — Funções, telas e tarefas (desenho fechado em 05/12/2026)

Este documento fecha o que cada função faz no mar e na ilha, e a tela que decorre disso. Nada aqui foi implementado ainda: é o desenho aprovado em conversa com o Prof. Mário e completado por mim durante a noite. Pontos que eu decidi sozinho estão marcados com **[decidi]** para ele conferir ao acordar.

## 1. Princípios (vieram da conversa)

1. A tarefa vem antes da tela. A tela decorre das tarefas e do espaço que sobra.
2. Ninguém fica ocioso. Cada função tem algo para fazer **durante** a hora, não só antes dela.
3. Informação separada por função gera conversa. Quem vê o quê não é igual, e a fala entre as pessoas supre o que a tela esconde.
4. A cadência dos remos é o que desvia o barco, como num barco real. Não existe leme.
5. O capitão sabe o que decide e o que chega até ele. Não sabe tudo.
6. Na ilha, o que o capitão delega o jogador **faz de fato** no celular.

## 2. Funções no mar (4 funções, 5 jogadores)

| Função | Jogadores | Resumo |
|---|---|---|
| Capitão | 1 | Decide, ordena, recebe avisos. Já está estabelecido. |
| Remo e casco | 2 | Dois remos (esquerdo e direito). Um dos dois pode sair para consertar o casco. |
| Navegação | 1 | Vê o rumo e o desvio, guia os remadores, lê carta ou luneta, avisa o grupo. |
| Provisões e cuidado | 1 | Vê todas as barras e o estoque, cuida de cada pessoa, responde pedidos. |

Com menos jogadores: 4 jogadores → um só com Remo e casco (os dois remos; consertar = parar de remar na hora); 3 → Capitão, Remo e casco, Navegação com Provisões somadas a quem tiver menos carga (conferir com `sala-check`). **[decidi]** a fusão para 3 jogadores segue a mesma lógica de hoje: a função mais leve acumula a de Provisões.

## 3. A hora no mar: a janela de remadas (sem relógio)

O guia do projeto proíbe cronômetro, contagem regressiva e urgência de interface. Por isso a janela **não é medida em segundos**: é medida em **remadas** **[decidi]**.

1. **Preparar:** o capitão decide a hora (rota, ordens). Cada função ajusta o que quiser: ritmo, tipo de remo, foco da Navegação, cota.
2. **"Remar":** o capitão aperta e a janela abre. A hora tem um número fixo de remadas por lado (por exemplo 16). Cada toque do remador conta uma remada, e a barra mostra quantas faltam. Não há contagem de tempo na tela.
3. **A janela fecha** quando os dois remos completam as remadas, ou quando o capitão a encerra. Quem conserta tem o mesmo tipo de meta: um número de golpes de esgotar, ou de encaixes.
4. **Resultado:** a hora resolve com o desempenho (regularidade e diferença entre os lados). O relatório sai como hoje.

Quem não tocar fica com o desempenho mínimo (bônus de regularidade zero, e as remadas faltantes completadas no ritmo mais lento). Nenhuma pessoa trava a sala. O capitão pode encerrar a janela quando quiser, e cada função tem um botão "Terminei" para dizer que acabou o que faria.

Não há cor de acerto ou erro nos toques: a regularidade aparece só como a própria barra de cadência, sem verde nem vermelho.

## 4. Remo e casco

### Tarefas
- **Remo:** escolhe o tipo de remo, o ritmo da hora e marca a **cadência** tocando durante a janela.
- **Desvio:** a diferença entre as remadas dos dois lados (golpes por janela) desvia o barco. Remos de tipos diferentes também geram diferença. A regularidade dos toques (intervalos parecidos com o ritmo escolhido) dá até **+10% de avanço** **[decidi]**. A regularidade conta como bônus pequeno, nunca como castigo grande.
- **Sem ver o rumo:** quem rema está de costas para o caminho. Vê só a sua barra e o próprio esforço. Quem vê o desvio é a Navegação, que guia pela voz.
- **Sair para consertar o casco:** botão que alterna. Ao apertar, acendem os botões do casco e apagam os do remo. O parceiro ganha os **dois remos** na hora, com as duas barras. O mesmo botão vira "Voltar ao remo". Só um sai por vez; o botão do outro mostra "Fulano está consertando".
- **Conserto:** esgotar (toques, até 15 de água por hora, quantidade segue os toques), vedar (1 madeira) ou reforçar (2 madeiras, casco +6). Uma ação por hora, como hoje.
- **Quem assumiu os dois remos** avança menos, cansa mais e controla pior o desvio (cada lado recebe metade dos toques possíveis).
- **Pedir madeira** a Provisões e **avisar o capitão** quando a fissura abre ou a água sobe.

### Tipos de remo e ferramentas
- Remos **[decidi]**: longo (avança mais com correnteza a favor, cansa mais, vai mal em mar agitado) e curto (avança menos, gasta pouco). Um terceiro tipo fica para depois dos testes.
- Ferramentas do casco: balde (rápido, tira pouco por toque), bomba manual (tira mais por toque, pede ritmo constante), cunha e calafeto (veda).
- Desgaste **[decidi]**: forçar um remo com energia baixa pode rachá-lo; rachado, rende menos até ser consertado (conserto = madeira de Provisões).
- Quantos remos e ferramentas vão a bordo depende do **Embarque**, com espaço limitado (a confirmar com o Prof.; ver seção 9).

### Tela (celular em pé)
```
┌─────────────────────────────┐
│ DERIVA · Ponto 2 de 3   (i) │  ← cabeçalho fixo de sempre
│ [Ilha][Gente][Estoque][Barco][Diário]
├─────────────────────────────┤
│ faixa da rota (avanço)      │  ← sem mostrar o rumo
├──────────────┬──────────────┤
│  REMO ESQ.   │  REMO DIR.   │
│  ▮▮▮▮▯▯      │  ▮▮▮▯▯▯      │  ← barra de cadência (só a sua; a do
│  [remo longo]│  [remo curto]│    parceiro não aparece)
│  ( puxar )   │  ( puxar )   │  ← toque grande, aceso só no remo ativo
├──────────────┴──────────────┤
│ ritmo: tranquilo·constante·intenso
├─────────────────────────────┤
│ ferramentas: balde bomba cunha  (apagadas) │
│ esgotar · vedar · reforçar      (apagados) │
├─────────────────────────────┤
│ [ Sair para consertar o casco ]  ← fixo embaixo, vira "Voltar ao remo"
└─────────────────────────────┘
```
Todos os botões existem sempre; só acendem e apagam. Nada muda de tamanho nem de lugar.

## 5. Navegação

### Tarefas
- Lê o **rumo e o desvio** em tempo real na janela e **guia os remadores pela voz** ("mais forte na esquerda", "agora igual").
- Opcional **[decidi]**: três botões "mais esquerda / mais direita / igual" que fazem um pulso de cor na tela dos remadores, para sala barulhenta. A conversa continua sendo o principal.
- Escolhe **carta** (correnteza, rota, chegada estimada) ou **luneta** (fissura, ondas, recifes). Uma deixa a outra cega, como hoje.
- **Avisa o grupo** com frases prontas (sem texto livre). O aviso, ou a escolha de não avisar, entra no diário.
- **Propõe a rota** nas decisões de caminho; o capitão aceita ou não.

### Tela
```
┌─────────────────────────────┐
│ bússola grande com o desvio │  ← agulha viva durante a janela
│ rumo: 4° para a esquerda    │
├─────────────────────────────┤
│ [ Carta ]  [ Luneta ]       │  ← foco (um apaga o outro)
│ leitura do foco (cards)     │
├─────────────────────────────┤
│ Avisar:  [frases prontas]   │
│ [mais esq.][igual][mais dir.]│  ← pulso para os remadores (opcional)
│ [ Propor rota ]             │
└─────────────────────────────┘
```

## 6. Provisões e cuidado

### Tarefas
- Vê as barras de **todos** e o estoque. Quem pede, ou quem ela percebe que precisa, recebe na hora, vendo a barra e a função da pessoa.
- **Responde pedidos** de água e ração (um toque) e pode **oferecer** sem ser pedida.
- **Cota padrão** **[decidi]**: abre pronta ("igual para todos") e ela só mexe quando quiser. Isso alivia a tela mais densa do jogo.
- **Repouso** e **conversa** como hoje.
- **Segurar:** o capitão pode ordenar que ela segure o estoque. Se ela der mesmo assim, há **tensão no ar** (sobe a tensão do grupo e o diário registra).
- O capitão **não tem mais** botões soltos de dar água e ração no mar.

### Tela
```
┌─────────────────────────────┐
│ estoque: água ▮▮▮▯  ração ▮▮▯  madeira ▮▯ │
│ [ SEGURAR — capitão pediu ] (faixa só quando houver ordem)
├─────────────────────────────┤
│ pedidos (bandeja)           │  ← cada pedido: quem, função, barra, [dar][negar]
├─────────────────────────────┤
│ Gente (cartas com as barras)│  ← toque na carta: dar água · dar ração ·
│                             │    repouso · conversar
├─────────────────────────────┤
│ cota padrão [mudar]         │
└─────────────────────────────┘
```

## 7. Capitão

Mantém o que tem. Mudanças: recebe **avisos** (Navegação, Casco), **ordena segurar** a Provisões, **decide** a rota proposta, abre a janela com "Remar!", pode encerrar a janela. Perde os botões de dar água e ração no mar. Na ilha, mantém os botões de Água +20 e Ração +20, como no jogo solo.

## 8. Diário e privacidade

- Cada entrada passa a guardar **autor** (`quem`), **função** (para cor e ícone fixos no bloco de notas do barco) e **quem pode ler** (`leitores`).
- Leem a entrada: o autor, o destinatário e quem a decisão afeta diretamente. O **capitão lê o que decide, o que ordena e o que chega até ele**; não lê cadência, esgotar por toque, cota de Provisões, pedidos ou conversas entre outros.
- **Motim:** o pedido entra no diário de quem apoia e dos outros tripulantes. O capitão só lê quando a votação abre; se for barrado antes, ele nunca fica sabendo.
- Avisos da Navegação, e a escolha de não avisar, entram no diário com hora, autor e destino, para que ninguém diga depois "eu falei".
- Regras de visibilidade já em vigor (barras, casco, estoque) continuam. O casco e a água no barco passam a ser vistos pelo capitão e pelos **dois** com Remo e casco.
- O desenho final do diário (recorte por trajeto ou inteiro, formato de bloco de notas) fica para o fim.

## 9. Ilha: tarefas feitas de fato

Hoje o capitão delega e a tarefa resolve sozinha com o passar das horas. Passa a ser assim: a pessoa delegada **faz a atividade no próprio celular**, uma rodada curta por hora da tarefa, sem relógio: ela acaba quando a atividade acaba **[decidi]**.

| Tarefa | O que o jogador faz | Resultado |
|---|---|---|
| Cortar madeira | Golpes de machado: toca quando a marca passa pela zona certa; erra se tocar cedo ou tarde | Até 4 madeiras |
| Recolher madeira caída | Procurar gravetos numa cena e tocar nos que acha | 1 madeira (mais se achar todos) |
| Colher alimento (próximo/distante) | Cesto e cena de frutas: tocar só nas maduras; as verdes não valem. Distante = cena maior e mais frutas | Até 4 ou 7 rações |
| Pescar **(nova)** | Linha na água: esperar, tocar quando a boia mexer (fisgar) sem puxar cedo | Rações, variando com o clima |
| Buscar água | Encher o pote segurando até a marca; no caminho de volta, tocar passos alternados sem derramar | Até 5 porções |
| Reparar e reforçar o casco | Encaixar tábuas tocando nos pontos marcados na ordem | Casco +25 / reforço |
| Abrigo e fogueira | Sequências curtas (juntar, montar, acender; na fogueira, fricção em ritmo) | Estrutura pronta |

**Rendimento:** entre **40% e 120%** do valor atual **[decidi]**, conforme o desempenho; o fator da personagem continua. Quem ignora a rodada rende 40%. Assim ninguém é punido além do razoável, mas fazer de verdade compensa.

**Passagem da hora na ilha:** o botão de passar a hora só libera quando quem está em tarefa toca "Terminei", ou o capitão força ("sem esperar"), o que reduz o rendimento ao mínimo e sobe um pouco a tensão **[decidi]**.

Tarefas sem atividade própria (repousar, observar, conversar) seguem como hoje.

## 10. Ícones (3D, padrão do projeto)

Já existem e serão reaproveitados: machado, cesto, pesca, coco, agua-pote, cantil, reparo, casco-reforco, madeira, fogueira, bote-remos, luneta, bussola, fn-capitao, fn-navegacao, fn-provisoes, fn-remo. **Faltam** (prompts a gerar):

1. **Remo longo, pá larga**: remo de madeira clara com pá larga e achatada, fundo branco liso, estilo 3D cartoon polido, luz suave, sombra leve, sem texto.
2. **Remo curto e leve**: remo pequeno de madeira, pá estreita, mesmo estilo.
3. **Balde de madeira com água**: balde de tábuas e aros de metal, um pouco de água transbordando, mesmo estilo.
4. **Bomba manual de esgotar**: bomba de madeira e latão com alavanca, mesmo estilo.
5. **Cunha e calafeto**: cunha de madeira com um rolo de estopa e um pote de piche, mesmo estilo.
6. **Função "Remo e casco"** (ícone de função): dois remos cruzados com um martelo ao centro, mesmo estilo dos fn-*.
7. **Marcadores do diário** (cor e ícone por função): reaproveitar os fn-* sobre um círculo colorido; nenhum prompt novo.

## 11. Ordem de implementação sugerida

1. **Tipos e estado:** unificar `casco` em `remo` (função "Remo e casco", dois jogadores); estado dos dois remos; `leitores` e `quem` no diário; ajustar `sala-check` e o simulador para 5/4/3 jogadores.
2. **Janela de remadas** na travessia e resolução com desempenho, ainda com a tela atual.
3. **Tela de Remo e casco** (duas barras, botão de consertar) e **tela da Navegação** (bússola, guia, avisos).
4. **Cadeia de pedidos de provisões** (pedido, oferta, segurar, tensão) e **tela de Provisões**.
5. **Diário por leitor** e cor/ícone por função.
6. **Tarefas da ilha de fato**, uma atividade por vez, na ordem: madeira, comida, água, pesca, reparo, abrigo e fogueira.
7. Ícones novos conforme chegarem; até lá, provisórios.

Cada etapa publica e passa pelas rodadas de avaliação antes da próxima.

## 12. Para o Prof. conferir

- A janela por número de remadas (e não por segundos) e o bônus de 10% estão bons?
- Estoque visível só para capitão e Provisões (sua regra; a pergunta de abrir para todos ficou sem resposta).
- Embarque com espaço limitado para remos e ferramentas, ou tudo sempre a bordo?
- Rendimento da ilha entre 40% e 120%, com "sem esperar" do capitão custando tensão.
- A fusão para 3 jogadores (Provisões somada à função mais leve).

## 13. Conferência com as regras do projeto (`AGENTS.md` e guia de escrita)

- Sem cronômetro nem contagem regressiva: a janela é por remadas, as rodadas da ilha acabam com a atividade. Prazos só vêm do mundo.
- Sem cor de acerto ou erro: cadência, esgotar e atividades da ilha não pintam o toque de verde ou vermelho.
- O jogo não aponta o alvo: em Provisões, as cartas das pessoas aparecem sem ordenação e sem destaque de quem "precisa". Quem decide escolhe a pessoa.
- Textos de tela em segunda pessoa e sem marca de gênero: "Terminei", "Fulano está consertando" vira "{nome} está consertando"; nada de "pronto" ou "cansado".
- Ordem do capitão vale na hora, sem aceite; "segurar" é uma ordem, e dar mesmo assim gera tensão e registro, não bloqueio.
- Cada etapa roda `scene-check`, `audit-texts`, `playthrough` e `sala-check` antes de publicar.
