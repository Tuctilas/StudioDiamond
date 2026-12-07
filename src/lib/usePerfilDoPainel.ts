import { useSearch } from '@tanstack/react-router'

import { filtroPerfilDoPainel } from '#/lib/modelo-gerenciada'
import { useAuth } from '#/lib/useAuth'

/** Busca das telas do painel que o admin usa para editar uma modelo (?modelo=<id>). */
export function validarBuscaModelo(s: Record<string, unknown>): { modelo?: string } {
  return typeof s.modelo === 'string' && s.modelo ? { modelo: s.modelo } : {}
}

/** Perfil que as telas do painel editam: o próprio, ou a modelo do admin (?modelo=<id>). */
export function usePerfilDoPainel() {
  const { user, isAdmin } = useAuth()
  const busca = useSearch({ strict: false }) as { modelo?: unknown }
  const modeloId = isAdmin && typeof busca.modelo === 'string' && busca.modelo ? busca.modelo : null
  const filtro = user ? filtroPerfilDoPainel({ userId: user.id, isAdmin, modeloId }) : null
  return { modeloId, filtro }
}
