import type { Metadata } from 'next'
import { Inter, Sora, JetBrains_Mono } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })
// Marca GM tec (brandbook v3): Sora para marca e títulos, JetBrains Mono para dados.
const sora = Sora({ subsets: ['latin'], weight: ['300', '400', '600', '700'], variable: '--font-display' })
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' })

export const metadata: Metadata = {
  metadataBase: new URL('https://gmeco.com.br'),
  title: {
    default: 'GM tec',
    template: '%s · GM tec',
  },
  description: 'Gabriel Moraes Tecnologia. Tecnologia que trabalha por você.',
  openGraph: {
    title: 'GM tec',
    description: 'Tecnologia que trabalha por você.',
    url: 'https://gmeco.com.br',
    siteName: 'GM tec',
    locale: 'pt_BR',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR" className={`${sora.variable} ${mono.variable}`}>
      <body className={inter.className}>{children}</body>
    </html>
  )
}
