'use client'

import { useState, Suspense } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import styles from '../auth.module.css'

function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess(false)
    setLoading(true)

    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/perfil?reset=true`,
    })

    setLoading(false)

    if (error) {
      setError('Erro ao enviar e-mail de recuperação. Verifique o e-mail e tente novamente.')
    } else {
      setSuccess(true)
    }
  }

  return (
    <div className={styles.card}>
      <div className={styles.brand}>
        <span className={styles.logoBlue}>ZAIDAN</span>
        <span>CREDITS</span>
      </div>
      <h1 className={styles.title}>Esqueci minha senha</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 24, fontSize: '0.9rem' }}>
        Informe seu e-mail e enviaremos um link para redefinir sua senha.
      </p>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {success && (
        <div className="alert alert-success" role="alert">
          E-mail de recuperação enviado! Verifique sua caixa de entrada.
        </div>
      )}

      {!success && (
        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          <div className="form-group">
            <label htmlFor="reset-email" className="form-label">E-mail</label>
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              className="form-input"
              placeholder="seuemail@exemplo.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
            {loading ? <span className="spinner" /> : 'Enviar link de recuperação'}
          </button>
        </form>
      )}

      <div className={styles.links}>
        <Link href="/login">Voltar ao login</Link>
        <span>·</span>
        <Link href="/registro">Criar conta</Link>
      </div>
    </div>
  )
}

export default function ForgotPasswordPage() {
  return (
    <div className={styles.page}>
      <Suspense fallback={
        <div className={styles.card}>
          <div className="flex items-center justify-center p-8">
            <span className="spinner" />
          </div>
        </div>
      }>
        <ForgotPasswordForm />
      </Suspense>
    </div>
  )
}
