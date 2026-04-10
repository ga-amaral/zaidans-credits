'use client'
/**
 * Admin Page - Zaidan Credits
 * Autor: Gabriel Amaral (https://instagram.com/sougabrielamaral)
 * Data: 26/03/2026 19:32
 */

import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import Modal from '@/components/ui/Modal'
import { formatBRL, formatDate } from '@/lib/utils'
import styles from './page.module.css'

type Section = 'overview' | 'users' | 'coupons' | 'products' | 'settings'

interface KPI { totalFaturado: number; totalPendente: number; totalUsers: number; newUsers30d: number }
interface User { id: string; email: string; phone_whatsapp: string; role: string; is_blocked: boolean; created_at: string }
interface Coupon { id: string; code: string; description: string; discount_type: string; discount_value: number; expires_at: string | null; max_uses: number | null; current_uses: number; is_active: boolean }
interface Product { id: string; name_pt: string; description_pt: string; amount_wcoin: number; price_brl: number; is_most_sold: boolean; is_active: boolean }

const emptyProduct: Partial<Product> = { name_pt: '', description_pt: '', amount_wcoin: 0, price_brl: 0, is_most_sold: false, is_active: true }
const emptyCoupon: Partial<Coupon> = { code: '', description: '', discount_type: 'percentage', discount_value: 0, expires_at: null, max_uses: null, is_active: true }

export default function AdminPage() {
  const { profile, loading } = useAuth()
  const router = useRouter()
  const [section, setSection] = useState<Section>('overview')
  const [kpi, setKpi] = useState<KPI | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [searchUser, setSearchUser] = useState('')
  const [modalProduct, setModalProduct] = useState<Partial<Product> | null>(null)
  const [modalCoupon, setModalCoupon] = useState<Partial<Coupon> | null>(null)
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set())
  const [modalDelete, setModalDelete] = useState<string[] | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [settings, setSettings] = useState<{ [key: string]: string }>({})
  const [modalInfo, setModalInfo] = useState<{title: string, content: React.ReactNode} | null>(null)

  useEffect(() => {
    if (!loading && (!profile || profile.role !== 'admin')) router.replace('/')
  }, [profile, loading, router])

  const api = useCallback(async (path: string, opts?: RequestInit) => {
    const res = await fetch(path, { ...opts, headers: { 'Content-Type': 'application/json', ...opts?.headers } })
    return res.json()
  }, [])

  const loadSection = useCallback(async (s: Section) => {
    if (s === 'overview') {
      const data = await api('/api/admin/overview')
      setKpi(data)
    } else if (s === 'users') {
      const data = await api('/api/admin/users')
      setUsers(data.users ?? [])
    } else if (s === 'coupons') {
      const data = await api('/api/admin/coupons')
      setCoupons(data.coupons ?? [])
    } else if (s === 'products') {
      const data = await api('/api/admin/products')
      setProducts(data.products ?? [])
    } else if (s === 'settings') {
      const data = await api('/api/admin/settings')
      setSettings(data || {})
    }
  }, [api])

  useEffect(() => { if (profile?.role === 'admin') loadSection(section) }, [section, profile, loadSection])

  const handleUserAction = async (id: string, action: string, value: unknown) => {
    await api('/api/admin/users', { method: 'PATCH', body: JSON.stringify({ id, action, value }) })
    setMessage('Usuário atualizado!')
    loadSection('users')
    setTimeout(() => setMessage(''), 3000)
  }

  const saveProduct = async () => {
    setSaving(true)
    const method = modalProduct?.id ? 'PATCH' : 'POST'
    await api('/api/admin/products', { method, body: JSON.stringify(modalProduct) })
    setSaving(false)
    setModalProduct(null)
    loadSection('products')
    setMessage('Produto salvo!')
    setTimeout(() => setMessage(''), 3000)
  }

  const saveCoupon = async () => {
    setSaving(true)
    const method = modalCoupon?.id ? 'PATCH' : 'POST'
    await api('/api/admin/coupons', { method, body: JSON.stringify(modalCoupon) })
    setSaving(false)
    setModalCoupon(null)
    loadSection('coupons')
    setMessage('Cupom salvo!')
    setTimeout(() => setMessage(''), 3000)
  }

  const saveSettings = async () => {
    setSaving(true)
    const res = await api('/api/admin/settings', { method: 'POST', body: JSON.stringify(settings) })
    setSaving(false)
    if (res.error) {
      alert(`Erro: ${res.error}`)
    } else {
      setMessage('Configurações salvas permanentemente!')
      setTimeout(() => setMessage(''), 3000)
    }
  }

  const toggleProduct = async (p: Product) => {
    await api('/api/admin/products', { method: 'PATCH', body: JSON.stringify({ ...p, is_active: !p.is_active }) })
    loadSection('products')
  }

  const setMostSold = async (id: string) => {
    await api('/api/admin/products', { method: 'PATCH', body: JSON.stringify({ id, action: 'set_most_sold' }) })
    loadSection('products')
  }

  const handleBulkDelete = async () => {
    if (!modalDelete || modalDelete.length === 0) return

    setSaving(true)
    const res = await api('/api/admin/products', {
      method: 'DELETE',
      body: JSON.stringify({ ids: modalDelete })
    })

    if (res.error) {
      alert(res.error)
    } else {
      setMessage(`${modalDelete.length} produto(s) excluído(s)!`)
      setSelectedProducts(new Set(Array.from(selectedProducts).filter(id => !modalDelete.includes(id))))
      loadSection('products')
      setTimeout(() => setMessage(''), 3000)
    }
    setSaving(false)
    setModalDelete(null)
  }

  const toggleSelectProduct = (id: string) => {
    const next = new Set(selectedProducts)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelectedProducts(next)
  }

  const toggleSelectAllProducts = () => {
    if (selectedProducts.size === products.length) {
      setSelectedProducts(new Set())
    } else {
      setSelectedProducts(new Set(products.map(p => p.id)))
    }
  }

  const filteredUsers = users.filter(u =>
    u.email.toLowerCase().includes(searchUser.toLowerCase()) ||
    u.phone_whatsapp.includes(searchUser)
  )

  if (loading || !profile || profile.role !== 'admin') return null

  return (
    <div className={styles.page}>
      {/* Sidebar */}
      <nav className={styles.sidebar} aria-label="Navegação admin">
        <div className={styles.sidebarBrand}>
          <span className={styles.logoBlue}>ADMIN</span>
        </div>
        {([['overview','Visão geral'],['users','Usuários'],['coupons','Cupons'],['products','Produtos'],['settings','Configurações']] as const).map(([k, label]) => (
          <button
            key={k}
            className={`${styles.sidebarLink} ${section === k ? styles.active : ''}`}
            onClick={() => setSection(k)}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Main */}
      <main className={styles.main}>
        {message && <div className="alert alert-success" style={{ marginBottom: 20 }}>{message}</div>}

        {/* === OVERVIEW === */}
        {section === 'overview' && kpi && (
          <div>
            <h1 className="heading-md" style={{ marginBottom: 28 }}>Visão geral</h1>
            <div className={styles.kpiGrid}>
              <div className={styles.kpiCard}><div className={styles.kpiLabel}>Total faturado</div><div className={styles.kpiValue}>{formatBRL(kpi.totalFaturado)}</div></div>
              <div className={styles.kpiCard}><div className={styles.kpiLabel}>Pagamentos pendentes</div><div className={styles.kpiValue}>{formatBRL(kpi.totalPendente)}</div></div>
              <div className={styles.kpiCard}><div className={styles.kpiLabel}>Total de usuários</div><div className={styles.kpiValue}>{kpi.totalUsers}</div></div>
              <div className={styles.kpiCard}><div className={styles.kpiLabel}>Novos (últimos 30 dias)</div><div className={styles.kpiValue}>{kpi.newUsers30d}</div></div>
            </div>
          </div>
        )}

        {/* === USERS === */}
        {section === 'users' && (
          <div>
            <div className={styles.sectionHeader}>
              <h1 className="heading-md">Usuários</h1>
            </div>
            <div style={{ marginBottom: 16 }}>
              <input
                type="search"
                className="form-input"
                placeholder="Buscar por e-mail ou WhatsApp"
                value={searchUser}
                onChange={e => setSearchUser(e.target.value)}
                aria-label="Buscar usuário"
                style={{ maxWidth: 360 }}
              />
            </div>
            <div className={styles.tableWrapper}>
              <table className="data-table">
                <thead><tr><th>E-mail</th><th>WhatsApp</th><th>Função</th><th>Status</th><th>Criado em</th><th>Ações</th></tr></thead>
                <tbody>
                  {filteredUsers.map(u => (
                    <tr key={u.id}>
                      <td>{u.email}</td>
                      <td>{u.phone_whatsapp || '—'}</td>
                      <td><span className={u.role === 'admin' ? 'badge badge-blue' : 'badge badge-gray'}>{u.role}</span></td>
                      <td><span className={u.is_blocked ? 'badge badge-red' : 'badge badge-green'}>{u.is_blocked ? 'Bloqueado' : 'Ativo'}</span></td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{formatDate(u.created_at)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button className="btn-ghost btn-sm" onClick={() => handleUserAction(u.id, 'toggle_block', !u.is_blocked)}>
                            {u.is_blocked ? 'Liberar' : 'Bloquear'}
                          </button>
                          {u.role !== 'admin' && (
                            <button className="btn-ghost btn-sm" onClick={() => handleUserAction(u.id, 'set_role', 'admin')}>Tornar admin</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* === COUPONS === */}
        {section === 'coupons' && (
          <div>
            <div className={styles.sectionHeader}>
              <h1 className="heading-md">Cupons de desconto</h1>
              <button className="btn-primary btn-sm" onClick={() => setModalCoupon({ ...emptyCoupon })}>+ Novo cupom</button>
            </div>
            <div className={styles.tableWrapper}>
              <table className="data-table">
                <thead><tr><th>Código</th><th>Descrição</th><th>Tipo</th><th>Valor</th><th>Expira</th><th>Usos</th><th>Ativo</th></tr></thead>
                <tbody>
                  {coupons.map(c => (
                    <tr key={c.id}>
                      <td style={{ fontFamily: 'monospace', color: 'var(--accent-blue)' }}>{c.code}</td>
                      <td>{c.description}</td>
                      <td>{c.discount_type === 'percentage' ? 'Porcentagem' : 'Valor fixo'}</td>
                      <td>{c.discount_type === 'percentage' ? `${c.discount_value}%` : formatBRL(c.discount_value)}</td>
                      <td style={{ fontSize: '0.82rem' }}>{c.expires_at ? new Date(c.expires_at).toLocaleDateString('pt-BR') : '∞'}</td>
                      <td>{c.current_uses}/{c.max_uses ?? '∞'}</td>
                      <td><span className={c.is_active ? 'badge badge-green' : 'badge badge-gray'}>{c.is_active ? 'Sim' : 'Não'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* === PRODUCTS === */}
        {section === 'products' && (
          <div>
            <div className={styles.sectionHeader}>
              <h1 className="heading-md">Produtos WCoin</h1>
              <div style={{ display: 'flex', gap: 8 }}>
                {selectedProducts.size > 0 && (
                  <button 
                    className="btn-danger btn-sm" 
                    onClick={() => setModalDelete(Array.from(selectedProducts))}
                    disabled={saving}
                  >
                    Excluir ({selectedProducts.size})
                  </button>
                )}
                <button className="btn-primary btn-sm" onClick={() => setModalProduct({ ...emptyProduct })}>+ Novo produto</button>
              </div>
            </div>
            <div className={styles.tableWrapper}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 40, textAlign: 'center' }}>
                      <input 
                        type="checkbox" 
                        checked={products.length > 0 && selectedProducts.size === products.length}
                        onChange={toggleSelectAllProducts}
                      />
                    </th>
                    <th>Nome</th>
                    <th>WCoins</th>
                    <th>Preço (R$)</th>
                    <th>Mais vendido</th>
                    <th>Ativo</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.id}>
                      <td style={{ textAlign: 'center' }}>
                        <input 
                          type="checkbox" 
                          checked={selectedProducts.has(p.id)}
                          onChange={() => toggleSelectProduct(p.id)}
                        />
                      </td>
                      <td style={{ fontWeight: 500 }}>{p.name_pt}</td>
                      <td>{p.amount_wcoin.toLocaleString('pt-BR')}</td>
                      <td>{formatBRL(p.price_brl)}</td>
                      <td><span className={p.is_most_sold ? 'badge badge-gold' : 'badge badge-gray'}>{p.is_most_sold ? '⭐ Sim' : 'Não'}</span></td>
                      <td><span className={p.is_active ? 'badge badge-green' : 'badge badge-gray'}>{p.is_active ? 'Sim' : 'Não'}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button className="btn-ghost btn-sm" onClick={() => setModalProduct(p)}>Editar</button>
                          <button className="btn-ghost btn-sm" onClick={() => toggleProduct(p)}>{p.is_active ? 'Desativar' : 'Ativar'}</button>
                          {!p.is_most_sold && <button className="btn-ghost btn-sm" onClick={() => setMostSold(p.id)}>★ Mais vendido</button>}
                          <button className="btn-ghost btn-sm" style={{ color: 'var(--accent-magenta)' }} onClick={() => setModalDelete([p.id])}>Excluir</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* === SETTINGS === */}
        {section === 'settings' && (
          <div>
            <div className={styles.sectionHeader}>
              <h1 className="heading-md">Configurações do Sistema</h1>
              <button className="btn-primary" onClick={saveSettings} disabled={saving}>
                {saving ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
            
            {/* Mercado Pago */}
            <div className={styles.card} style={{ maxWidth: 600, marginBottom: 24 }}>
              <h2 className="heading-sm" style={{ marginBottom: 16 }}>💳 Pagamento (Mercado Pago)</h2>
              <p className="form-helper" style={{ marginBottom: 20 }}>Credenciais para gerar PIX de pagamento.</p>
              
              <div className="form-group">
                <label className="form-label">Access Token</label>
                <input
                  type="password"
                  className="form-input"
                  value={settings.mp_access_token || ''}
                  onChange={e => setSettings(s => ({ ...s, mp_access_token: e.target.value }))}
                  placeholder="APP_USR-..."
                />
              </div>
              
              <div className="form-group" style={{ marginTop: 16 }}>
                <label className="form-label">Public Key</label>
                <input
                  type="text"
                  className="form-input"
                  value={settings.mp_public_key || ''}
                  onChange={e => setSettings(s => ({ ...s, mp_public_key: e.target.value }))}
                  placeholder="APP_USR-..."
                />
              </div>
            </div>

            {/* E-Prepag */}
            <div className={styles.card} style={{ maxWidth: 600 }}>
              <h2 className="heading-sm" style={{ marginBottom: 16 }}>🎮 Entrega Digital (E-Prepag)</h2>
              <p className="form-helper" style={{ marginBottom: 20 }}>Credenciais para compra automática de PINs WCoin após pagamento confirmado.</p>
              
              <div className="form-group">
                <label className="form-label">Client ID</label>
                <input
                  type="text"
                  className="form-input"
                  value={settings.eprepag_client_id || ''}
                  onChange={e => setSettings(s => ({ ...s, eprepag_client_id: e.target.value }))}
                  placeholder="BERZAIDAN"
                />
              </div>
              
              <div className="form-group" style={{ marginTop: 16 }}>
                <label className="form-label">Client Secret</label>
                <input
                  type="password"
                  className="form-input"
                  value={settings.eprepag_client_secret || ''}
                  onChange={e => setSettings(s => ({ ...s, eprepag_client_secret: e.target.value }))}
                  placeholder="Sua chave secreta E-Prepag"
                />
              </div>

              <div style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  className="btn-ghost btn-sm"
                  onClick={async () => {
                    setModalInfo({ title: 'Consultando saldo...', content: 'Aguarde...' })
                    const res = await api('/api/eprepag/balance')
                    if (res.error) {
                      setModalInfo({ title: 'Erro', content: res.error })
                    } else {
                      setModalInfo({ title: 'Saldo E-Prepag', content: <p style={{fontSize: '1.25rem', fontWeight: 600}}>R$ {res.saldo}</p> })
                    }
                  }}
                >
                  Consultar saldo
                </button>
                <button
                  className="btn-ghost btn-sm"
                  onClick={async () => {
                    setModalInfo({ title: 'Buscando catálogo...', content: 'Aguarde...' })
                    const res = await api('/api/eprepag/catalog')
                    if (res.error) {
                      setModalInfo({ title: 'Erro', content: res.error })
                    } else {
                      const muProducts = (res.catalog || []).filter((c: any) =>
                        (c.nome || '').toLowerCase().includes('mu') ||
                        (c.nome || '').toLowerCase().includes('wcoin')
                      )
                      const content = muProducts.map((c: any) => (
                        <div key={c.id} style={{ marginBottom: 16 }}>
                          <h4 style={{ color: 'var(--primary-color)' }}>{c.nome} (Operadora: {c.operadora})</h4>
                          <ul style={{ listStyle: 'none', padding: 0, marginTop: 8 }}>
                            {(c.pacotes || []).map((p: any) => (
                              <li key={p.id} style={{ padding: '4px 0', borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                                {p.nome} — <strong>R$ {p.valor}</strong>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))
                      setModalInfo({ 
                        title: 'Catálogo WCoin (E-Prepag)', 
                        content: muProducts.length > 0 ? content : 'Nenhum produto Mu Online/WCoin encontrado no catálogo.' 
                      })
                    }
                  }}
                >
                  Ver catálogo WCoin
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal Produto */}
      <Modal isOpen={!!modalProduct} onClose={() => setModalProduct(null)} title={modalProduct?.id ? 'Editar produto' : 'Novo produto WCoin'}>
        {modalProduct && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
            <div><label className="form-label">Nome</label><input className="form-input" value={modalProduct.name_pt ?? ''} onChange={e => setModalProduct(p => ({ ...p!, name_pt: e.target.value }))} /></div>
            <div><label className="form-label">Descrição</label><textarea className="form-input" value={modalProduct.description_pt ?? ''} onChange={e => setModalProduct(p => ({ ...p!, description_pt: e.target.value }))} style={{ resize: 'vertical', minHeight: 72 }} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div><label className="form-label">QTD WCoin</label><input type="number" className="form-input" value={modalProduct.amount_wcoin ?? 0} onChange={e => setModalProduct(p => ({ ...p!, amount_wcoin: +e.target.value }))} /></div>
              <div><label className="form-label">Preço (R$)</label><input type="number" step="0.01" className="form-input" value={modalProduct.price_brl ?? 0} onChange={e => setModalProduct(p => ({ ...p!, price_brl: +e.target.value }))} /></div>
            </div>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer', color: 'var(--text-secondary)' }}>
              <input type="checkbox" checked={modalProduct.is_most_sold ?? false} onChange={e => setModalProduct(p => ({ ...p!, is_most_sold: e.target.checked }))} />
              Marcar como "Mais vendido"
            </label>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer', color: 'var(--text-secondary)' }}>
              <input type="checkbox" checked={modalProduct.is_active ?? true} onChange={e => setModalProduct(p => ({ ...p!, is_active: e.target.checked }))} />
              Produto ativo
            </label>
            <button className="btn-primary" onClick={saveProduct} disabled={saving} style={{ marginTop: 8, justifyContent: 'center' }}>
              {saving ? <span className="spinner" /> : 'Salvar produto'}
            </button>
          </div>
        )}
      </Modal>
      
      {/* Generic Info Modal */}
      <Modal isOpen={!!modalInfo} onClose={() => setModalInfo(null)} title={modalInfo?.title || ''}>
        <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
          {modalInfo?.content}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
          <button className="btn-primary" onClick={() => setModalInfo(null)}>Fechar</button>
        </div>
      </Modal>

      {/* Modal Confirmação de Exclusão */}
      <Modal isOpen={!!modalDelete} onClose={() => setModalDelete(null)} title="Confirmar exclusão">
        {modalDelete && (
          <div style={{ marginTop: 16 }}>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
              Deseja realmente excluir <strong>{modalDelete.length}</strong> produto(s)? 
              <br /><br />
              <span style={{ color: 'var(--accent-magenta)', fontWeight: 600 }}>Esta ação é permanente e não pode ser desfeita.</span>
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button className="btn-ghost" onClick={() => setModalDelete(null)} disabled={saving}>Cancelar</button>
              <button className="btn-primary" style={{ background: 'var(--accent-magenta)', color: '#fff' }} onClick={handleBulkDelete} disabled={saving}>
                {saving ? <span className="spinner" /> : 'Sim, excluir permanentemente'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Cupom */}
      <Modal isOpen={!!modalCoupon} onClose={() => setModalCoupon(null)} title="Criar cupom de desconto">
        {modalCoupon && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
            <div><label className="form-label">Código do cupom</label><input className="form-input" value={modalCoupon.code ?? ''} onChange={e => setModalCoupon(p => ({ ...p!, code: e.target.value.toUpperCase() }))} /></div>
            <div><label className="form-label">Descrição</label><input className="form-input" value={modalCoupon.description ?? ''} onChange={e => setModalCoupon(p => ({ ...p!, description: e.target.value }))} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="form-label">Tipo de desconto</label>
                <select className="form-input" value={modalCoupon.discount_type ?? 'percentage'} onChange={e => setModalCoupon(p => ({ ...p!, discount_type: e.target.value }))}>
                  <option value="percentage">Porcentagem</option>
                  <option value="fixed_amount">Valor fixo</option>
                </select>
              </div>
              <div><label className="form-label">Valor</label><input type="number" step="0.01" className="form-input" value={modalCoupon.discount_value ?? 0} onChange={e => setModalCoupon(p => ({ ...p!, discount_value: +e.target.value }))} /></div>
            </div>
            <div><label className="form-label">Expiração <span style={{ opacity: 0.6 }}>(opcional)</span></label><input type="datetime-local" className="form-input" value={modalCoupon.expires_at ?? ''} onChange={e => setModalCoupon(p => ({ ...p!, expires_at: e.target.value || null }))} /></div>
            <div><label className="form-label">Uso máximo <span style={{ opacity: 0.6 }}>(em branco = ilimitado)</span></label><input type="number" className="form-input" value={modalCoupon.max_uses ?? ''} onChange={e => setModalCoupon(p => ({ ...p!, max_uses: e.target.value ? +e.target.value : null }))} /></div>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer', color: 'var(--text-secondary)' }}>
              <input type="checkbox" checked={modalCoupon.is_active ?? true} onChange={e => setModalCoupon(p => ({ ...p!, is_active: e.target.checked }))} />
              Ativo
            </label>
            <button className="btn-primary" onClick={saveCoupon} disabled={saving} style={{ marginTop: 8, justifyContent: 'center' }}>
              {saving ? <span className="spinner" /> : 'Salvar cupom'}
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}
