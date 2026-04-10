'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import styles from '../auth.module.css'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ email: '', password: '', passwordConfirm: '', phone_whatsapp: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (form.password.length < 8) {
      setError('A senha deve ter pelo menos 8 caracteres.')
      return
    }
    if (form.password !== form.passwordConfirm) {
      setError('As senhas não coincidem.')
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { phone_whatsapp: form.phone_whatsapp } },
    })
    setLoading(false)

    if (error) {
      setError(error.message === 'User already registered'
        ? 'Este e-mail já está cadastrado. Tente fazer login.'
        : 'Erro ao criar conta. Tente novamente.')
    } else {
      router.push('/perfil')
      router.refresh()
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.brand}>
          <span className={styles.logoBlue}>ZAIDAN</span>
          <span>CREDITS</span>
        </div>
        <h1 className={styles.title}>Criar nova conta</h1>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          <div className="form-group">
            <label htmlFor="reg-email" className="form-label">E-mail</label>
            <input id="reg-email" type="email" autoComplete="email" className="form-input"
              placeholder="seuemail@exemplo.com" value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))} required />
          </div>

          <div className="form-group">
            <label htmlFor="reg-password" className="form-label">Senha</label>
            <input id="reg-password" type="password" autoComplete="new-password" className="form-input"
              placeholder="Crie uma senha segura" value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required />
            <p className="form-helper">Use pelo menos 8 caracteres, incluindo letras e números.</p>
          </div>

          <div className="form-group">
            <label htmlFor="reg-password-confirm" className="form-label">Confirmar senha</label>
            <input id="reg-password-confirm" type="password" autoComplete="new-password" className="form-input"
              placeholder="Repita a senha" value={form.passwordConfirm}
              onChange={e => setForm(p => ({ ...p, passwordConfirm: e.target.value }))} required />
          </div>

          <div className="form-group">
            <label htmlFor="reg-phone" className="form-label">Celular (WhatsApp)</label>
            <input id="reg-phone" type="tel" autoComplete="tel" className="form-input"
              placeholder="(11) 99999-9999" value={form.phone_whatsapp}
              onChange={e => setForm(p => ({ ...p, phone_whatsapp: e.target.value }))} required />
            <p className="form-helper">Utilizaremos este número apenas para suporte e confirmação de dados.</p>
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
            {loading ? <span className="spinner" /> : 'Registrar'}
          </button>

          <p className={styles.footer}>
            Ao criar sua conta você concorda com os{' '}
            <Link href="/termos-de-uso">Termos de Uso</Link> e a{' '}
            <Link href="/politica-de-privacidade">Política de Privacidade</Link>.
          </p>
        </form>

        <div className={styles.links}>
          <span>Já tem conta?</span>
          <Link href="/login">Fazer login</Link>
        </div>
      </div>
    </div>
  )
}
