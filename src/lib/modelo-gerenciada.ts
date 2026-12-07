import { fmtBRL } from '#/lib/supabase'

/** Pasta da modelo no Storage: a conta dela, ou o id do perfil para as modelos do admin. */
export function pastaDaModelo(p: { id: string; user_id: string | null }): string {
  return p.user_id ?? p.id
}

/** Qual perfil o painel edita: o admin com ?modelo=<id> edita aquela modelo;
 *  qualquer outra pessoa edita só o próprio perfil. */
export function filtroPerfilDoPainel(o: {
  userId: string
  isAdmin: boolean
  modeloId?: string | null
}): { coluna: 'id' | 'user_id'; valor: string } {
  if (o.isAdmin && o.modeloId) return { coluna: 'id', valor: o.modeloId }
  return { coluna: 'user_id', valor: o.userId }
}

/** Rótulo do card na vitrine: "VIP R$ 90/mês" quando a modelo vende VIP. */
export function rotuloVip(vipAtivo: boolean, vipPreco: number | null): string | null {
  if (!vipAtivo || vipPreco == null) return null
  return `VIP ${fmtBRL(vipPreco)}/mês`
}
