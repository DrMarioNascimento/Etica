import Image from 'next/image'
import { Wind } from 'lucide-react'
import { GameIcon, type IconName } from './game-icon'
import { asset } from '@/lib/asset'

interface StageBannerProps {
  status: string
  wind: string
  eyebrow: string
  title: string
  subtitle: string
  tags: string[]
  coordinates: string
  image?: string
  imageAlt?: string
  imagePosition?: string
  emblem?: IconName
}

export function StageBanner({
  status,
  wind,
  eyebrow,
  title,
  subtitle,
  tags,
  coordinates,
  image = asset('/images/ilha-recomeco.webp'),
  imageAlt = 'Ilha coberta de palmeiras ao entardecer, com uma cabana de palha e um barco encalhado na areia, e montanhas na névoa ao fundo',
  imagePosition = 'object-[80%_50%]',
  emblem,
}: StageBannerProps) {
  return (
    <section className="border-border relative isolate overflow-hidden rounded-2xl border" aria-label={title}>
      <div className="relative h-60">
        <Image
          src={image}
          alt={imageAlt}
          fill
          priority
          className={`object-cover ${imagePosition}`}
          sizes="(max-width: 448px) 100vw, 448px"
        />
        {emblem && (
          <GameIcon
            name={emblem}
            size={168}
            className="absolute top-9 right-3 h-auto w-40 drop-shadow-[0_10px_14px_rgba(0,0,0,0.55)]"
          />
        )}
        <div
          className="from-background via-background/10 absolute inset-0 bg-gradient-to-t to-transparent"
          aria-hidden="true"
        />
        <p className="bg-background/60 border-border absolute top-3 left-3 flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium tracking-[0.16em] uppercase backdrop-blur">
          <span className="bg-primary size-1.5 rounded-full" aria-hidden="true" />
          {status}
        </p>
        <div className="absolute inset-x-3 bottom-8 flex items-end justify-between gap-2">
          <p className="text-foreground/80 flex items-center gap-1.5 text-xs">
            <Wind className="size-4" aria-hidden="true" />
            {wind}
          </p>
          <p
            className="text-foreground/70 text-[11px] tracking-[0.14em] tabular-nums"
            aria-label={`Coordenadas: ${coordinates}`}
          >
            {coordinates}
          </p>
        </div>
      </div>

      <div className="bg-background relative -mt-6 flex flex-col gap-2 px-4 pb-4">
        <p className="text-foreground/75 text-xs font-medium tracking-[0.18em] uppercase">{eyebrow}</p>
        <h2 className="font-heading text-4xl leading-none font-semibold text-balance">{title}</h2>
        <p className="text-foreground/85 text-sm leading-relaxed text-pretty">{subtitle}</p>
        <ul className="text-foreground/75 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <li className="flex items-center gap-2">
            <GameIcon name="ancora" size={24} className="h-5 w-auto" />
            {tags[0]}
          </li>
          {tags.slice(1).map((t) => (
            <li key={t} className="flex items-center gap-3">
              <span className="bg-foreground/50 size-1 rounded-full" aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
