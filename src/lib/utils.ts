/** Formata valor em reais BRL */
export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

/** Formata data/hora para pt-BR */
export function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(dateStr))
}

/** Mascara código WCoin — mostra apenas últimos 4 chars */
export function maskWcoinCode(code: string | null): string {
  if (!code) return '—'
  return `****-****-****-${code.slice(-4)}`
}

/** Status de pedido para label em português */
export function getOrderStatusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: 'Aguardando pagamento',
    paid: 'Pago',
    canceled: 'Cancelado',
  }
  return map[status] ?? status
}



/** Formata telefone/celular: (11) 99999-9999 */
export function formatPhone(v: string): string {
  if (!v) return ''
  v = v.replace(/\D/g, '') // Remove tudo o que não é dígito
  if (v.length > 11) v = v.slice(0, 11) // Limita a 11 dígitos
  
  if (v.length <= 10) {
    // Formato (00) 0000-0000
    return v.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3').replace(/-$/, '')
  } else {
    // Formato (00) 00000-0000
    return v.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3').replace(/-$/, '')
  }
}

/** Formata CPF: 000.000.000-00 */
export function formatCPF(v: string): string {
  if (!v) return ''
  v = v.replace(/\D/g, '')
  if (v.length > 11) v = v.slice(0, 11)
  return v
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})/, '$1-$2')
    .replace(/(-\d{2})\d+?$/, '$1')
}
