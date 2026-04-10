/**
 * Checkout API - Zaidan Credits
 * Autor: Gabriel Amaral (https://instagram.com/sougabrielamaral)
 * Atualizado: 09/04/2026 11:46
 * Fluxo: Cria pedido → Gera PIX (Mercado Pago) → Retorna QR Code
 * PINs reais são buscados na E-Prepag somente após confirmação de pagamento
 */
import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'

interface CartItem {
  productId: string
  quantity: number
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
    }

    const { items, couponCode }: { items: CartItem[]; couponCode: string | null } = await req.json()

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'Carrinho vazio.' }, { status: 400 })
    }

    const admin = createAdminClient()

    // Buscar produtos e validar
    const productIds = items.map((i: CartItem) => i.productId)
    const { data: products } = await admin
      .from('wcoin_products')
      .select('*')
      .in('id', productIds)
      .eq('is_active', true)

    if (!products || products.length === 0) {
      return NextResponse.json({ error: 'Produtos não encontrados.' }, { status: 400 })
    }

    // Calcular subtotal
    let subtotal = 0
    const itemsEnriched = items.map((item: CartItem) => {
      const product = products.find((p: any) => p.id === item.productId)
      if (!product) {
        throw new Error(`Produto ${item.productId} não encontrado ou inativo`)
      }
      const lineTotal = product.price_brl * item.quantity
      subtotal += lineTotal
      return { ...item, unit_price_brl: product.price_brl, eprepag_valor_pin: product.eprepag_valor_pin }
    })

    // Aplicar cupom
    let couponId: string | null = null
    let discount = 0
    if (couponCode) {
      const { data: coupon } = await admin
        .from('coupons')
        .select('*')
        .eq('code', couponCode)
        .eq('is_active', true)
        .single()
      if (coupon) {
        couponId = coupon.id
        discount = coupon.discount_type === 'percentage'
          ? subtotal * (coupon.discount_value / 100)
          : Math.min(coupon.discount_value, subtotal)
        await admin.from('coupons').update({ current_uses: coupon.current_uses + 1 }).eq('id', coupon.id)
      }
    }

    const total = Math.max(0, subtotal - discount)

    // Buscar perfil do usuário
    const { data: userProfile } = await admin
      .from('profiles')
      .select('email, phone_whatsapp, cpf')
      .eq('id', user.id)
      .single()

    // Validação obrigatória para integração E-Prepag
    if (!userProfile?.cpf || !userProfile?.phone_whatsapp) {
      return NextResponse.json({ 
        error: 'incomplete_profile',
        message: 'A entrega dos Pins de WCoin exige CPF e Telefone válidos. Atualize seu Perfil antes de comprar.' 
      }, { status: 400 })
    }

    // Criar pedido (sem códigos — PINs vêm após pagamento confirmado)
    const { data: order, error: orderError } = await admin
      .from('orders')
      .insert({
        user_id: user.id,
        status: 'pending',
        total_amount_brl: total,
        coupon_id: couponId
      })
      .select()
      .single()

    if (orderError || !order) {
      console.error('[Checkout] Erro ao criar pedido:', orderError)
      return NextResponse.json({ error: 'Erro ao criar pedido.' }, { status: 500 })
    }

    // Criar itens do pedido
    const orderItemsData = itemsEnriched.map(item => ({
      order_id: order.id,
      product_id: item.productId,
      quantity: item.quantity,
      unit_price_brl: item.unit_price_brl,
    }))

    const { error: itemsError } = await admin
      .from('order_items')
      .insert(orderItemsData)

    if (itemsError) {
      console.error('[Checkout] Erro ao criar itens:', itemsError)
      return NextResponse.json({ error: 'Erro ao criar itens do pedido.' }, { status: 500 })
    }

    // Gerar PIX via Mercado Pago
    try {
      const { data: settingsData } = await admin
        .from('system_settings')
        .select('value')
        .eq('key', 'mp_access_token')
        .maybeSingle()

      const mpAccessToken = settingsData?.value
      if (!mpAccessToken) {
        console.error('[Checkout] MP access token não configurado')
        return NextResponse.json({ error: 'Token de pagamento não configurado. Configure nas Configurações do Admin.' }, { status: 500 })
      }

      const fullName = user.user_metadata?.full_name || 'Cliente Zaidan'
      const nameParts = fullName.split(' ')
      const firstName = nameParts[0]
      const lastName = nameParts.slice(1).join(' ') || 'Zaidan'

      const mpPayload = {
        transaction_amount: Number(total.toFixed(2)),
        description: `Pedido ${order.id.slice(0, 8)} - Zaidan Credits`,
        payment_method_id: 'pix',
        external_reference: order.id,
        payer: {
          email: userProfile?.email || user.email || 'cliente@email.com',
          first_name: firstName,
          last_name: lastName,
          identification: {
            type: 'CPF',
            number: (userProfile?.cpf || '00000000000').replace(/\D/g, '').padEnd(11, '0').slice(0, 11)
          }
        }
      }

      const mpRes = await fetch('https://api.mercadopago.com/v1/payments', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${mpAccessToken}`,
          'Content-Type': 'application/json',
          'X-Idempotency-Key': order.id
        },
        body: JSON.stringify(mpPayload)
      })

      const mpData = await mpRes.json()

      const checkoutUrl = mpData?.point_of_interaction?.transaction_data?.ticket_url || ''
      const pixCode = mpData?.point_of_interaction?.transaction_data?.qr_code || ''
      const externalId = mpData?.id?.toString() || ''

      if (!mpRes.ok || !pixCode) {
        console.error('[Checkout] Mercado Pago Error:', JSON.stringify(mpData))
        return NextResponse.json({ error: 'Erro ao gerar PIX. Verifique as credenciais do Mercado Pago.' }, { status: 500 })
      }

      // Salvar referência do pagamento
      await admin.from('orders')
        .update({
          payment_reference: externalId,
          pix_code: pixCode
        })
        .eq('id', order.id)

      // Log de atividade
      const { error: logErr } = await admin.from('admin_activity_log').insert({
        admin_id: '00000000-0000-0000-0000-000000000000',
        action_type: 'ORDER_CREATED',
        target_table: 'orders',
        target_id: order.id,
        metadata: { items: items.length, total, mp_payment_id: externalId }
      })
      if (logErr) console.warn('[Checkout] Falha ao logar atividade:', logErr)

      return NextResponse.json({
        orderId: order.id,
        checkoutUrl: checkoutUrl || '',
        pixCode: pixCode || '',
        status: 'pending'
      })
    } catch (err: any) {
      console.error('[Checkout] Payment error:', err)
      return NextResponse.json({ error: `Erro ao processar pagamento: ${err?.message || 'Falha desconhecida.'}` }, { status: 500 })
    }
  } catch (err: any) {
    console.error('[Checkout] Unexpected error:', err)
    return NextResponse.json({ error: `Erro interno no checkout: ${err?.message || 'Falha desconhecida.'}` }, { status: 500 })
  }
}
