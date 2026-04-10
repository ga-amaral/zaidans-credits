/**
 * Products Admin API - Zaidan Credits
 * Autor: Gabriel Amaral (https://instagram.com/sougabrielamaral)
 * Data: 26/03/2026 19:32
 */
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
  const { data: products } = await admin.from('wcoin_products').select('*').order('price_brl')
  return NextResponse.json({ products: products ?? [] })
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })
  const body = await req.json()
  const { name_pt, description_pt, amount_wcoin, price_brl, is_most_sold, is_active } = body
  const { error } = await admin.from('wcoin_products').insert({ name_pt, description_pt, amount_wcoin, price_brl, is_most_sold: is_most_sold ?? false, is_active: is_active ?? true })
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ success: true })
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })
  const body = await req.json()
  const { id, action, ...rest } = body

  // Ação especial: definir "mais vendido" (limpa os outros antes)
  if (action === 'set_most_sold') {
    await admin.from('wcoin_products').update({ is_most_sold: false }).neq('id', id)
    await admin.from('wcoin_products').update({ is_most_sold: true }).eq('id', id)
    return NextResponse.json({ success: true })
  }

  const { error } = await admin.from('wcoin_products').update(rest).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 400 })
  return NextResponse.json({ success: true })
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin(req)
  if (!admin) return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })
  
  try {
    const body = await req.json()
    const { id, ids } = body
    
    const targetIds = ids || (id ? [id] : [])
    if (!targetIds.length) {
      return NextResponse.json({ error: 'Nenhum ID fornecido.' }, { status: 400 })
    }

    const { error } = await admin.from('wcoin_products').delete().in('id', targetIds)
    
    if (error) {
      // Tradução amigável para erro de chave estrangeira
      if (error.code === '23503') {
        return NextResponse.json({ 
          error: 'Não é possível excluir produtos que já possuem registros de vendas ou pedidos vinculados.' 
        }, { status: 400 })
      }
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: 'Erro ao processar a solicitação.' }, { status: 500 })
  }
}
