import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  const { code } = await req.json()

  if (!code || typeof code !== 'string') {
    return NextResponse.json({ error: 'Código de cupom inválido.' }, { status: 400 })
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('coupons')
    .select('*')
    .eq('code', code.toUpperCase().trim())
    .eq('is_active', true)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Cupom inválido ou expirado.' }, { status: 404 })
  }

  // Verificar expiração
  if (data.expires_at && new Date(data.expires_at) < new Date()) {
    return NextResponse.json({ error: 'Cupom expirado.' }, { status: 400 })
  }

  // Verificar uso máximo
  if (data.max_uses !== null && data.current_uses >= data.max_uses) {
    return NextResponse.json({ error: 'Cupom esgotado.' }, { status: 400 })
  }

  return NextResponse.json({
    id: data.id,
    code: data.code,
    discount: data.discount_value,
    type: data.discount_type,
    message: 'Cupom aplicado com sucesso!',
  })
}
