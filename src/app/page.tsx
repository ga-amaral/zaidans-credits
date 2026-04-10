import type { Metadata } from 'next'
import Hero from '@/components/landing/Hero'
import ProductGrid from '@/components/landing/ProductGrid'
import HowItWorks from '@/components/landing/HowItWorks'
import FAQ from '@/components/landing/FAQ'

export const metadata: Metadata = {
  title: 'Zaidan Credits - Compre WCoins para Mu Online em segundos',
  description: 'Loja rápida e segura para comprar WCoins de Mu Online. Receba o código na hora e acompanhe todo o histórico de compras.',
  keywords: ['WCoin', 'Mu Online', 'créditos', 'Zaidan Credits', 'loja de WCoin'],
}

export default function LandingPage() {
  return (
    <>
      <Hero />
      <ProductGrid />
      <HowItWorks />
      <FAQ />
    </>
  )
}
