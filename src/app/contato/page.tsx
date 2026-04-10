import type { Metadata } from 'next'
import Link from 'next/link'
import styles from '../legal.module.css'

export const metadata: Metadata = {
  title: 'Contato - Zaidan Credits',
}

export default function ContactPage() {
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <Link href="/" className={styles.back}>← Voltar para início</Link>
        <h1 className="heading-lg" style={{ marginBottom: 8 }}>Contato</h1>
        <p className={styles.date}>Estamos aqui para ajudar!</p>
        <div className={styles.content}>
          <h2>Suporte via WhatsApp</h2>
          <p>A forma mais rápida de falar conosco é pelo WhatsApp. Clique no botão abaixo para iniciar uma conversa.</p>
          <div style={{ marginTop: 20 }}>
            <a
              href="https://wa.me/553192837270"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
              style={{ display: 'inline-flex' }}
            >
              Falar no WhatsApp
            </a>
          </div>
          <h2>Horário de atendimento</h2>
          <p>Segunda a sábado, das 9h às 22h (horário de Brasília).</p>
          <h2>Tempo de resposta</h2>
          <p>Respondemos a maioria das mensagens em até 30 minutos durante o horário de atendimento.</p>
        </div>
      </div>
    </div>
  )
}
