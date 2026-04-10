/**
 * E-Prepag API Integration - Zaidan Credits
 * Autor: Gabriel Amaral (https://instagram.com/sougabrielamaral)
 * Data: 09/04/2026 11:35
 */

const EPREPAG_BASE_URL = 'https://eprepag.app.br/eppdv/oauth'

// Operadora Mu Online / Wcoin
const OPR_CODIGO_MUONLINE = 34
const PRO_CODIGO_PDV_MUONLINE = 45

// Dados fixos do estabelecimento (cadastrados na E-Prepag)
const EPREPAG_CNPJ = '30867029000136'
const EPREPAG_EMAIL = 'bernardo.zaidan007@gmail.com'

interface EprepagToken {
  access_token: string
  expires_in: number
  token_type: string
  scope: string
}

interface EprepagPinResponse {
  pin: string
  serial: string
  pedido: number
  resgate: string
}

interface EprepagError {
  mensagem: string
}

// Cache do token (válido por 60 min, renovamos com 55 min)
let cachedToken: { token: string; expiresAt: number } | null = null

// Autentica na API E-Prepag e retorna o access_token
export async function getEprepagToken(clientId: string, clientSecret: string): Promise<string> {
  // Retornar token cacheado se ainda válido (margem de 5 min)
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token
  }

  const res = await fetch(`${EPREPAG_BASE_URL}/seguranca/connect/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'client_credentials',
      scope: 'gift'
    })
  })

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`E-Prepag auth failed (${res.status}): ${errText}`)
  }

  const data: EprepagToken = await res.json()
  if (!data.access_token) {
    throw new Error('E-Prepag: Token não retornado na autenticação')
  }

  // Cache por 55 minutos (token dura 60)
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (55 * 60 * 1000)
  }

  return data.access_token
}

// Consulta catálogo de produtos E-Prepag
export async function getEprepagCatalog(token: string) {
  const res = await fetch(`${EPREPAG_BASE_URL}/v1/gift/catalogo`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  })

  if (!res.ok) {
    throw new Error(`E-Prepag catalog failed (${res.status})`)
  }

  return res.json()
}

// Compra um PIN na E-Prepag (entrega digital)
export async function buyEprepagPin(params: {
  token: string
  valorPin: string // valor em reais SEM centavos
  celular: string
  cpf: string
  pedidoId: string
  dtn: string // YYYY-MM-DD
  nome: string
  oprCodigo?: number
  proCodigoPdv?: number
}): Promise<EprepagPinResponse> {
  const {
    token,
    valorPin,
    celular,
    cpf,
    pedidoId,
    dtn,
    nome,
    oprCodigo = OPR_CODIGO_MUONLINE,
    proCodigoPdv = PRO_CODIGO_PDV_MUONLINE
  } = params

  // Gerar Idempotency-Key única (entre 10-150 chars alfanuméricos)
  const idempotencyKey = `ZC_${pedidoId.replace(/-/g, '').slice(0, 32)}_${Date.now()}`

  const body = {
    opr_codigo: oprCodigo,
    valor_pin: valorPin,
    celular: celular.replace(/\D/g, '').slice(0, 16),
    cpf: cpf.replace(/\D/g, '').slice(0, 11),
    pedido_id: pedidoId,
    pro_codigo_pdv: proCodigoPdv,
    dtn,
    nome: nome.slice(0, 50),
    cnpj: EPREPAG_CNPJ,
    email: EPREPAG_EMAIL
  }

  console.log('[E-Prepag] Comprando PIN:', JSON.stringify(body))

  const res = await fetch(`${EPREPAG_BASE_URL}/v1/gift/pedepin`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'Idempotency-Key': idempotencyKey
    },
    body: JSON.stringify(body)
  })

  const data = await res.json()

  if (!res.ok || data.mensagem) {
    const errorMsg = (data as EprepagError).mensagem || `Erro ${res.status}`
    console.error('[E-Prepag] Erro ao comprar PIN:', errorMsg)
    throw new Error(`E-Prepag: ${errorMsg}`)
  }

  console.log('[E-Prepag] PIN adquirido com sucesso! Pedido:', data.pedido)
  return data as EprepagPinResponse
}

// Consulta saldo na E-Prepag
export async function getEprepagBalance(token: string): Promise<string> {
  const res = await fetch(`${EPREPAG_BASE_URL}/v1/gift/saldo`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      cnpj: EPREPAG_CNPJ,
      email: EPREPAG_EMAIL
    })
  })

  const data = await res.json()
  if (data.mensagem) {
    throw new Error(`E-Prepag saldo: ${data.mensagem}`)
  }

  return data.saldo || '0'
}

// Mapeamento de valor do produto local → valor_pin E-Prepag (sem centavos)
// Baseado nos pacotes do catálogo Mu Online
export const WCOIN_PRICE_MAP: Record<number, { valorPin: string, wcoinAmount: number, pacoteId: number }> = {
  19: { valorPin: '19', wcoinAmount: 425, pacoteId: 1293 },
  38: { valorPin: '38', wcoinAmount: 850, pacoteId: 1294 },
  76: { valorPin: '76', wcoinAmount: 1700, pacoteId: 1295 },
  114: { valorPin: '114', wcoinAmount: 2550, pacoteId: 1296 },
  190: { valorPin: '190', wcoinAmount: 4250, pacoteId: 1297 },
  380: { valorPin: '380', wcoinAmount: 8500, pacoteId: 1298 },
}

// Encontra o pacote E-Prepag mais próximo para um preço
export function findEprepagPackage(priceBrl: number): typeof WCOIN_PRICE_MAP[number] | null {
  const roundedPrice = Math.round(priceBrl)
  return WCOIN_PRICE_MAP[roundedPrice] || null
}
