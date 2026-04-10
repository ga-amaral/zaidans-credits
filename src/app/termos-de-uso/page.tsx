import type { Metadata } from 'next'
import Link from 'next/link'
import styles from '../legal.module.css'

export const metadata: Metadata = {
  title: 'Termos de Uso - Zaidan Credits',
}

export default function TermsPage() {
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <Link href="/" className={styles.back}>← Voltar para início</Link>
        <h1 className="heading-lg" style={{ marginBottom: 8 }}>Termos de Uso</h1>
        <p className={styles.date}>Última atualização: 25/03/2026</p>
        <div className={styles.content}>
          <h2>1. Aceitação dos termos</h2>
          <p>Ao utilizar a Zaidan Credits, você concorda com estes termos.</p>
          <h2>2. Uso permitido</h2>
          <p>O serviço é destinado exclusivamente a maiores de 18 anos para compra de WCoins para Mu Online.</p>
          <h2>3. Responsabilidade</h2>
          <p>Zaidan Credits não é afiliado à Webzen ou ao Mu Online. Todos os direitos do jogo pertencem aos seus respectivos donos.</p>
          <h2>4. Códigos WCoin</h2>
          <p>Os códigos são pessoais e intransferíveis. Não nos responsabilizamos por uso indevido de códigos compartilhados pelo usuário.</p>
          <h2>5. Pagamentos</h2>
          <p>Todos os pagamentos são finais. Em caso de problemas, entre em contato com o suporte.</p>
        </div>
      </div>
    </div>
  )
}
