'use client'

import Link from 'next/link'
import styles from './Hero.module.css'

const bullets = [
  'Entrega rápida dos códigos de WCoin direto no seu perfil.',
  'Histórico completo de todas as compras que você já fez.',
  'Pagamentos seguros e automação para liberar seus créditos.',
]

export default function Hero() {
  const handleScroll = () => {
    document.getElementById('produtos')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className={styles.hero} aria-label="Apresentação Zaidan Credits">
      {/* Glowing orbs decorativos */}
      <div className={styles.orb1} aria-hidden="true" />
      <div className={styles.orb2} aria-hidden="true" />
      <div className={styles.grid} aria-hidden="true" />

      <div className={styles.content}>
        <div className={styles.badge}>
          <span className={styles.badgeDot} />
          Loja Oficial de WCoins
        </div>

        <h1 className={`heading-xl ${styles.title}`}>
          <span className="gradient-blue">ZAIDAN</span>
          <br />
          <span className={styles.titleWhite}>CREDITS</span>
        </h1>

        <p className={styles.subtitle}>
          Compre WCoins para Mu Online com segurança, rapidez e suporte dedicado.
        </p>

        <ul className={styles.bullets} role="list">
          {bullets.map((b, i) => (
            <li key={i} className={styles.bullet}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="8" fill="rgba(22,212,255,0.15)"/>
                <path d="M5 8l2 2 4-4" stroke="#16D4FF" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              {b}
            </li>
          ))}
        </ul>

        <div className={styles.actions}>
          <button onClick={handleScroll} className="btn-primary" aria-label="Ver pacotes de WCoin disponíveis">
            Ver pacotes de WCoin
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 5v14M5 12l7 7 7-7"/>
            </svg>
          </button>
          <Link href="/login" className="btn-secondary">
            Entrar na minha conta
          </Link>
        </div>
      </div>
    </section>
  )
}
