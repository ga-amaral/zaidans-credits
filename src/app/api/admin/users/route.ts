import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

async function requireAdmin(req: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const admin = createAdminClient()
  const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).single()
  return profile?.role === 'admin' ? admin : null
}

export async function GET(req: NextRequest) {
  const admin = await requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })

  const { data: users } = await admin.from('profiles').select('*').order('created_at', { ascending: false })
  return NextResponse.json({ users: users ?? [] })
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })

  const body = await req.json()
  const { id, action, value } = body

  if (action === 'toggle_block') {
    await admin.from('profiles').update({ is_blocked: value }).eq('id', id)
  } else if (action === 'set_role') {
    await admin.from('profiles').update({ role: value }).eq('id', id)
  }

  return NextResponse.json({ success: true })
}
