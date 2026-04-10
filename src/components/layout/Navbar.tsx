'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import styles from './Navbar.module.css'

export default function Navbar() {
  const { user, profile, signOut } = useAuth()
  const { totalItems } = useCart()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`${styles.header} ${scrolled ? styles.scrolled : ''}`} role="banner">
      <nav className={styles.nav} aria-label="Navegação principal">
        <div className={styles.logo}>
          <Link href="/" aria-label="Início - Zaidan Credits">
            <span className={styles.logoText}>ZAIDAN</span>
            <span className={styles.logoAccent}>CREDITS</span>
          </Link>
        </div>

        {/* Desktop nav */}
        <ul className={styles.navLinks} role="list">
          <li><Link href="/" className={styles.navLink}>Início</Link></li>
          <li><Link href="/#produtos" className={styles.navLink}>Loja de WCoins</Link></li>
          {user ? (
            <>
              <li><Link href="/perfil" className={styles.navLink}>Meu Perfil</Link></li>
              {profile?.role === 'admin' && (
                <li><Link href="/admin" className={styles.navLink}>Admin</Link></li>
              )}
            </>
          ) : (
            <>
              <li><Link href="/login" className={styles.navLink}>Login</Link></li>
              <li><Link href="/registro" className="btn-primary btn-sm">Registrar</Link></li>
            </>
          )}
        </ul>

        <div className={styles.actions}>
          {/* Ícone do carrinho */}
          <Link href="/carrinho" className={styles.cartBtn} aria-label={`Carrinho com ${totalItems} itens`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
            </svg>
            {totalItems > 0 && (
              <span className={styles.cartBadge} aria-live="polite">{totalItems}</span>
            )}
          </Link>

          {/* Logout */}
          {user && (
            <button onClick={signOut} className={styles.logoutBtn} aria-label="Sair da conta">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </button>
          )}

          {/* Mobile menu */}
          <button
            className={styles.menuToggle}
            onClick={() => setMenuOpen(v => !v)}
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menuOpen}
          >
            <span className={menuOpen ? styles.menuIconOpen : undefined} />
          </button>
        </div>
      </nav>

      {/* Mobile menu dropdown */}
      {menuOpen && (
        <div className={styles.mobileMenu} role="navigation" aria-label="Menu mobile">
          <Link href="/" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>Início</Link>
          <Link href="/#produtos" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>Loja de WCoins</Link>
          <Link href="/carrinho" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>Carrinho {totalItems > 0 && `(${totalItems})`}</Link>
          {user ? (
            <>
              <Link href="/perfil" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>Meu Perfil</Link>
              {profile?.role === 'admin' && (
                <Link href="/admin" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>Admin</Link>
              )}
              <button onClick={() => { signOut(); setMenuOpen(false) }} className={styles.mobileLink}>Sair</button>
            </>
          ) : (
            <>
              <Link href="/login" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>Login</Link>
              <Link href="/registro" className={styles.mobileLink} onClick={() => setMenuOpen(false)}>Registrar</Link>
            </>
          )}
        </div>
      )}
    </header>
  )
}
