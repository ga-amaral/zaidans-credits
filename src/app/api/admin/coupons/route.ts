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
  const { data: coupons } = await admin.from('coupons').select('*').order('created_at', { ascending: false })
  return NextResponse.json({ coupons: coupons ?? [] })
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })
  const body = await req.json()
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { code, description, discount_type, discount_value, expires_at, max_uses, is_active } = body
  const { error } = await admin.from('coupons').insert({
    code: code.toUpperCase(),
    description,
    discount_type,
    discount_value,
    expires_at: expires_at || null,
    max_uses: max_uses || null,
    is_active: is_active ?? true,
    created_by: user!.id,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ success: true })
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })
  const body = await req.json()
  const { id, ...updates } = body
  const { error } = await admin.from('coupons').update(updates).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ success: true })
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })
  const { id } = await req.json()
  await admin.from('coupons').update({ is_active: false }).eq('id', id)
  return NextResponse.json({ success: true })
}
