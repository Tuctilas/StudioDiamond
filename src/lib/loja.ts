// Regras de tela da Lojinha (puras, sem React). As regras de dinheiro valem
// no banco (supabase/lojinha.sql); aqui só o que a tela precisa mostrar/validar.

export type ModoItem = 'fixo' | 'leilao'
export type StatusPedido =
  | 'aguardando_pagamento'
  | 'pago'
  | 'enviado'
  | 'entregue'
  | 'liberado'
  | 'cancelado'
  | 'pago_cancelado'
  | 'estornado'

/** Mesmo incremento do banco (dar_lance): R$ 5 acima do maior lance. */
export const INCREMENTO_LANCE = 5

export function lanceMinimo(lanceInicial: number, maiorLance: number | null): number {
  return maiorLance == null ? lanceInicial : Math.max(lanceInicial, maiorLance + INCREMENTO_LANCE)
}

const dois = (n: number) => String(n).padStart(2, '0')

export function tempoRestante(terminaEm: string, agora: Date): { encerrado: boolean; texto: string } {
  const ms = new Date(terminaEm).getTime() - agora.getTime()
  if (!(ms > 0)) return { encerrado: true, texto: 'Encerrado' }
  const s = Math.floor(ms / 1000)
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const seg = s % 60
  if (d > 0) return { encerrado: false, texto: `${d}d ${h}h` }
  if (h > 0) return { encerrado: false, texto: `${h}h ${dois(m)}m` }
  return { encerrado: false, texto: `${m}m ${dois(seg)}s` }
}

/** Mesma máscara da view loja_lances_publicos. */
export function mascararApelido(apelido: string | null): string {
  if (!apelido || apelido.length < 3) return '•••'
  return `${apelido[0]}•••${apelido[apelido.length - 1]}`
}

const TEXTO_STATUS: Record<StatusPedido, string> = {
  aguardando_pagamento: 'Aguardando pagamento',
  pago: 'Pago',
  enviado: 'Enviado',
  entregue: 'Entregue',
  liberado: 'Concluído',
  cancelado: 'Cancelado',
  pago_cancelado: 'Em estorno',
  estornado: 'Estornado',
}

export function textoStatusPedido(s: StatusPedido): string {
  return TEXTO_STATUS[s]
}

/** Primeiro erro do formulário de item, em português; null se estiver ok. */
export function validarItem(i: {
  nome: string
  modo: ModoItem
  preco?: number | null
  quantidade?: number
  lanceInicial?: number | null
  dias?: number | null
  encontro: boolean
  correios: boolean
  fotos: number
}): string | null {
  const nome = i.nome.trim()
  if (nome.length < 2 || nome.length > 80) return 'Dê um nome ao item (2 a 80 letras).'
  if (i.fotos < 1) return 'Coloque pelo menos 1 foto.'
  if (i.fotos > 4) return 'Use no máximo 4 fotos.'
  if (i.modo === 'fixo') {
    if (!(i.preco != null && i.preco > 0)) return 'Informe o preço.'
    if (!(i.quantidade != null && i.quantidade >= 1)) return 'A quantidade mínima é 1.'
  } else {
    if (!(i.lanceInicial != null && i.lanceInicial > 0)) return 'Informe o lance inicial.'
    if (!(i.dias != null && i.dias >= 1 && i.dias <= 7)) return 'O leilão dura de 1 a 7 dias.'
  }
  if (!i.encontro && !i.correios) return 'Escolha pelo menos uma forma de entrega.'
  return null
}

/** Valor em reais sempre com centavos (ex.: R$ 212,50) — para repasses e taxas. */
export function fmtCentavos(v: number): string {
  return `R$ ${Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}
