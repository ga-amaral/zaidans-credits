import type { Metadata, Viewport } from 'next'
import { AuthProvider } from '@/context/AuthContext'
import { CartProvider } from '@/context/CartContext'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import '@/styles/globals.css'

export const metadata: Metadata = {
  title: {
    template: '%s | Zaidan Credits',
    default: 'Zaidan Credits - Compre WCoins para Mu Online em segundos',
  },
  description: 'Loja rápida e segura para comprar WCoins de Mu Online. Receba o código na hora e acompanhe todo o histórico de compras.',
  keywords: ['WCoin', 'Mu Online', 'créditos', 'Zaidan Credits', 'loja de WCoin', 'comprar WCoin'],
  authors: [{ name: 'Gabriel Amaral', url: 'https://instagram.com/sougabrielamaral' }],
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Zaidan Credits',
    title: 'Zaidan Credits - Compre WCoins para Mu Online',
    description: 'Loja rápida e segura para comprar WCoins de Mu Online.',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0B1020',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <AuthProvider>
          <CartProvider>
            <Navbar />
            <main>{children}</main>
            <Footer />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
