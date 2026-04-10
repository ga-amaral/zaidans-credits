'use client'

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { User, Session, AuthChangeEvent } from '@supabase/supabase-js'

interface Profile {
  id: string
  email: string
  phone_whatsapp: string
  role: 'user' | 'admin'
  is_blocked: boolean
  cpf?: string
  address?: string
  birth_date?: string
  created_at: string
}

interface AuthContextType {
  user: User | null
  profile: Profile | null
  loading: boolean
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  supabase: any
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Busca perfil com retry automático
async function fetchProfileWithRetry(supabase: any, userId: string, retries = 2): Promise<Profile | null> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      if (error) {
        console.warn(`[Auth] Tentativa ${attempt + 1} de buscar perfil falhou:`, error.message)
        if (attempt < retries) {
          await new Promise(r => setTimeout(r, 1000 * (attempt + 1))) // backoff
          continue
        }
        return null
      }
      return data ?? null
    } catch (err: any) {
      console.warn(`[Auth] Erro de rede ao buscar perfil (tentativa ${attempt + 1}):`, err.message)
      if (attempt < retries) {
        await new Promise(r => setTimeout(r, 1000 * (attempt + 1)))
        continue
      }
      return null
    }
  }
  return null
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [supabase] = useState(() => createClient())

  const fetchProfile = useCallback(async (userId: string) => {
    console.log('[AuthContext] Buscando perfil para:', userId)
    try {
      const data = await fetchProfileWithRetry(supabase, userId)
      console.log('[AuthContext] Perfil carregado:', data ? 'Sucesso' : 'Nulo/Erro')
      
      if (data) {
        setProfile(data)
        // Salvar em cache local para resiliência no F5
        localStorage.setItem(`zc_profile_${userId}`, JSON.stringify(data))
      }
      return data
    } catch (err) {
      console.error('[AuthContext] Erro ao buscar perfil:', err)
      return null
    }
  }, [supabase])

  const refreshProfile = useCallback(async () => {
    if (user) await fetchProfile(user.id)
  }, [user, fetchProfile])

  useEffect(() => {
    let mounted = true
    console.log('[AuthContext] Inicializando...')

    // Tentar carregar perfil do cache IMEDIATAMENTE antes da rede responder
    const loadCachedProfile = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          const cached = localStorage.getItem(`zc_profile_${session.user.id}`)
          if (cached) {
            console.log('[AuthContext] Usando perfil do cache local')
            setProfile(JSON.parse(cached))
          }
        }
      } catch (e) {}
    }
    loadCachedProfile()

    const initAuth = async () => {
      // Timeout de segurança: se o servidor demorar mais de 10s, liberar o loading
      const timeout = setTimeout(() => {
        if (mounted && loading) {
          console.warn('[AuthContext] Tempo de resposta excedido, liberando interface...')
          setLoading(false)
        }
      }, 10000)

      try {
        const { data: { session }, error } = await supabase.auth.getSession()
        console.log('[AuthContext] Sessão inicial:', session ? 'Encontrada' : 'Nula', error || '')
        
        if (!mounted) return

        if (error || !session) {
          setUser(null)
          setProfile(null)
        } else {
          setUser(session.user)
          await fetchProfile(session.user.id)
        }
      } catch (err) {
        console.error('[AuthContext] Erro fatal na inicialização:', err)
      } finally {
        clearTimeout(timeout)
        if (mounted) {
          console.log('[AuthContext] Finalizando loading')
          setLoading(false)
        }
      }
    }
    
    initAuth()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event: AuthChangeEvent, session: Session | null) => {
      console.log('[AuthContext] Evento auth:', event)
      if (!mounted) return
      
      if (event === 'SIGNED_OUT') {
        setUser(null)
        setProfile(null)
        localStorage.clear() // Limpa cache ao sair
        setLoading(false)
      } else if (event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') {
        const newUser = session?.user ?? null
        setUser(newUser)
        if (newUser) {
          await fetchProfile(newUser.id)
        }
        setLoading(false)
      } else if (event === 'INITIAL_SESSION') {
        // Já tratado pelo initAuth
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [supabase, fetchProfile, loading]) // Adicionado loading na dependência por causa do timeout

  const signOut = async () => {
    try {
      console.log('[AuthContext] Saindo...')
      setLoading(true)
      localStorage.clear()
      await supabase.auth.signOut()
    } catch (e) {
      console.warn('[AuthContext] Erro ao deslogar:', e)
    } finally {
      setUser(null)
      setProfile(null)
      window.location.href = '/'
    }
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut, refreshProfile, supabase }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
