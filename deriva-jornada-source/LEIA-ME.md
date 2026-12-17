# DERIVA — Jornada Ética entre Ilhas | Edição Ética Interativa

Cópia independente da edição Ética Interativa. Código, imagens, ícones, fontes e vídeo ficam neste repositório; não há dependência de mídia ou código do Lab RA. O modo de sala usa uma coleção separada no Firebase compartilhado, conforme [docs/FIREBASE.md](docs/FIREBASE.md). Next.js com exportação estática.

## Acesso e balanço de jornada

[Abrir o DERIVA Ética](https://etica.drmarionascimento.com.br/deriva-jornada/). O Solo é público. O modo Tripulação usa uma sala aberta com acesso docente autorizado e não compartilha salas com a edição do Lab RA. A entrada dos participantes é pelo fluxo da sala.

No fechamento, o jogador vê a meta, o resultado registrado e o progresso por trecho. As abas **Diário**, **Bússola** e **Reflexão** retomam escolhas e consequências, sem nota moral. As medidas de cobertura da Bússola mostram os episódios com evidência em relação aos observados; não são medidas de personalidade. A interface distingue o que a equipe decidiu do que o jogo registrou depois.

## Gerar a edição publicada

    pnpm install
    NEXT_PUBLIC_BASE_PATH=/deriva-jornada pnpm exec next build
    # copiar o conteúdo de out/ para ../deriva-jornada/

Diretrizes de autoria em `v0_memories/user/deriva-diretrizes.md`.
Scripts de auditoria: `scripts/audit-texts.ts`, `scripts/scene-check.ts`, `scripts/playthrough.ts`, `scripts/viability.ts` (rodar com tsx).
Esta pasta não substitui `deriva/` (versão 3D anterior).

Licença: [aviso da edição](LICENSE.md) e [licença do repositório](../LICENSE.md).

## Verificação de 17/12/2026

A compilação inclui a verificação de tipos. Para conferir o fechamento em grupo, rode `npx tsx scripts/sala-check.ts 5 4`. A suíte testa a edição pela pessoa no comando, a recusa de uma edição desatualizada e a ausência de cédulas e textos pessoais na projeção coletiva.

O Diário reúne os acontecimentos. A reflexão é opcional e fica na memória da tela. A Bússola pode ser aberta sem digitar. No modo Tripulação, o comando redige a síntese do barco em outro campo e confirma o envio. Cada integrante recebe uma cópia vinculada à sua identidade. A troca de aparelho requer a conferência do código pelo professor.

O painel docente conserva as decisões e as sínteses da sessão. Para mostrar a turma, projete o telão. Na atualização do site, prefira o intervalo entre aulas e recarregue cada tela antes de iniciar a próxima sessão.
