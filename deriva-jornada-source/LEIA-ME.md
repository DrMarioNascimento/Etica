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

## Revisão de manutenção — 12/12/2026

- A [base ética e escrita](docs/BASE_ETICA_E_ESCRITA.md) e as [regras de sala](docs/SALA.md) orientam alterações no código e nas narrativas.
- O [mapa mental da edição](../assets/mapas/deriva-etica.webp) está disponível na seção de mapas do portal de Ética.
- A configuração `next.config.mjs` exporta um site estático e usa `NEXT_PUBLIC_BASE_PATH`. Como `ignoreBuildErrors` está habilitado, um build sozinho não comprova a correção de tipos: convém executar `pnpm exec tsc --noEmit` e os scripts de auditoria pertinentes antes de publicar.
- A revisão atual conferiu a documentação e o código existente; não executou novamente a compilação, os testes de partida ou as sessões reais com Firebase.
