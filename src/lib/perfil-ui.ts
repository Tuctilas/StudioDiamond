// Regras de apresentação do perfil e do menu (puras, sem React).

export type AbaPerfil = 'fotos' | 'vip' | 'sobre' | 'elogios' | 'presentes'

/** Abas visíveis do perfil, sempre nesta ordem. */
export function abasDoPerfil(o: {
  vipAtivo: boolean
  vipPreco: number | null
  podePresente: boolean
}): AbaPerfil[] {
  const abas: AbaPerfil[] = ['fotos']
  if (o.vipAtivo && o.vipPreco != null) abas.push('vip')
  abas.push('sobre', 'elogios')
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

export function destinoConta(logado: boolean): '/painel' | '/auth' {
  return logado ? '/painel' : '/auth'
}

/** Planos que recebem presentes (mesma regra de antes no perfil). */
export function podeReceberPresente(planoSlug: string | null | undefined): boolean {
  return planoSlug === 'ouro' || planoSlug === 'diamante' || planoSlug === 'ruby'
}
