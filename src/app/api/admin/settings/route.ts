/**
 * Admin Settings API - Zaidan Credits
 * Autor: Gabriel Amaral (https://instagram.com/sougabrielamaral)
 */
import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

export async function GET() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })
  }

  const admin = createAdminClient()
  const { data, error } = await admin.from('system_settings').select('*')

  if (error) {
    return NextResponse.json({ error: 'Erro ao buscar configurações.' }, { status: 500 })
  }

  // Convert array to object { key: value }
  const settings = data.reduce((acc: any, row: any) => ({ ...acc, [row.key]: row.value }), {})
  return NextResponse.json(settings)
}

export async function POST(req: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })
  }

  const settingsUpdates = await req.json()
  const admin = createAdminClient()

  console.log('--- ADMIN SETTINGS POST ---')
  console.log('Received body:', settingsUpdates)

  let insertedCount = 0
  for (const [key, value] of Object.entries(settingsUpdates)) {
    if (!value || String(value).trim() === '') continue // ignore empty
    
    console.log(`Upserting [${key}]: ${value}`)
    const { error, data } = await admin
      .from('system_settings')
      .upsert({ key, value: String(value), updated_at: new Date().toISOString() }, { onConflict: 'key' })
      .select('*')
      
    if (error) {
      console.error('Update settings error:', error)
      return NextResponse.json({ error: 'Erro ao salvar configuração: ' + error.message }, { status: 500 })
    }
    console.log('Upsert success:', data)
    insertedCount++
  }

  console.log(`Total inserted/updated: ${insertedCount}`)

  // Opcional: registrar log
  await admin.from('admin_activity_log').insert({
    admin_id: user.id,
    action_type: 'UPDATE_SETTINGS',
    target_table: 'system_settings',
    metadata: { keys_updated: Object.keys(settingsUpdates) }
  })

  return NextResponse.json({ success: true })
}
