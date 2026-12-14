import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google'
import './globals.css'
import { asset } from '@/lib/asset'

const display = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-display',
})
const body = DM_Sans({ subsets: ['latin'], variable: '--font-body' })

export const metadata: Metadata = {
  title: 'DERIVA: Jornada entre Ilhas',
  description:
    'Uma tripulação, um barco quebrado e um mar que muda. Prepare a partida, atravesse e leia o diário e a Bússola ao final.',
  icons: { icon: `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/icon.svg` },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  colorScheme: 'dark',
  themeColor: "#0d1b2a",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable} bg-background dark`}>
      <body className="antialiased" style={{ ['--bg-img' as string]: `url(${asset('/images/abertura-ilha.webp')})` }}>
        {children}
        <footer data-assinatura-autoral="2026-12" style={{padding:'0.35rem 0.6rem',fontSize:'0.72rem',lineHeight:'1.4',textAlign:'center',opacity:0.85}}>© Prof. Mário César Nascimento, PhD · Ética Interativa</footer>
      </body>
    </html>
  )
}
