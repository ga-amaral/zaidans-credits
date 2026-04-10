'use client'

import { useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import styles from '../auth.module.css'

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get('redirect') ?? '/perfil'
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({
      email: form.email,
      password: form.password,
    })
    setLoading(false)
    if (error) {
      setError('E-mail ou senha inválidos. Verifique e tente novamente.')
    } else {
      router.push(redirect)
      router.refresh()
    }
  }

  return (
    <div className={styles.card}>
      <div className={styles.brand}>
        <span className={styles.logoBlue}>ZAIDAN</span>
        <span>CREDITS</span>
      </div>
      <h1 className={styles.title}>Entrar na sua conta</h1>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        <div className="form-group">
          <label htmlFor="login-email" className="form-label">E-mail</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            className="form-input"
            placeholder="seuemail@exemplo.com"
            value={form.email}
            onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="login-password" className="form-label">Senha</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            className="form-input"
            placeholder="Sua senha"
            value={form.password}
            onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
            required
          />
        </div>

        <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
          {loading ? <span className="spinner" /> : 'Entrar'}
        </button>
      </form>

      <div className={styles.links}>
        <Link href="/registro">Criar conta</Link>
        <span>·</span>
        <Link href="/esqueci-minha-senha">Esqueci minha senha</Link>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <div className={styles.page}>
      <Suspense fallback={
        <div className={styles.card}>
          <div className="flex items-center justify-center p-8">
            <span className="spinner" />
          </div>
        </div>
      }>
        <LoginForm />
      </Suspense>
    </div>
  )
}
