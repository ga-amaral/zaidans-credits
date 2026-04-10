'use client'
/**
 * Cart Page - Zaidan Credits
 * Autor: Gabriel Amaral (https://instagram.com/sougabrielamaral)
 * Data: 26/03/2026 20:01
 */

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCart } from '@/context/CartContext'
import { useAuth } from '@/context/AuthContext'
import { formatBRL } from '@/lib/utils'
import styles from './page.module.css'
import Image from 'next/image'

export default function CartPage() {
  const { items, removeItem, updateQuantity, subtotal, clearCart } = useCart()
  const { user } = useAuth()
  const router = useRouter()
  const [couponCode, setCouponCode] = useState('')
  const [couponResult, setCouponResult] = useState<{ discount: number; type: string; message: string } | null>(null)
  const [couponError, setCouponError] = useState('')
  const [couponLoading, setCouponLoading] = useState(false)
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [checkoutStatus, setCheckoutStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle')
  const [pixData, setPixData] = useState<{ pixCode: string; checkoutUrl: string; orderId: string } | null>(null)

  const discount = couponResult
    ? couponResult.type === 'percentage'
      ? subtotal * (couponResult.discount / 100)
      : Math.min(couponResult.discount, subtotal)
    : 0

  const total = Math.max(0, subtotal - discount)

  const applyCoupon = async () => {
    if (!couponCode.trim()) return
    setCouponLoading(true)
    setCouponError('')
    setCouponResult(null)
    const res = await fetch('/api/coupon/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: couponCode.trim() }),
    })
    const data = await res.json()
    setCouponLoading(false)
    if (!res.ok || data.error) {
      setCouponError(data.error ?? 'Cupom inválido ou expirado.')
    } else {
      setCouponResult(data)
    }
  }

  const handleCheckout = async () => {
    if (!user) {
      router.push('/login?redirect=/carrinho')
      return
    }
    setCheckoutLoading(true)
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, couponCode: couponResult ? couponCode : null }),
    })
    const data = await res.json()
    setCheckoutLoading(false)
    if (res.ok && (data.pixCode || data.checkoutUrl)) {
      clearCart()
      setCheckoutStatus('success')
      setPixData(data)
    } else {
      if (data.error === 'incomplete_profile') {
        alert(data.message)
        router.push('/perfil')
      } else {
        alert(data.message || data.error || 'Erro ao processar o checkout.')
        setCheckoutStatus('error')
      }
    }
  }

  if (items.length === 0 && checkoutStatus !== 'success') {
    return (
      <div className={styles.emptyPage}>
        <div className={styles.emptyIcon} aria-hidden="true">🛒</div>
        <h1 className={styles.emptyTitle}>Seu carrinho está vazio</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
          Que tal escolher um pacote de WCoins?
        </p>
        <Link href="/#produtos" className="btn-primary">Ver pacotes</Link>
      </div>
    )
  }

  if (checkoutStatus === 'success' && pixData) {
    return (
      <div className={styles.emptyPage}>
        <div style={{ fontSize: '3rem', marginBottom: 16 }}>💰</div>
        <h1 className={styles.emptyTitle}>Pedido gerado!</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
          Escaneie o QR Code abaixo no app do seu banco para finalizar a compra.
        </p>

        {pixData.pixCode && (
          <div style={{ background: '#fff', padding: 16, borderRadius: 12, marginBottom: 24, alignSelf: 'center', boxShadow: '0 0 20px rgba(0,255,136,0.3)' }}>
            <img 
              src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(pixData.pixCode)}`} 
              alt="QR Code PIX" 
              width={200} 
              height={200}
            />
          </div>
        )}

        {pixData.pixCode && (
          <div style={{ width: '100%', maxWidth: 400, marginBottom: 24, textAlign: 'left' }}>
            <label className="form-label">PIX Copia e Cola:</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input 
                type="text" 
                className="form-input" 
                value={pixData.pixCode} 
                readOnly 
                style={{ flex: 1, fontFamily: 'monospace', fontSize: 12 }} 
              />
              <button 
                className="btn-primary" 
                onClick={() => {
                  navigator.clipboard.writeText(pixData.pixCode)
                  alert('PIX Copiado com sucesso!')
                }}
              >
                Copiar
              </button>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
          {pixData.checkoutUrl && (
            <a href={pixData.checkoutUrl} target="_blank" rel="noreferrer" className="btn-ghost">
              Pagar em nova janela
            </a>
          )}
          <Link href="/perfil" className="btn-primary">Ver meus Pedidos</Link>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <h1 className="heading-md" style={{ marginBottom: 32 }}>Seu carrinho</h1>

        <div className={styles.layout}>
          {/* Lista de itens */}
          <section className={styles.items} aria-label="Itens no carrinho">
            {items.map(item => (
              <div key={item.productId} className={styles.item}>
                <div className={styles.itemInfo}>
                  <p className={styles.itemName}>{item.name}</p>
                  <p className={styles.itemWcoin}>{item.amountWcoin.toLocaleString('pt-BR')} WCoins</p>
                </div>
                <div className={styles.itemActions}>
                  <div className={styles.qty}>
                    <button aria-label="Diminuir quantidade" onClick={() => updateQuantity(item.productId, item.quantity - 1)} disabled={item.quantity <= 1}>−</button>
                    <span>{item.quantity}</span>
                    <button aria-label="Aumentar quantidade" onClick={() => updateQuantity(item.productId, item.quantity + 1)}>+</button>
                  </div>
                  <p className={styles.itemTotal}>{formatBRL(item.price * item.quantity)}</p>
                  <button className="btn-danger btn-sm" onClick={() => removeItem(item.productId)} aria-label={`Remover ${item.name}`}>✕</button>
                </div>
              </div>
            ))}
          </section>

          {/* Resumo */}
          <aside className={styles.summary} aria-label="Resumo da compra">
            <h2 className={styles.summaryTitle}>Resumo da compra</h2>

            {/* Cupom */}
            <div className={styles.couponRow}>
              <input
                type="text"
                className="form-input"
                placeholder="Inserir cupom de desconto"
                value={couponCode}
                onChange={e => setCouponCode(e.target.value.toUpperCase())}
                aria-label="Código de cupom"
              />
              <button className="btn-ghost" onClick={applyCoupon} disabled={couponLoading}>
                {couponLoading ? '...' : 'Aplicar'}
              </button>
            </div>
            {couponError && <p className="form-error">{couponError}</p>}
            {couponResult && <p className="form-helper" style={{ color: '#34D399' }}>✓ Cupom aplicado com sucesso!</p>}

            <div className="divider" />

            <div className={styles.totals}>
              <div className={styles.totalRow}><span>Subtotal</span><span>{formatBRL(subtotal)}</span></div>
              {discount > 0 && <div className={styles.totalRow}><span>Desconto</span><span style={{ color: '#34D399' }}>-{formatBRL(discount)}</span></div>}
              <div className={styles.totalRow} style={{ fontWeight: 700, fontSize: '1.1rem', color: '#fff' }}>
                <span>Total</span><span>{formatBRL(total)}</span>
              </div>
            </div>

            <button
              className="btn-primary"
              style={{ width: '100%', justifyContent: 'center', marginTop: 20 }}
              onClick={handleCheckout}
              disabled={checkoutLoading}
              aria-label="Finalizar compra"
            >
              {checkoutLoading ? <span className="spinner" /> : 'Finalizar compra'}
            </button>

            {checkoutStatus === 'error' && (
              <p className="form-error" style={{ marginTop: 10, textAlign: 'center' }}>
                Não foi possível concluir o pagamento. Tente novamente.
              </p>
            )}

            {!user && (
              <p className={styles.loginHint}>
                Você precisará fazer <Link href="/login?redirect=/carrinho">login</Link> antes de finalizar.
              </p>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}
