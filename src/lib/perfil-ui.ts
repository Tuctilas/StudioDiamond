// Regras de apresentação do perfil e do menu (puras, sem React).

export type AbaPerfil = 'fotos' | 'vip' | 'sobre' | 'elogios' | 'presentes'

/** Abas visíveis do perfil, sempre nesta ordem. */
export function abasDoPerfil(o: {
  vipAtivo: boolean
  vipPreco: number | null
  podePresente: boolean
}): AbaPerfil[] {
  const abas: AbaPerfil[] = ['fotos', 'sobre']
  if (o.vipAtivo && o.vipPreco != null) abas.push('vip')
  abas.push('elogios')
  if (o.podePresente) abas.push('presentes')
  return abas
}

export function contagemMidias(fotos: Array<{ tipo: 'image' | 'video' }>): {
  fotos: number
  videos: number
} {
  const videos = fotos.filter((f) => f.tipo === 'video').length
  return { fotos: fotos.length - videos, videos }
}

/** Itens da galeria: o vídeo de capa (upload próprio) entra primeiro, grande e com
 *  controles, para continuar assistível como antes; depois as fotos. */
export function itensGaleria<T extends { tipo: 'image' | 'video' }>(
  fotos: T[],
  capaVideoUrl: string | null,
): Array<T | { id: string; url: string; tipo: 'video'; tamanho: 'grande'; foco_x: number; foco_y: number }> {
  if (!capaVideoUrl) return fotos
  return [
    { id: 'capa-video', url: capaVideoUrl, tipo: 'video', tamanho: 'grande', foco_x: 50, foco_y: 50 },
    ...fotos,
  ]
}

export function destinoConta(logado: boolean): '/painel' | '/auth' {
  return logado ? '/painel' : '/auth'
}

/** Planos que recebem presentes (mesma regra de antes no perfil). */
export function podeReceberPresente(planoSlug: string | null | undefined): boolean {
  return planoSlug === 'ouro' || planoSlug === 'diamante' || planoSlug === 'ruby'
}

/** Card "Seu perfil aqui" no fim da grade: só com poucos perfis (sem perfis já há aviso próprio). */
export function mostrarCardAnuncie(total: number): boolean {
  return total > 0 && total < 12
}
