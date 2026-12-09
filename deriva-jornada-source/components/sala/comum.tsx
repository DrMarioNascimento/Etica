'use client'

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { BASE } from '@/lib/asset'

export const esc = (s: string) => s

export const urlEntrada = (codigo: string) => `${window.location.origin}${BASE}/?sala=${codigo}`
export const urlTelao = (codigo: string) => `${window.location.origin}${BASE}/?telao=${codigo}`

export function Qr({ texto, className = '' }: { texto: string; className?: string }) {
  const [svg, setSvg] = useState('')
  useEffect(() => {
    QRCode.toString(texto, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#0d1b2a', light: '#ffffff' } }).then(setSvg)
  }, [texto])
  return (
    <div
      role="img"
      aria-label="QR Code para entrar na sala"
      className={`rounded-xl bg-white p-1 [&>svg]:h-full [&>svg]:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}

/** Cartão do padrão de entrada (Participar / Conduzir). */
export function Cartao({ children, escuro = false }: { children: React.ReactNode; escuro?: boolean }) {
  return (
    <section
      className={`flex flex-col gap-3 rounded-2xl border p-4 shadow-[inset_0_1px_0_#ffffff22,0_5px_0_var(--edge),0_10px_18px_#0006] ${escuro ? 'bg-[#101c2c] border-white/15' : 'bg-card'}`}
    >
      {children}
    </section>
  )
}

export function Topo({ rotulo, titulo }: { rotulo: string; titulo: string }) {
  return (
    <header className="flex items-center gap-3">
      <div>
        <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase">{rotulo}</p>
        <h1 className="font-heading text-3xl leading-none font-bold">{titulo}</h1>
      </div>
    </header>
  )
}

export function Pagina({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 py-6">{children}</main>
  )
}

/** Botão do professor: roxo, com cadeado (padrão dos jogos de sala). */
export function BotaoProfessor({ onClick, href, children }: { onClick?: () => void; href?: string; children?: React.ReactNode }) {
  const cls =
    'flex w-full flex-col items-center justify-center gap-0.5 rounded-xl border border-white/25 bg-[linear-gradient(180deg,#8b6be0,#5b3fb0)] px-4 py-3 text-white shadow-[inset_0_1px_0_#ffffff55,0_4px_0_#2d1c66,0_8px_14px_#0007] active:translate-y-[3px] active:shadow-[inset_0_2px_4px_#0005,0_1px_0_#2d1c66]'
  const conteudo = (
    <>
      <span className="flex items-center gap-2 text-base font-semibold">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${BASE}/icons/cadeado.webp`} alt="" width={32} height={32} className="h-8 w-8" />
        {children ?? 'Entrar como professor'}
      </span>
      <small className="text-xs text-white/80">Só o Professor tem a chave</small>
    </>
  )
  return href ? (
    <a href={href} className={cls}>
      {conteudo}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {conteudo}
    </button>
  )
}

export function Icone({ nome, tam = 40 }: { nome: string; tam?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${BASE}/icons/${nome}.webp`} alt="" width={tam} height={tam} style={{ width: tam, height: tam }} />
}
