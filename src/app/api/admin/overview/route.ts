import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })

  const admin = createAdminClient()
  const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 })

  const [
    { data: paidOrders },
    { data: pendingOrders },
    { count: totalUsers },
    { count: newUsers30d },
  ] = await Promise.all([
    admin.from('orders').select('total_amount_brl').eq('status', 'paid'),
    admin.from('orders').select('total_amount_brl').eq('status', 'pending'),
    admin.from('profiles').select('*', { count: 'exact', head: true }),
    admin.from('profiles').select('*', { count: 'exact', head: true }).gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
  ])

  const sum = (arr: { total_amount_brl: number }[] | null) =>
    (arr ?? []).reduce((s, r) => s + Number(r.total_amount_brl), 0)

  return NextResponse.json({
    totalFaturado: sum(paidOrders),
    totalPendente: sum(pendingOrders),
    totalUsers: totalUsers ?? 0,
    newUsers30d: newUsers30d ?? 0,
  })
}
