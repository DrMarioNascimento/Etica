import type { FirebaseOptions } from 'firebase/app'
import { asset } from '@/lib/asset'

export function salaTesteAtiva() {
  try {
    return localStorage.getItem('SALA_FALSA') === '1'
  } catch {
    return false
  }
}

let pendente: Promise<FirebaseOptions | null> | undefined
export function configuracaoSalaEtica(): Promise<FirebaseOptions | null> {
  if (typeof window === 'undefined') return Promise.resolve(null)
  return pendente ??= (async () => {
    try {
      const r = await fetch(asset('/sala-config.json'), { cache: 'no-store' })
      if (!r.ok) return null
      const data = await r.json()
      if (!data || ['apiKey', 'projectId', 'authDomain', 'appId'].some(k => typeof data[k] !== 'string' || !data[k].trim())) return null
      // Configuração explícita da edição. A separação das salas ocorre na coleção salasEtica.
      if (data.edicao !== 'etica') return null
      return data as FirebaseOptions
    } catch {
      return null
    }
  })()
}
