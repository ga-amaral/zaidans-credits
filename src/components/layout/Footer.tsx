import Link from 'next/link'
import styles from './Footer.module.css'

export default function Footer() {
  return (
    <footer className={styles.footer} role="contentinfo">
      <div className={styles.inner}>
        <div className={styles.brand}>
          <span className={styles.logoText}>ZAIDAN</span>
          <span className={styles.logoAccent}>CREDITS</span>
          <p className={styles.disclaimer}>
            Zaidan Credits não é afiliado oficialmente à Webzen ou ao Mu Online.
            Todos os direitos pertencem aos seus respectivos donos.
          </p>
        </div>

        <nav className={styles.links} aria-label="Links do rodapé">
          <Link href="/politica-de-privacidade">Política de Privacidade</Link>
          <Link href="/termos-de-uso">Termos de Uso</Link>
          <Link href="/contato">Contato</Link>
        </nav>
      </div>

      <div className={styles.bottom}>
        <p>© {new Date().getFullYear()} Zaidan Credits. Desenvolvido por{' '}
          <a href="https://instagram.com/sougabrielamaral" target="_blank" rel="noopener noreferrer">
            Gabriel Amaral
          </a>
        </p>
      </div>
    </footer>
  )
}
