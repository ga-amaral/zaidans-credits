'use client'

import { useState } from 'react'
import styles from './FAQ.module.css'

const items = [
  {
    q: 'Quanto tempo demora para receber meus WCoins?',
    a: 'Na maioria das vezes a liberação é quase imediata após a confirmação do pagamento. Em casos específicos, pode levar alguns minutos.',
  },
  {
    q: 'Onde vejo o código de WCoin que comprei?',
    a: "Basta acessar a área 'Meu Perfil' depois de logado. Lá ficam listadas todas as compras e os códigos correspondentes.",
  },
  {
    q: 'Preciso informar meu WhatsApp?',
    a: 'Sim, pedimos seu número com WhatsApp para agilizar qualquer suporte ou confirmação de dados, se necessário.',
  },
  {
    q: 'Os pagamentos são seguros?',
    a: 'Sim. Utilizamos provedores de pagamento certificados e nenhum dado financeiro é armazenado em nossos servidores.',
  },
]

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(null)

  return (
    <section className={styles.section} aria-label="Perguntas frequentes">
      <div className="container">
        <div className="section-header">
          <h2 className="heading-lg"><span className="gradient-blue">Perguntas</span> frequentes</h2>
        </div>

        <dl className={styles.list}>
          {items.map((item, i) => (
            <div key={i} className={`${styles.item} ${open === i ? styles.itemOpen : ''}`}>
              <dt>
                <button
                  onClick={() => setOpen(open === i ? null : i)}
                  aria-expanded={open === i}
                  className={styles.question}
                  id={`faq-q-${i}`}
                >
                  {item.q}
                  <span className={styles.icon} aria-hidden="true">{open === i ? '−' : '+'}</span>
                </button>
              </dt>
              <dd
                className={styles.answer}
                aria-labelledby={`faq-q-${i}`}
                hidden={open !== i}
                id={`faq-a-${i}`}
              >
                {item.a}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
