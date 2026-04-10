/**
 * E-Prepag Catalog API - Zaidan Credits
 * Autor: Gabriel Amaral (https://instagram.com/sougabrielamaral)
 * Data: 09/04/2026 11:50
 */
import { NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server'
import { getEprepagToken, getEprepagCatalog } from '@/lib/eprepag'

export const runtime = 'nodejs'

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })

    const admin = createAdminClient()
    const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).single()
    if (profile?.role !== 'admin') return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })

    // Buscar credenciais
    const { data: creds } = await admin.from('system_settings').select('key, value').in('key', ['eprepag_client_id', 'eprepag_client_secret'])
    const config = (creds || []).reduce((acc: any, r: any) => ({ ...acc, [r.key]: r.value }), {})

    if (!config.eprepag_client_id || !config.eprepag_client_secret) {
      return NextResponse.json({ error: 'Credenciais E-Prepag não configuradas.' }, { status: 400 })
    }

    const token = await getEprepagToken(config.eprepag_client_id, config.eprepag_client_secret)
    const catalog = await getEprepagCatalog(token)
    return NextResponse.json({ catalog })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro ao consultar catálogo.' }, { status: 500 })
  }
}
