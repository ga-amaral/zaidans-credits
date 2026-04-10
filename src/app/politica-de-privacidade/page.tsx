import type { Metadata } from 'next'
import Link from 'next/link'
import styles from '../legal.module.css'

export const metadata: Metadata = {
  title: 'Política de Privacidade - Zaidan Credits',
}

export default function PrivacyPage() {
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <Link href="/" className={styles.back}>← Voltar para início</Link>
        <h1 className="heading-lg" style={{ marginBottom: 8 }}>Política de Privacidade</h1>
        <p className={styles.date}>Última atualização: 25/03/2026</p>
        <div className={styles.content}>
          <h2>1. Dados coletados</h2>
          <p>Coletamos seu e-mail, número de WhatsApp e histórico de compras para fornecer nossos serviços.</p>
          <h2>2. Uso dos dados</h2>
          <p>Seus dados são utilizados exclusivamente para autenticação, entrega de produtos e suporte ao cliente.</p>
          <h2>3. Armazenamento</h2>
          <p>Todos os dados são armazenados de forma segura em servidores protegidos com criptografia.</p>
          <h2>4. Compartilhamento</h2>
          <p>Não compartilhamos seus dados com terceiros, exceto quando exigido por lei.</p>
          <h2>5. Contato</h2>
          <p>Para dúvidas sobre privacidade, entre em contato através do WhatsApp ou e-mail de suporte.</p>
        </div>
      </div>
    </div>
  )
}
