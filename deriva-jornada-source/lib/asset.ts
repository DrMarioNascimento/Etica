// Prefixo de pasta para publicar no GitHub Pages (ex.: /deriva-jornada). Vazio em desenvolvimento.
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || ''
export const asset = (path: string) => `${BASE}${path}`
