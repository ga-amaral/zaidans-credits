/**
 * Payment Webhook - Zaidan Credits
 * Autor: Gabriel Amaral (https://instagram.com/sougabrielamaral)
 * Atualizado: 09/04/2026 11:46
 * Fluxo: Mercado Pago confirma pagamento → Busca PINs reais na E-Prepag → Entrega ao cliente
 */
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { getEprepagToken, buyEprepagPin } from '@/lib/eprepag'

export const runtime = 'nodejs'

// Busca PINs na E-Prepag para todos os itens de um pedido
async function deliverPins(admin: any, orderId: string) {
  console.log(`[Webhook] Iniciando entrega de PINs para pedido ${orderId}`)

  // Buscar credenciais E-Prepag
  const { data: credentials } = await admin
    .from('system_settings')
    .select('key, value')
    .in('key', ['eprepag_client_id', 'eprepag_client_secret'])

  const creds = (credentials || []).reduce((acc: any, r: any) => ({ ...acc, [r.key]: r.value }), {})
  if (!creds.eprepag_client_id || !creds.eprepag_client_secret) {
    console.error('[Webhook] Credenciais E-Prepag não configuradas')
    return { success: false, error: 'Credenciais E-Prepag não configuradas' }
  }

  // Autenticar na E-Prepag
  let token: string
  try {
    token = await getEprepagToken(creds.eprepag_client_id, creds.eprepag_client_secret)
  } catch (err: any) {
    console.error('[Webhook] Falha na autenticação E-Prepag:', err.message)
    return { success: false, error: `Auth E-Prepag: ${err.message}` }
  }

  // Buscar dados do pedido + itens + produtos + perfil do comprador
  const { data: order } = await admin
    .from('orders')
    .select('*, profiles!inner(email, phone_whatsapp, cpf, birth_date)')
    .eq('id', orderId)
    .single()

  if (!order) {
    console.error('[Webhook] Pedido não encontrado:', orderId)
    return { success: false, error: 'Pedido não encontrado' }
  }

  const { data: orderItems } = await admin
    .from('order_items')
    .select('*, wcoin_products(eprepag_opr_codigo, eprepag_pro_codigo_pdv, eprepag_valor_pin)')
    .eq('order_id', orderId)

  if (!orderItems || orderItems.length === 0) {
    console.error('[Webhook] Itens do pedido não encontrados:', orderId)
    return { success: false, error: 'Itens não encontrados' }
  }

  const userProfile = order.profiles
  const cpf = (userProfile?.cpf || '00000000000').replace(/\D/g, '')
  const celular = (userProfile?.phone_whatsapp || '11999999999').replace(/\D/g, '')

  let allSuccess = true
  const errors: string[] = []

  // Para cada item do pedido, comprar PIN(s) na E-Prepag
  for (const item of orderItems) {
    const product = item.wcoin_products
    if (!product?.eprepag_valor_pin || !product?.eprepag_opr_codigo) {
      console.warn(`[Webhook] Produto ${item.product_id} sem mapeamento E-Prepag, pulando...`)
      errors.push(`Produto sem mapeamento E-Prepag: ${item.product_id}`)
      allSuccess = false
      continue
    }

    // Comprar a quantidade solicitada
    for (let q = 0; q < item.quantity; q++) {
        // E-Prepag exige que o pedidoId seja estritamente numérico.
        // Vamos usar um timestamp + 3 dígitos aleatórios para garantir unicidade.
        const timestamp = Date.now().toString().slice(-10)
        const random = Math.floor(Math.random() * 900 + 100).toString()
        const pedidoIdEP = timestamp + random

      try {
        const pinData = await buyEprepagPin({
          token,
          valorPin: product.eprepag_valor_pin,
          celular,
          cpf,
          pedidoId: pedidoIdEP,
          dtn: userProfile?.birth_date || '2000-01-01', 
          nome: userProfile?.email?.split('@')[0] || 'Cliente',
          oprCodigo: product.eprepag_opr_codigo,
          proCodigoPdv: product.eprepag_pro_codigo_pdv
        })

        // Salvar código real no banco
        await admin.from('order_item_codes').insert({
          order_item_id: item.id,
          code: pinData.pin,
          serial: pinData.serial,
          eprepag_pedido: pinData.pedido,
          resgate_info: pinData.resgate,
          is_redeemed: false
        })

        console.log(`[Webhook] PIN entregue com sucesso! Pedido E-Prepag: ${pinData.pedido}`)
      } catch (err: any) {
        console.error(`[Webhook] Erro ao comprar PIN para item ${item.id}:`, err.message)
        errors.push(`Item ${item.id}: ${err.message}`)
        allSuccess = false
      }
    }
  }

  // Log de atividade
  await admin.from('admin_activity_log').insert({
    admin_id: '00000000-0000-0000-0000-000000000000',
    action_type: allSuccess ? 'PINS_DELIVERED' : 'PINS_PARTIAL_DELIVERY',
    target_table: 'orders',
    target_id: orderId,
    metadata: { 
      items_count: orderItems.length, 
      all_success: allSuccess, 
      errors: errors.length > 0 ? errors : undefined 
    }
  }).catch(() => {})

  return { success: allSuccess, errors }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { type, data, action } = body
    console.log(`[Webhook] Recebido: ${type || action} | ID: ${data?.id || body.id}`)

    // Mercado Pago envia type = 'payment' ou action = 'payment.created/updated'
    const isPayment = type === 'payment' || (action && action.startsWith('payment.'))

    if (!isPayment) {
      return NextResponse.json({ received: true })
    }

    const paymentId = data?.id
    if (!paymentId) {
      return NextResponse.json({ error: 'Payment ID não fornecido.' }, { status: 400 })
    }

    const admin = createAdminClient()

    // Buscar token MP
    const { data: settingsData } = await admin
      .from('system_settings')
      .select('value')
      .eq('key', 'mp_access_token')
      .single()

    if (!settingsData?.value) {
      console.error('[Webhook] MP access token não configurado')
      return NextResponse.json({ error: 'Configuração MP ausente.' }, { status: 500 })
    }

    // Consultar pagamento no Mercado Pago
    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      headers: { 'Authorization': `Bearer ${settingsData.value}` }
    })

    if (!mpRes.ok) {
      console.error('[Webhook] Erro ao consultar MP:', await mpRes.text())
      return NextResponse.json({ error: 'Erro ao consultar MP.' }, { status: 500 })
    }

    const mpPayment = await mpRes.json()
    const status = mpPayment.status
    const externalReference = mpPayment.external_reference

    console.log(`[Webhook] Payment ${paymentId} - Status: ${status} - Ref: ${externalReference}`)

    // Encontrar o pedido por external_reference (order.id) ou payment_reference
    let orderId = externalReference

    if (!orderId) {
      // Fallback: buscar por payment_reference
      const { data: orderByRef } = await admin
        .from('orders')
        .select('id')
        .eq('payment_reference', paymentId.toString())
        .single()

      orderId = orderByRef?.id
    }

    if (!orderId) {
      console.error('[Webhook] Pedido não encontrado para payment:', paymentId)
      return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 400 })
    }

    // Verificar se pedido já foi processado
    const { data: existingOrder } = await admin
      .from('orders')
      .select('status')
      .eq('id', orderId)
      .single()

    if (existingOrder?.status === 'paid') {
      console.log('[Webhook] Pedido já processado, ignorando duplicata')
      return NextResponse.json({ received: true, message: 'Já processado' })
    }

    if (status === 'approved') {
      // 1. Atualizar status do pedido para PAGO
      await admin
        .from('orders')
        .update({ status: 'paid', paid_at: new Date().toISOString() })
        .eq('id', orderId)

      // 2. Buscar PINs reais na E-Prepag
      const deliveryResult = await deliverPins(admin, orderId)

      // Log
      await admin.from('admin_activity_log').insert({
        admin_id: '00000000-0000-0000-0000-000000000000',
        action_type: 'PAYMENT_CONFIRMED',
        target_table: 'orders',
        target_id: orderId,
        metadata: { 
          payment_id: paymentId, 
          mp_status: status,
          pins_delivered: deliveryResult.success,
          delivery_errors: deliveryResult.errors
        }
      }).catch(() => {})

    } else if (status === 'rejected' || status === 'cancelled') {
      await admin
        .from('orders')
        .update({ status: 'canceled' })
        .eq('id', orderId)
    }

    return NextResponse.json({ received: true })
  } catch (err) {
    console.error('[Webhook] Erro inesperado:', err)
    return NextResponse.json({ error: 'Erro interno.' }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({ status: 'ok', service: 'zaidan-credits-webhook' })
}
