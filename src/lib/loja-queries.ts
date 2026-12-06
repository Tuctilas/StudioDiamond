// Leituras e chamadas da Lojinha. Camada fina sobre o Supabase: as regras
// (estoque, lance mínimo, prazos, dinheiro) valem no banco (supabase/lojinha.sql).
import { supabase } from './supabase'
import type { ModoItem, StatusPedido } from './loja'

export type StatusItem = 'rascunho' | 'em_analise' | 'ativo' | 'recusado' | 'pausado' | 'vendido' | 'encerrado'

export interface ItemLoja {
  id: string
  profile_id: string
  nome: string
  descricao: string | null
  fotos: string[]
  modo: ModoItem
  preco: number | null
  quantidade: number
  lance_inicial: number | null
  duracao_dias: number | null
  termina_em: string | null
  entrega_encontro: boolean
  entrega_correios: boolean
  status: StatusItem
  motivo_recusa: string | null
  criado_em: string
  atualizado_em: string
}

export type ItemComLances = ItemLoja & { maior_lance: number | null; total_lances: number }

export interface LanceResumo {
  item_id: string
  valor: number
  criado_em: string
  apelido_mascarado: string
}

export interface Endereco {
  nome: string
  cep: string
  rua: string
  numero: string
  complemento?: string
  bairro?: string
  cidade: string
  uf: string
}

export interface PedidoLoja {
  id: string
  item_id: string
  profile_id: string
  comprador_id: string
  valor: number
  taxa_pct: number
  entrega: 'encontro' | 'correios' | null
  endereco: Endereco | null
  rastreio: string | null
  status: StatusPedido
  expira_em: string
  criado_em: string
  pago_em: string | null
  enviado_em: string | null
  entregue_em: string | null
  liberado_em: string | null
  item?: Pick<ItemLoja, 'nome' | 'fotos' | 'modo' | 'entrega_encontro' | 'entrega_correios'> | null
  modelo?: { nome_exibicao: string; slug: string; whatsapp: string | null; telefone?: string | null } | null
}

export interface Pix {
  payload: string
  image: string
  invoiceUrl: string
}

export type NovoItem = Pick<
  ItemLoja,
  | 'nome'
  | 'descricao'
  | 'fotos'
  | 'modo'
  | 'preco'
  | 'quantidade'
  | 'lance_inicial'
  | 'duracao_dias'
  | 'entrega_encontro'
  | 'entrega_correios'
>

const SETE_DIAS = 7 * 24 * 3600_000

/** Junta maior lance e número de lances (view pública) em cada item. */
async function comLances(itens: ItemLoja[]): Promise<ItemComLances[]> {
  const ids = itens.filter((i) => i.modo === 'leilao').map((i) => i.id)
  const resumo: Record<string, { maior: number; total: number }> = {}
  if (ids.length) {
    const { data } = await supabase.from('loja_lances_publicos').select('item_id, valor').in('item_id', ids)
    for (const l of (data ?? []) as Array<{ item_id: string; valor: number }>) {
      const r = (resumo[l.item_id] ??= { maior: 0, total: 0 })
      r.maior = Math.max(r.maior, Number(l.valor))
      r.total++
    }
  }
  return itens.map((i) => ({
    ...i,
    maior_lance: resumo[i.id]?.total ? resumo[i.id].maior : null,
    total_lances: resumo[i.id]?.total ?? 0,
  }))
}

const msg = (e: { message: string } | null) => (e ? e.message : null)

// ── Vitrine (perfil) ─────────────────────────────────────────

/** Itens que o público vê; vendido/encerrado só por 7 dias. */
export async function getItensDoPerfil(profileId: string): Promise<ItemComLances[]> {
  const { data } = await supabase
    .from('loja_itens')
    .select('*')
    .eq('profile_id', profileId)
    .in('status', ['ativo', 'vendido', 'encerrado'])
    .order('status')
    .order('criado_em', { ascending: false })
  const agora = Date.now()
  const visiveis = ((data ?? []) as ItemLoja[]).filter(
    (i) => i.status === 'ativo' || agora - new Date(i.atualizado_em).getTime() < SETE_DIAS,
  )
  return comLances(visiveis)
}

export async function getItem(itemId: string): Promise<ItemComLances | null> {
  const { data } = await supabase.from('loja_itens').select('*').eq('id', itemId).maybeSingle()
  if (!data) return null
  return (await comLances([data as ItemLoja]))[0]
}

export async function getLancesDoItem(itemId: string): Promise<LanceResumo[]> {
  const { data } = await supabase
    .from('loja_lances_publicos')
    .select('*')
    .eq('item_id', itemId)
    .order('criado_em', { ascending: false })
    .limit(20)
  return (data ?? []) as LanceResumo[]
}

/** Meu maior lance nesse item (null se não dei lance). */
export async function getMeuMaiorLance(itemId: string, userId: string): Promise<number | null> {
  const { data } = await supabase
    .from('loja_lances')
    .select('valor')
    .eq('item_id', itemId)
    .eq('cliente_id', userId)
    .order('valor', { ascending: false })
    .limit(1)
  return data?.[0] ? Number(data[0].valor) : null
}

export async function darLance(itemId: string, valor: number, apelido: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('dar_lance', { p_item: itemId, p_valor: valor, p_apelido: apelido })
  return { error: msg(error) }
}

export async function reservarItem(itemId: string): Promise<{ pedidoId: string | null; error: string | null }> {
  const { data, error } = await supabase.rpc('reservar_item_loja', { p_item: itemId })
  return { pedidoId: (data as string | null) ?? null, error: msg(error) }
}

export async function gerarPixLoja(input: {
  pedidoId: string
  entrega: 'encontro' | 'correios'
  endereco?: Endereco
  nome: string
  cpfCnpj: string
  dataNascimento: string
}): Promise<{ data: Pix | null; error: string | null }> {
  const { data, error } = await supabase.functions.invoke('asaas-criar-cobranca', {
    body: {
      tipo: 'loja',
      pedido_id: input.pedidoId,
      entrega: input.entrega,
      endereco: input.endereco ?? null,
      nome: input.nome,
      cpfCnpj: input.cpfCnpj,
      dataNascimento: input.dataNascimento,
    },
  })
  if (error || data?.error) return { data: null, error: data?.error ?? error?.message ?? 'Não foi possível gerar o Pix.' }
  return { data: { payload: data.pixPayload, image: data.pixImage, invoiceUrl: data.invoiceUrl }, error: null }
}

/** Status atual de um pedido (para o Pix perceber que o pagamento caiu). */
export async function getStatusPedido(pedidoId: string): Promise<StatusPedido | null> {
  const { data } = await supabase.from('loja_pedidos').select('status').eq('id', pedidoId).maybeSingle()
  return (data?.status as StatusPedido | undefined) ?? null
}

// ── Cliente ──────────────────────────────────────────────────

const SELECT_PEDIDO =
  '*, item:loja_itens(nome, fotos, modo, entrega_encontro, entrega_correios), modelo:profiles(nome_exibicao, slug, whatsapp, telefone)'

export async function getMeusPedidos(userId: string): Promise<PedidoLoja[]> {
  const { data } = await supabase
    .from('loja_pedidos')
    .select(SELECT_PEDIDO)
    .eq('comprador_id', userId)
    .order('criado_em', { ascending: false })
  return (data ?? []) as PedidoLoja[]
}

export interface MeuLance {
  item: ItemComLances
  meu_maior: number
}

export async function getMeusLances(userId: string): Promise<MeuLance[]> {
  const { data } = await supabase.from('loja_lances').select('item_id, valor').eq('cliente_id', userId)
  const meus: Record<string, number> = {}
  for (const l of (data ?? []) as Array<{ item_id: string; valor: number }>) {
    meus[l.item_id] = Math.max(meus[l.item_id] ?? 0, Number(l.valor))
  }
  const ids = Object.keys(meus)
  if (!ids.length) return []
  const { data: itens } = await supabase.from('loja_itens').select('*').in('id', ids)
  const comL = await comLances((itens ?? []) as ItemLoja[])
  return comL.map((item) => ({ item, meu_maior: meus[item.id] }))
}

export async function confirmarRecebimento(pedidoId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('confirmar_recebimento_loja', { p_pedido: pedidoId })
  return { error: msg(error) }
}

// ── Modelo ───────────────────────────────────────────────────

export async function getItensDaModelo(profileId: string): Promise<ItemComLances[]> {
  const { data } = await supabase
    .from('loja_itens')
    .select('*')
    .eq('profile_id', profileId)
    .order('criado_em', { ascending: false })
  return comLances((data ?? []) as ItemLoja[])
}

export async function getPedidosDaModelo(profileId: string): Promise<PedidoLoja[]> {
  const { data } = await supabase
    .from('loja_pedidos')
    .select(SELECT_PEDIDO)
    .eq('profile_id', profileId)
    .neq('status', 'cancelado')
    .order('criado_em', { ascending: false })
  return (data ?? []) as PedidoLoja[]
}

/** Cria ou atualiza. `enviar` manda para análise do admin. */
export async function salvarItem(
  profileId: string,
  i: NovoItem,
  enviar: boolean,
  id?: string,
): Promise<{ error: string | null }> {
  const linha = { ...i, status: enviar ? 'em_analise' : 'rascunho' }
  const { error } = id
    ? await supabase.from('loja_itens').update(linha).eq('id', id)
    : await supabase.from('loja_itens').insert({ ...linha, profile_id: profileId })
  return { error: msg(error) }
}

export async function mudarStatusItem(
  id: string,
  status: 'pausado' | 'ativo' | 'em_analise',
): Promise<{ error: string | null }> {
  const { error } = await supabase.from('loja_itens').update({ status }).eq('id', id)
  return { error: msg(error) }
}

export const enviarParaAnalise = (id: string) => mudarStatusItem(id, 'em_analise')
export const pausarItem = (id: string) => mudarStatusItem(id, 'pausado')
export const reativarItem = (id: string) => mudarStatusItem(id, 'ativo')

export async function apagarItem(id: string): Promise<{ error: string | null }> {
  const { error } = await supabase.from('loja_itens').delete().eq('id', id)
  return { error: msg(error) }
}

export async function marcarPedido(
  id: string,
  status: 'enviado' | 'entregue',
  rastreio?: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('marcar_pedido_loja', {
    p_pedido: id,
    p_status: status,
    p_rastreio: rastreio ?? null,
  })
  return { error: msg(error) }
}

// ── Admin ────────────────────────────────────────────────────

export type ItemNaFila = ItemLoja & { modelo: { nome_exibicao: string; slug: string; plano: string | null } | null }

export async function getFilaItens(): Promise<ItemNaFila[]> {
  const { data } = await supabase
    .from('loja_itens')
    .select('*, modelo:profiles(nome_exibicao, slug, plano)')
    .eq('status', 'em_analise')
    .order('atualizado_em')
  return (data ?? []) as ItemNaFila[]
}

export async function moderarItem(
  id: string,
  status: 'ativo' | 'recusado',
  motivo?: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('loja_itens')
    .update({ status, motivo_recusa: status === 'recusado' ? motivo?.trim() || null : null })
    .eq('id', id)
  return { error: msg(error) }
}

export async function getPedidosAdmin(status?: StatusPedido): Promise<PedidoLoja[]> {
  let q = supabase.from('loja_pedidos').select(SELECT_PEDIDO).order('criado_em', { ascending: false }).limit(100)
  if (status) q = q.eq('status', status)
  const { data } = await q
  return (data ?? []) as PedidoLoja[]
}

export async function estornarPedido(id: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('estornar_pedido_loja', { p_pedido: id })
  return { error: msg(error) }
}
