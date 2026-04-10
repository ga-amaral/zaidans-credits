'use client'

import { useState } from 'react'
import { useCart } from '@/context/CartContext'
import Modal from '@/components/ui/Modal'
import { useRouter } from 'next/navigation'
import { formatBRL } from '@/lib/utils'
import styles from './ProductCard.module.css'

interface Product {
  id: string
  name_pt: string
  description_pt: string
  amount_wcoin: number
  price_brl: number
  is_most_sold: boolean
}

export default function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart()
  const router = useRouter()
  const [showModal, setShowModal] = useState(false)

  const handleAdd = () => {
    addItem({
      productId: product.id,
      name: product.name_pt,
      price: product.price_brl,
      amountWcoin: product.amount_wcoin,
    })
    setShowModal(true)
  }

  return (
    <>
      <article
        className={`${styles.card} ${product.is_most_sold ? styles.featured : ''}`}
        aria-label={`Produto: ${product.name_pt}`}
      >
        {product.is_most_sold && (
          <div className={styles.mostSoldBadge} aria-label="Produto mais vendido">
            ⭐ Mais vendido
          </div>
        )}

        <div className={styles.icon} aria-hidden="true">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5z" stroke="#16D4FF" strokeWidth="1.5" strokeLinecap="round"/>
            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="#16D4FF" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </div>

        <h3 className={styles.name}>{product.name_pt}</h3>
        <p className={styles.description}>{product.description_pt}</p>

        <div className={styles.wcoinAmount}>
          <span className={styles.wcoinNumber}>{product.amount_wcoin.toLocaleString('pt-BR')}</span>
          <span className={styles.wcoinLabel}>WCoins</span>
        </div>

        <div className={styles.price}>{formatBRL(product.price_brl)}</div>

        <button
          onClick={handleAdd}
          className={`btn-primary ${styles.addBtn}`}
          aria-label={`Adicionar ${product.name_pt} ao carrinho`}
        >
          Adicionar ao carrinho
        </button>
      </article>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Produto adicionado ao carrinho"
      >
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: 1.6 }}>
          Seu pacote <strong style={{ color: '#fff' }}>{product.name_pt}</strong> foi adicionado ao carrinho. O que você deseja fazer agora?
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button
            onClick={() => { setShowModal(false); router.push('/carrinho') }}
            className="btn-primary"
          >
            Ir para o carrinho
          </button>
          <button onClick={() => setShowModal(false)} className="btn-secondary">
            Continuar comprando
          </button>
        </div>
      </Modal>
    </>
  )
}
