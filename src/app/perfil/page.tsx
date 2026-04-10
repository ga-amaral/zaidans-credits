'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import Modal from '@/components/ui/Modal'
import { formatBRL, formatDate, maskWcoinCode, getOrderStatusLabel, formatPhone, formatCPF } from '@/lib/utils'
import styles from './page.module.css'

interface OrderItemCode {
  code: string | null
  serial: string | null
  resgate_info: string | null
}

interface OrderItem {
  id: string
  quantity: number
  unit_price_brl: number
  wcoin_products: { name_pt: string }
  order_item_codes: OrderItemCode[]
}

interface Order {
  id: string
  created_at: string
  status: string
  total_amount_brl: number
  pix_code?: string
  order_items: OrderItem[]
}

interface PixData {
  pixCode: string
  id: string
  total: number
}

export default function ProfilePage() {
  const { user, profile, loading: authLoading, refreshProfile, supabase } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCode, setSelectedCode] = useState<OrderItemCode | null>(null)
  const [selectedItemName, setSelectedItemName] = useState('')
  const [pixModalOrder, setPixModalOrder] = useState<PixData | null>(null)
  
  // Estados para edição de perfil
  const [isEditing, setIsEditing] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [formData, setFormData] = useState({
    cpf: '',
    phone_whatsapp: '',
    address: '',
    birth_date: ''
  })
  const [passwordData, setPasswordData] = useState({
    current: '',
    new: '',
    confirm: ''
  })

  // Sincronizar dados do formulário quando o perfil carregar
  useEffect(() => {
    if (profile) {
      setFormData({
        cpf: profile.cpf || '',
        phone_whatsapp: profile.phone_whatsapp || '',
        address: profile.address || '',
        birth_date: profile.birth_date || ''
      })
    }
  }, [profile])

  const [orderError, setOrderError] = useState('')
  const [debugLog, setDebugLog] = useState<string>('Iniciando Perfil...\n')

  useEffect(() => {
    if (!user) {
      setDebugLog(prev => prev + 'Nenhum user detectado. Aguardando...\n')
      return
    }
    const fetchOrders = async () => {
      try {
        setDebugLog(prev => prev + 'Buscando pedidos no Supabase...\n')
        const { data, error } = await supabase
          .from('orders')
          .select(`
            *,
            order_items (
              *,
              wcoin_products (name_pt),
              order_item_codes (code, serial, resgate_info)
            )
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })

        if (error) {
          setDebugLog(prev => prev + 'Erro recebido da API: ' + JSON.stringify(error) + '\n')
          setLoading(false)
          console.error('Erro ao buscar pedidos:', error)
          setOrderError(error.message || 'Erro desconhecido ao carregar pedidos')
          return
        }
        
        setDebugLog(prev => prev + `Sucesso! Respondeu com ${data?.length || 0} pedidos.\n`)
        setOrders((data as Order[]) ?? [])
        setLoading(false)
      } catch (err: any) {
        setDebugLog(prev => prev + 'CATCH ERROR (código quebrou): ' + err?.message + '\n')
        setLoading(false)
        console.error('Catch erro ao buscar pedidos:', err)
        setOrderError(err?.message || 'Falha de conexão')
      }
    }
    fetchOrders()
  }, [user, supabase])

  const statusClass = (s: string) =>
    s === 'paid' ? 'badge badge-green' : s === 'pending' ? 'badge badge-gold' : 'badge badge-red'

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    
    setSaving(true)
    setMessage('')
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          cpf: formData.cpf,
          phone_whatsapp: formData.phone_whatsapp,
          address: formData.address,
          birth_date: formData.birth_date
        })
        .eq('id', user.id)

      if (error) throw error
      
      await refreshProfile()
      setIsEditing(false)
      setMessage('Perfil atualizado com sucesso!')
      setTimeout(() => setMessage(''), 3000)
    } catch (err) {
      console.error(err)
      setMessage('Erro ao atualizar perfil. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    
    if (passwordData.new !== passwordData.confirm) {
      setMessage('As novas senhas não coincidem.')
      return
    }

    if (passwordData.new.length < 6) {
      setMessage('A nova senha deve ter no mínimo 6 caracteres.')
      return
    }
    
    setSaving(true)
    setMessage('')
    
    try {
      // 1. Verificar a senha atual tentando fazer login (segurança)
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: user.email!,
        password: passwordData.current
      })

      if (loginError) {
        throw new Error('Senha atual incorreta.')
      }

      // 2. Atualizar a senha
      const { error } = await supabase.auth.updateUser({
        password: passwordData.new
      })

      if (error) throw error
      
      setIsChangingPassword(false)
      setPasswordData({ current: '', new: '', confirm: '' })
      setMessage('Senha alterada com sucesso!')
      setTimeout(() => setMessage(''), 3000)
    } catch (err: any) {
      console.error(err)
      setMessage(err.message || 'Erro ao alterar senha. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  const firstName = profile?.email.split('@')[0] ?? 'usuário'

  if (authLoading) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className="flex items-center justify-center p-20">
            <span className="spinner" />
            <span style={{ marginLeft: 10 }}>Carregando seus dados...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {/* Header do perfil */}
        <header className={styles.header}>
          <div className={styles.avatar} aria-hidden="true">
            {firstName.charAt(0).toUpperCase()}
          </div>
          <div className={styles.headerContent}>
            <div style={{ flex: 1 }}>
              <h1 className={styles.welcome}>Bem-vindo(a), <span className="gradient-blue">{firstName}</span></h1>
              <div className={styles.info}>
                <span>{profile?.email}</span>
                {profile?.created_at && <span> · Desde {new Date(profile.created_at).getFullYear()}</span>}
              </div>
            </div>
            <div className={styles.headerActions}>
              {!isEditing && !isChangingPassword && (
                <>
                  <button className="btn-ghost" onClick={() => setIsEditing(true)}>Editar meus dados</button>
                  <button className="btn-ghost" onClick={() => setIsChangingPassword(true)}>Alterar senha</button>
                </>
              )}
            </div>
          </div>
        </header>

        {message && <div className={`alert ${message.includes('Erro') ? 'alert-error' : 'alert-success'}`} style={{ marginBottom: 24 }}>{message}</div>}

        {/* Seção de Dados do Usuário */}
        {!isChangingPassword && (
          <section className={styles.userSection} aria-label="Meus dados">
            {isEditing ? (
              <form onSubmit={handleUpdateProfile} className={styles.editForm}>
                <div className={styles.formGrid}>
                  <div>
                    <label className="form-label">WhatsApp</label>
                    <input
                      className="form-input"
                      value={formData.phone_whatsapp}
                      onChange={e => setFormData({ ...formData, phone_whatsapp: formatPhone(e.target.value) })}
                      placeholder="(00) 00000-0000"
                    />
                  </div>
                  <div>
                    <label className="form-label">CPF</label>
                    <input
                      className="form-input"
                      value={formData.cpf}
                      onChange={e => setFormData({ ...formData, cpf: formatCPF(e.target.value) })}
                      placeholder="000.000.000-00"
                    />
                  </div>
                  <div>
                    <label className="form-label">Data de Nascimento (Obrigatório p/ WCoin)</label>
                    <input
                      type="date"
                      className="form-input"
                      value={formData.birth_date}
                      onChange={e => setFormData({ ...formData, birth_date: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="form-label">Endereço completo</label>
                  <input
                    className="form-input"
                    value={formData.address}
                    onChange={e => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Rua, número, bairro, cidade - UF"
                  />
                </div>
                <div className={styles.formActions}>
                  <button type="submit" className="btn-primary" disabled={saving}>
                    {saving ? <span className="spinner" /> : 'Salvar alterações'}
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => setIsEditing(false)} disabled={saving}>
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <div className={styles.dataGrid}>
                <div className={styles.dataItem}>
                  <span className={styles.dataLabel}>WhatsApp</span>
                  <span className={styles.dataValue}>{formatPhone(profile?.phone_whatsapp || '') || 'Não informado'}</span>
                </div>
                <div className={styles.dataItem}>
                  <span className={styles.dataLabel}>CPF</span>
                  <span className={styles.dataValue}>{formatCPF(profile?.cpf || '') || 'Não informado'}</span>
                </div>
                <div className={styles.dataItem}>
                  <span className={styles.dataLabel}>Data de Nascimento</span>
                  <span className={styles.dataValue}>{formData.birth_date ? new Date(formData.birth_date + 'T00:00:00').toLocaleDateString('pt-BR') : 'Não informada'}</span>
                </div>
                <div className={styles.dataItem}>
                  <span className={styles.dataLabel}>Endereço</span>
                  <span className={styles.dataValue}>{profile?.address || 'Não informado'}</span>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Seção de Alteração de Senha */}
        {isChangingPassword && (
          <section className={styles.userSection} aria-label="Alterar minha senha">
            <h2 className={styles.sectionTitle} style={{ marginTop: 0, marginBottom: 20 }}>Alterar Senha</h2>
            <form onSubmit={handleUpdatePassword} className={styles.editForm}>
              <div className={styles.formGrid}>
                <div>
                  <label className="form-label">Senha Atual</label>
                  <input
                    type="password"
                    className="form-input"
                    value={passwordData.current}
                    onChange={e => setPasswordData({ ...passwordData, current: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Nova Senha</label>
                  <input
                    type="password"
                    className="form-input"
                    value={passwordData.new}
                    onChange={e => setPasswordData({ ...passwordData, new: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Confirmar Nova Senha</label>
                  <input
                    type="password"
                    className="form-input"
                    value={passwordData.confirm}
                    onChange={e => setPasswordData({ ...passwordData, confirm: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className={styles.formActions}>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? <span className="spinner" /> : 'Atualizar senha'}
                </button>
                <button type="button" className="btn-ghost" onClick={() => setIsChangingPassword(false)} disabled={saving}>
                  Cancelar
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Histórico de compras */}
        <section className={styles.orders} aria-label="Histórico de compras">
          <h2 className={styles.sectionTitle}>Histórico de compras</h2>

          {loading && (
            <div className="alert alert-info">
              <p>Carregando seu histórico...</p>
              <pre style={{ marginTop: 10, fontSize: '11px', opacity: 0.7 }}>{debugLog}</pre>
            </div>
          )}
          
          {orderError && !loading && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              <strong>Erro ao carregar histórico:</strong> {orderError}
              <br />
              Se o erro persistir, tire um print desta tela e envie ao suporte.
            </div>
          )}

          {!loading && !orderError && orders.length === 0 && (
            <div className={styles.empty}>
              <p>Você ainda não realizou nenhuma compra.</p>
              <a href="/#produtos" className="btn-primary">Ver pacotes de WCoin</a>
            </div>
          )}

          {!loading && orders.length > 0 && (
            <div className={styles.tableWrapper}>
              <table className="data-table" role="table" aria-label="Pedidos">
                <thead>
                  <tr>
                    <th scope="col">Data</th>
                    <th scope="col">Produto</th>
                    <th scope="col">Qtd.</th>
                    <th scope="col">Valor</th>
                    <th scope="col">Status</th>
                    <th scope="col">Código WCoin</th>
                    <th scope="col">Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.flatMap(order =>
                    order.order_items.map(item => (
                      <tr key={item.id}>
                        <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                          {formatDate(order.created_at)}
                        </td>
                        <td style={{ fontWeight: 500 }}>{item.wcoin_products.name_pt}</td>
                        <td>{item.quantity}</td>
                        <td>{formatBRL(order.total_amount_brl)}</td>
                        <td><span className={statusClass(order.status)}>{getOrderStatusLabel(order.status)}</span></td>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          {item.order_item_codes?.[0]?.code ? maskWcoinCode(item.order_item_codes[0].code) : order.status === 'paid' ? '⏳ Processando...' : '—'}
                        </td>
                        <td>
                          {item.order_item_codes?.[0]?.code && order.status === 'paid' && (
                            <button
                              className="btn-ghost btn-sm"
                              onClick={() => { setSelectedCode(item.order_item_codes[0]); setSelectedItemName(item.wcoin_products.name_pt) }}
                              aria-label={`Ver código completo de ${item.wcoin_products.name_pt}`}
                            >
                              Ver código
                            </button>
                          )}
                          {order.status === 'pending' && order.pix_code && (
                            <button
                               className="btn-primary btn-sm"
                               onClick={() => setPixModalOrder({ pixCode: order.pix_code!, id: order.id, total: order.total_amount_brl })}
                            >
                              Pagar Agora
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Modal de código WCoin */}
      <Modal
        isOpen={!!selectedCode}
        onClose={() => setSelectedCode(null)}
        title="Código de WCoin"
      >
        <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>Produto: <strong style={{ color: '#fff' }}>{selectedItemName}</strong></p>
        
        {/* PIN */}
        <div style={{ marginBottom: 16 }}>
          <label className="form-label">PIN</label>
          <div className={styles.codeBox}>
            <span className={styles.code}>{selectedCode?.code || '—'}</span>
            <button
              className="btn-ghost btn-sm"
              onClick={() => navigator.clipboard.writeText(selectedCode?.code ?? '')}
              aria-label="Copiar PIN"
            >Copiar</button>
          </div>
        </div>

        {/* Serial */}
        {selectedCode?.serial && (
          <div style={{ marginBottom: 16 }}>
            <label className="form-label">Serial</label>
            <div className={styles.codeBox}>
              <span className={styles.code} style={{ fontSize: '0.85rem' }}>{selectedCode.serial}</span>
              <button
                className="btn-ghost btn-sm"
                onClick={() => navigator.clipboard.writeText(selectedCode?.serial ?? '')}
              >Copiar</button>
            </div>
          </div>
        )}

        {/* Instruções de resgate */}
        {selectedCode?.resgate_info && (
          <div className="alert alert-info" style={{ marginTop: 12, whiteSpace: 'pre-wrap', fontSize: '0.85rem' }}>
            📋 {selectedCode.resgate_info}
          </div>
        )}

        <div className="alert alert-warning" style={{ marginTop: 16 }}>
          ⚠️ Nunca compartilhe este código com ninguém. Ele é pessoal e intransferível.
        </div>
      </Modal>

      {/* Modal de Pagamento PIX */}
      <Modal
        isOpen={!!pixModalOrder}
        onClose={() => setPixModalOrder(null)}
        title="Pagar Pedido"
      >
        <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>
          Abra o aplicativo do seu banco e pague o valor de <strong style={{ color: '#fff' }}>{formatBRL(pixModalOrder?.total || 0)}</strong>.
        </p>

        <div style={{ marginBottom: 16 }}>
          <label className="form-label">PIX Copia e Cola</label>
          <div className={styles.codeBox} style={{ wordBreak: 'break-all' }}>
            <span className={styles.code} style={{ fontSize: '0.75rem', lineHeight: '1.2' }}>{pixModalOrder?.pixCode}</span>
          </div>
          <button
              className="btn-primary"
              style={{ width: '100%', marginTop: 12 }}
              onClick={() => {
                navigator.clipboard.writeText(pixModalOrder?.pixCode ?? '')
                alert('PIX Copiado! Agora abra o aplicativo do seu banco.')
              }}
            >Copiar Código PIX</button>
        </div>

        <div className="alert alert-warning" style={{ marginTop: 16, fontSize: '0.85rem' }}>
          ⏳ Assim que o pagamento for confirmado pelo banco, sua compra do WCoin será liberada automaticamente nesta tela.
        </div>
      </Modal>
    </div>
  )
}
