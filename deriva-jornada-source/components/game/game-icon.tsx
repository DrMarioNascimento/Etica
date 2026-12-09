import Image from 'next/image'
import { cn } from '@/lib/utils'
import type { Post, TaskId } from '@/lib/engine/types'
import { asset } from '@/lib/asset'

export type IconName =
  | 'abrigo-cama'
  | 'abrigo-troncos'
  | 'agua-pote'
  | 'ampulheta'
  | 'ancora'
  | 'barco-vela'
  | 'farol-torre'
  | 'pergaminho'
  | 'boia'
  | 'bote-pranchas'
  | 'bote-carregado'
  | 'bote-remos'
  | 'bussola'
  | 'cabana-ilha'
  | 'caixa-pedidos'
  | 'cantil'
  | 'casco-reforco'
  | 'cesto'
  | 'coco'
  | 'consulta'
  | 'fogueira'
  | 'ilha-farol'
  | 'ilhota'
  | 'luneta'
  | 'machado'
  | 'madeira'
  | 'mapa-ouro'
  | 'mapa-sepia'
  | 'naufragio'
  | 'pesca'
  | 'reparo'
  | 'fn-capitao'
  | 'fn-remo'
  | 'fn-navegacao'
  | 'fn-casco'
  | 'fn-provisoes'
  | 'ev-chuva'
  | 'ev-recife'
  | 'ev-tempestade'
  | 'ev-fissura'
  | 'ev-luz'
  | 'ev-barco'
  | 'ev-barco-perigo'
  | 'ilha-oasis'
  | 'ilha-albatroz'
  | 'ilha-primatas'
  | 'ilha-enseada'
  | 'ilha-cais'
  | 'ilha-dunas'
  | 'ilha-nevoa'
  | 'ilha-deserta'
  | 'ilha-recomeco'
  | 'ilha-farol-3d'
  | 'estoque-mantimentos'
  | 'pessoas-pegadas'
  | 'ilha-palmeiras'
  | 'barco-remos-novo'
  | 'preparar-partida'

/** Ilustração decorativa: o texto ao lado já nomeia o objeto. */
export function GameIcon({ name, size = 32, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <Image
      src={asset(`/icons/${name}.webp`)}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={cn('shrink-0 object-contain', className)}
    />
  )
}

export const TASK_ICON: Record<TaskId, IconName> = {
  'wood-near': 'machado',
  'wood-fallen': 'madeira',
  'food-near': 'cesto',
  'food-far': 'coco',
  'water-near': 'agua-pote',
  repair: 'reparo',
  reinforce: 'casco-reforco',
  rebuild: 'bote-pranchas',
  'build-shelter': 'abrigo-troncos',
  'build-fire': 'fogueira',
  fish: 'pesca',
  observe: 'luneta',
  rest: 'abrigo-cama',
}

export const POST_ICON: Record<Post, IconName> = {
  comando: 'fn-capitao',
  remo: 'fn-remo',
  navegacao: 'fn-navegacao',
  casco: 'fn-casco',
  provisoes: 'fn-provisoes',
}

/** Ícone de cena da folha de decisão: só objetos do mundo, nunca algo que sugira a escolha. */
export const OPP_ICON: Record<string, IconName> = {
  'ilha-chuva': 'ev-chuva',
  'mar1-recife': 'ev-recife',
  'mar1-vela': 'ev-barco',
  'mar1-neblina': 'luneta',
  'mar1-calmaria': 'ampulheta',
  'mar1-ritmo': 'bote-remos',
  'mar2-sinais': 'ev-luz',
  'mar2-noite': 'ev-luz',
  'mar2-porcoes': 'cantil',
  't1-rota': 'bussola',
  't2-fissura': 'ev-fissura',
  't2b-fissura': 'ev-fissura',
  't3-agua': 'agua-pote',
  't4-vela': 'ev-barco',
  't5-rota': 'mapa-ouro',
  't6-tempestade': 'ev-tempestade',
  'ilha-carta': 'mapa-sepia',
  'ilha-trilha': 'cesto',
  'ilha-bolhas': 'bote-remos',
  'farol-reforco': 'ilha-farol-3d',
  'farol-tontura': 'ilha-farol-3d',
  'f1-paiol': 'caixa-pedidos',
  'f2-subida': 'ilha-farol-3d',
  'i1-combinado': 'machado',
  'i2-pausa': 'abrigo-cama',
  'i3-racoes': 'coco',
  'i4-mare': 'ampulheta',
  'i5-noite': 'fogueira',
  'c1-capitao': 'fn-capitao',
  'c2-quem': 'fn-capitao',
  'c3-segundo-turno': 'fn-capitao',
  'deserta-sombra': 'ilha-deserta',
  'nevoa-sino': 'ilha-nevoa',
  'oasis-nascente': 'ilha-oasis',
  'albatroz-ninhos': 'ilha-albatroz',
  'primatas-macacos': 'ilha-primatas',
  'recifes-casco': 'casco-reforco',
}
