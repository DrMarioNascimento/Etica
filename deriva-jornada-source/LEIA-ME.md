# DERIVA — Jornada Ética entre Ilhas | Edição Ética Interativa

Cópia independente da edição Ética Interativa. Código, imagens, ícones, fontes e vídeo ficam neste repositório; não há dependência de mídia ou código do Lab RA. O modo de sala usa uma coleção separada no Firebase compartilhado, conforme [docs/FIREBASE.md](docs/FIREBASE.md). Next.js com exportação estática.

Para gerar a pasta publicada:

    pnpm install
    NEXT_PUBLIC_BASE_PATH=/deriva-jornada pnpm exec next build
    # copiar o conteúdo de out/ para ../deriva-jornada/

Diretrizes de autoria em `v0_memories/user/deriva-diretrizes.md`.
Scripts de auditoria: `scripts/audit-texts.ts`, `scripts/scene-check.ts`, `scripts/playthrough.ts`, `scripts/viability.ts` (rodar com tsx).
Esta pasta não substitui `deriva/` (versão 3D anterior).
